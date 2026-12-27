"""Loads the trained model once and turns features into a result."""

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from services.audio_preprocessing import TARGET_SAMPLE_RATE, preprocess_audio
from services.feature_extraction import extract_features_vector

MODEL_DIR = Path(__file__).resolve().parent.parent / "model"


class VoiceClassifier:
    def __init__(self, model_dir: Path = MODEL_DIR):
        self.pipeline = joblib.load(model_dir / "best_exp_c_pipeline.joblib")
        self.feature_columns: list[str] = json.loads(
            (model_dir / "exp_c_feature_columns.json").read_text(encoding="utf-8")
        )
        self.config: dict[str, Any] = json.loads(
            (model_dir / "model_config.json").read_text(encoding="utf-8")
        )

        expected = self.pipeline.n_features_in_
        if expected != len(self.feature_columns):
            raise ValueError(
                f"The model expects {expected} features, but {len(self.feature_columns)} are listed."
            )

    def warm_up(self) -> None:
        """The audio library compiles code on first use, which can take over 20 seconds on a
        small server. Doing it early spares the first visitor the wait."""
        noise = np.random.default_rng(0).normal(size=2 * TARGET_SAMPLE_RATE).astype(np.float32)
        self.predict_features(extract_features_vector(noise, self.feature_columns))

    def predict(self, audio_bytes: bytes) -> dict[str, Any]:
        """WAV bytes in, result out. Raises AudioValidationError for unusable audio."""
        voice = preprocess_audio(audio_bytes)
        return self.predict_features(extract_features_vector(voice, self.feature_columns))

    def predict_features(self, features: np.ndarray) -> dict[str, Any]:
        healthy, parkinsons = (float(p) for p in self.pipeline.predict_proba(features)[0])
        threshold = self.config["decision_threshold"]
        predicted_class = int(parkinsons >= threshold)

        return {
            "success": True,
            "predicted_class": predicted_class,
            "prediction_label": self.config["class_mapping"][str(predicted_class)],
            "probability_parkinsons": round(parkinsons, 4),
            "probability_healthy": round(healthy, 4),
            "decision_threshold_applied": threshold,
            "feature_count_used": len(self.feature_columns),
            "disclaimer": self.config["disclaimer"],
        }
