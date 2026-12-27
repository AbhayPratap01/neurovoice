"""Measures how well the model's design works on recordings it has not seen.

    python evaluate.py path/to/dataset

The folder must contain HC_AH and PD_AH, each with WAV files (any depth). This is the
layout of the Figshare dataset linked in the README.

It retrains the same pipeline many times with repeated 5-fold cross-validation and always
tests on the part that was held out. Scaling and feature selection are refitted each time,
so nothing leaks from the test recordings. The deployed model file is not changed.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from sklearn.base import clone
from sklearn.metrics import accuracy_score, recall_score, roc_auc_score
from sklearn.model_selection import RepeatedStratifiedKFold

from services.audio_preprocessing import AudioValidationError, preprocess_audio
from services.feature_extraction import extract_features_vector
from services.prediction import VoiceClassifier

CLASS_FOLDERS = {"HC_AH": 0, "PD_AH": 1}


def load_dataset(folder: Path, feature_columns: list[str]) -> tuple[np.ndarray, np.ndarray, int]:
    rows, labels, skipped = [], [], 0

    for name, label in CLASS_FOLDERS.items():
        for path in sorted((folder / name).rglob("*.wav")):
            try:
                voice = preprocess_audio(path.read_bytes())
            except AudioValidationError as error:
                print(f"Skipped {path.name}: {error}")
                skipped += 1
                continue
            rows.append(extract_features_vector(voice, feature_columns)[0])
            labels.append(label)

    if len(set(labels)) < 2:
        raise SystemExit("Found no recordings for one or both classes. Check the folder.")
    return np.array(rows), np.array(labels), skipped


def cross_validate(pipeline, x: np.ndarray, y: np.ndarray, repeats: int = 10) -> dict:
    scores: dict[str, list[float]] = {
        "accuracy": [], "sensitivity": [], "specificity": [], "roc_auc": []
    }
    folds = RepeatedStratifiedKFold(n_splits=5, n_repeats=repeats, random_state=42)

    for train, test in folds.split(x, y):
        model = clone(pipeline).fit(x[train], y[train])
        probability = model.predict_proba(x[test])[:, 1]
        predicted = (probability >= 0.5).astype(int)
        scores["accuracy"].append(accuracy_score(y[test], predicted))
        scores["sensitivity"].append(recall_score(y[test], predicted))
        scores["specificity"].append(recall_score(y[test], predicted, pos_label=0))
        scores["roc_auc"].append(roc_auc_score(y[test], probability))

    return {
        name: {"mean": round(float(np.mean(v)), 3), "std": round(float(np.std(v)), 3)}
        for name, v in scores.items()
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--output", type=Path, default=Path("evaluation.json"))
    args = parser.parse_args()

    classifier = VoiceClassifier()
    x, y, skipped = load_dataset(args.dataset, classifier.feature_columns)
    report = {
        "recordings": {"healthy": int((y == 0).sum()), "parkinsons": int(y.sum()), "skipped": skipped},
        "method": "5-fold cross-validation, repeated 10 times",
        "always_guessing_the_larger_class": round(float(max(np.mean(y), 1 - np.mean(y))), 3),
        "scores": cross_validate(classifier.pipeline, x, y),
    }

    args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
