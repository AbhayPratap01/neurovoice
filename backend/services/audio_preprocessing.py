"""Turns an uploaded WAV file into the signal the model was trained on.

These steps and constants must match training, or the model's output is meaningless:
mono, 8 kHz, peak-normalised, with silence trimmed from both ends.
"""

import io

import librosa
import numpy as np
import soundfile as sf

TARGET_SAMPLE_RATE = 8000
TRIM_TOP_DB = 25.0
MIN_DURATION_SECONDS = 1.0
MIN_RMS_ENERGY = 1e-4
# The app needs a few seconds of voice. Without a limit, a long file could block the server.
MAX_DURATION_SECONDS = 30.0


class AudioValidationError(ValueError):
    """The recording cannot be analysed. The message is safe to show to the user."""


def preprocess_audio(audio_bytes: bytes) -> np.ndarray:
    """Returns the trimmed voice as a 1D float32 array at 8 kHz."""
    try:
        with sf.SoundFile(io.BytesIO(audio_bytes)) as audio_file:
            if audio_file.format not in ("WAV", "WAVEX"):
                raise AudioValidationError("The file is not a valid WAV recording.")

            # Read the length from the header first, before decoding the audio.
            sample_rate = audio_file.samplerate
            if audio_file.frames / sample_rate > MAX_DURATION_SECONDS:
                raise AudioValidationError(
                    f"The recording is longer than {MAX_DURATION_SECONDS:.0f} seconds."
                )
            signal = audio_file.read(dtype="float32")
    except sf.LibsndfileError as error:
        raise AudioValidationError("The file is not a valid WAV recording.") from error

    if signal.size == 0:
        raise AudioValidationError("The recording is empty.")
    if not np.all(np.isfinite(signal)):
        raise AudioValidationError("The recording contains invalid samples.")

    if signal.ndim > 1:
        signal = signal.mean(axis=1)
    if sample_rate != TARGET_SAMPLE_RATE:
        signal = librosa.resample(signal, orig_sr=sample_rate, target_sr=TARGET_SAMPLE_RATE)

    peak = float(np.max(np.abs(signal)))
    if peak == 0:
        raise AudioValidationError("The recording is silent.")

    voice, _ = librosa.effects.trim(signal / peak, top_db=TRIM_TOP_DB)

    if len(voice) < MIN_DURATION_SECONDS * TARGET_SAMPLE_RATE:
        raise AudioValidationError(
            "The recording has less than 1 second of voice. "
            'Hold a steady "ah" sound for 3 to 5 seconds.'
        )
    if float(np.sqrt(np.mean(voice**2))) < MIN_RMS_ENERGY:
        raise AudioValidationError("The recording is too quiet.")

    return voice
