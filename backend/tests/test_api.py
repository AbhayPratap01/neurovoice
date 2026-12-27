import numpy as np
import pytest

import main
from conftest import make_vowel, make_wav


def upload(client, content: bytes, name: str = "voice.wav"):
    return client.post("/predict", files={"file": (name, content, "audio/wav")})


def test_health_reports_the_loaded_model(client):
    body = client.get("/health").json()
    assert body["status"] == "ok"
    assert body["features_expected"] == 100
    assert "Random Forest" in body["model_name"]


def test_predict_returns_a_complete_result(client):
    response = upload(client, make_wav(make_vowel()))
    body = response.json()

    assert response.status_code == 200
    assert body["probability_parkinsons"] + body["probability_healthy"] == pytest.approx(1, abs=1e-3)
    assert body["predicted_class"] == int(body["probability_parkinsons"] >= 0.5)
    assert "not a medical device" in body["disclaimer"]


def test_same_recording_gives_the_same_result(client):
    audio = make_wav(make_vowel())
    first, second = upload(client, audio).json(), upload(client, audio).json()
    assert first["probability_parkinsons"] == second["probability_parkinsons"]


@pytest.mark.parametrize(
    ("content", "name", "message"),
    [
        (b"hello", "notes.txt", "Only .wav"),
        (b"", "empty.wav", "empty"),
        (b"not really audio", "fake.wav", "not a valid WAV"),
        (make_wav(np.zeros(24000, dtype="float32")), "silent.wav", "silent"),
        (make_wav(make_vowel(0.5)), "short.wav", "less than 1 second"),
        (make_wav(make_vowel(31)), "long.wav", "longer than 30 seconds"),
        (make_wav(make_vowel(), file_format="FLAC"), "disguised.wav", "not a valid WAV"),
    ],
)
def test_unusable_uploads_get_a_clear_reason(client, content, name, message):
    response = upload(client, content, name)
    assert response.status_code == 400
    assert message in response.json()["detail"]["error"]


def test_oversized_file_is_rejected(client, monkeypatch):
    monkeypatch.setattr(main, "MAX_FILE_BYTES", 1000)
    assert upload(client, make_wav(make_vowel())).status_code == 413


def test_internal_errors_stay_private(client, monkeypatch):
    def broken(_audio):
        raise RuntimeError("secret path /srv/model")

    monkeypatch.setattr(client.app.state.classifier, "predict", broken)
    response = upload(client, make_wav(make_vowel()))
    assert response.status_code == 500
    assert "secret" not in response.text
