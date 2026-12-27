import io
import sys
from pathlib import Path

import numpy as np
import pytest
import soundfile as sf
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from main import app  # noqa: E402


def make_vowel(seconds: float = 3.0, pitch: float = 140.0, sample_rate: int = 8000) -> np.ndarray:
    """A synthetic "ah": harmonics with a little vibrato. No real person's voice is stored."""
    t = np.arange(int(seconds * sample_rate)) / sample_rate
    phase = 2 * np.pi * pitch * t + 0.3 * np.sin(2 * np.pi * 5 * t)
    signal = sum(np.sin(k * phase) / k for k in range(1, 15))
    return (0.8 * signal / np.max(np.abs(signal))).astype("float32")


def make_wav(signal: np.ndarray, sample_rate: int = 8000, file_format: str = "WAV") -> bytes:
    buffer = io.BytesIO()
    sf.write(buffer, signal, sample_rate, format=file_format)
    return buffer.getvalue()


@pytest.fixture(scope="session")
def client():
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client
