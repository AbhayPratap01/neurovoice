import json
import warnings

import joblib
import numpy as np
import pytest

from conftest import make_vowel, make_wav
from evaluate import cross_validate, load_dataset
from services.audio_preprocessing import preprocess_audio
from services.feature_extraction import extract_all_acoustic_features, extract_features_vector
from services.prediction import MODEL_DIR, VoiceClassifier


@pytest.fixture(scope="module")
def classifier():
    return VoiceClassifier()


def test_installed_scikit_learn_matches_the_model_file():
    # scikit-learn warns when a model was saved by a different version.
    with warnings.catch_warnings():
        warnings.simplefilter("error")
        joblib.load(MODEL_DIR / "best_exp_c_pipeline.joblib")


def test_code_and_model_agree_on_the_features(classifier):
    features = extract_all_acoustic_features(make_vowel())
    assert set(features) == set(classifier.feature_columns)
    assert all(np.isfinite(value) for value in features.values())


def test_missing_feature_is_an_error_not_a_zero():
    with pytest.raises(ValueError, match="not_a_feature"):
        extract_features_vector(make_vowel(), ["not_a_feature"])


def test_preprocessing_matches_the_training_format():
    padded = np.concatenate([np.zeros(48000), make_vowel(2, sample_rate=48000), np.zeros(48000)])
    stereo = np.stack([padded, padded], axis=1) * 0.3
    voice = preprocess_audio(make_wav(stereo, 48000))

    assert voice.ndim == 1
    assert np.max(np.abs(voice)) == pytest.approx(1, abs=0.01)
    assert len(voice) / 8000 == pytest.approx(2, abs=0.3)  # trimming works in 0.26 s frames


@pytest.mark.parametrize("pitch", [110, 140, 220])
def test_measures_pitch(pitch):
    features = extract_all_acoustic_features(make_vowel(pitch=pitch))
    assert features["f0_mean"] == pytest.approx(pitch, rel=0.05)


def test_evaluation_runs_end_to_end(classifier, tmp_path):
    for folder, base in (("HC_AH", 120), ("PD_AH", 200)):
        (tmp_path / folder).mkdir()
        for i in range(6):
            audio = make_wav(make_vowel(1.5, pitch=base + 4 * i))
            (tmp_path / folder / f"{i}.wav").write_bytes(audio)
    (tmp_path / "HC_AH" / "broken.wav").write_bytes(b"broken")

    x, y, skipped = load_dataset(tmp_path, classifier.feature_columns)
    scores = cross_validate(classifier.pipeline, x, y, repeats=1)

    assert x.shape == (12, 100)
    assert skipped == 1
    assert json.dumps(scores)
    assert all(0 <= score["mean"] <= 1 for score in scores.values())
