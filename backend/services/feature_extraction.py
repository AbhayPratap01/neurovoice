"""Measures 100 acoustic features of a voice recording.

- MFCCs (13): the shape of the sound spectrum, plus how it changes (delta, delta-delta)
- Spectral descriptors: brightness, spread, noisiness and energy
- Spectral contrast: peaks against valleys in 5 frequency bands
- Pitch (F0) and the share of the recording that is voiced

The calculations must match training exactly. Do not tune them without retraining.
"""

from typing import Dict, List
import numpy as np
import librosa
from scipy.signal import correlate, find_peaks


N_FFT: int = 512
HOP_LENGTH: int = 128
TARGET_SR: int = 8000
N_MFCC: int = 13


def extract_all_acoustic_features(y: np.ndarray, sr: int = TARGET_SR, n_mfcc: int = N_MFCC) -> Dict[str, float]:
    """Returns every feature by name for a preprocessed voice signal."""
    feats: Dict[str, float] = {}

    # ------------------------------------------------------------
    # 1. MFCCs + DELTA + DELTA-DELTA (Static & Dynamic Vocal Tract)
    # ------------------------------------------------------------
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=n_mfcc, n_fft=N_FFT, hop_length=HOP_LENGTH)
    for i in range(n_mfcc):
        feats[f'mfcc_{i+1}_mean'] = float(np.mean(mfccs[i]))
        feats[f'mfcc_{i+1}_std']  = float(np.std(mfccs[i]))

    delta_mfcc = librosa.feature.delta(mfccs)
    delta2_mfcc = librosa.feature.delta(mfccs, order=2)
    for i in range(n_mfcc):
        feats[f'delta_mfcc_{i+1}_mean']  = float(np.mean(delta_mfcc[i]))
        feats[f'delta_mfcc_{i+1}_std']   = float(np.std(delta_mfcc[i]))
        feats[f'delta2_mfcc_{i+1}_mean'] = float(np.mean(delta2_mfcc[i]))
        feats[f'delta2_mfcc_{i+1}_std']  = float(np.std(delta2_mfcc[i]))

    # ------------------------------------------------------------
    # 2. Spectral Descriptors
    # ------------------------------------------------------------
    spec_cent = librosa.feature.spectral_centroid(y=y, sr=sr, n_fft=N_FFT, hop_length=HOP_LENGTH)[0]
    feats['spectral_centroid_mean'] = float(np.mean(spec_cent))
    feats['spectral_centroid_std']  = float(np.std(spec_cent))

    spec_bw = librosa.feature.spectral_bandwidth(y=y, sr=sr, n_fft=N_FFT, hop_length=HOP_LENGTH)[0]
    feats['spectral_bandwidth_mean'] = float(np.mean(spec_bw))
    feats['spectral_bandwidth_std']  = float(np.std(spec_bw))

    spec_roll = librosa.feature.spectral_rolloff(y=y, sr=sr, n_fft=N_FFT, hop_length=HOP_LENGTH)[0]
    feats['spectral_rolloff_mean'] = float(np.mean(spec_roll))
    feats['spectral_rolloff_std']  = float(np.std(spec_roll))

    zcr = librosa.feature.zero_crossing_rate(y, hop_length=HOP_LENGTH)[0]
    feats['zcr_mean'] = float(np.mean(zcr))
    feats['zcr_std']  = float(np.std(zcr))

    rms = librosa.feature.rms(y=y, hop_length=HOP_LENGTH)[0]
    feats['rms_mean'] = float(np.mean(rms))
    feats['rms_std']  = float(np.std(rms))

    spec_flat = librosa.feature.spectral_flatness(y=y, n_fft=N_FFT, hop_length=HOP_LENGTH)[0]
    feats['spectral_flatness_mean'] = float(np.mean(spec_flat))
    feats['spectral_flatness_std']  = float(np.std(spec_flat))

    # Spectral contrast (Nyquist ceiling safe: fmin=100 Hz, n_bands=4)
    try:
        spec_contrast = librosa.feature.spectral_contrast(
            y=y, sr=sr, n_fft=N_FFT, hop_length=HOP_LENGTH, fmin=100.0, n_bands=4
        )
        for i in range(spec_contrast.shape[0]):
            feats[f'spectral_contrast_{i+1}_mean'] = float(np.mean(spec_contrast[i]))
    except Exception:
        for i in range(5):
            feats[f'spectral_contrast_{i+1}_mean'] = 0.0

    # ------------------------------------------------------------
    # 3. Pitch (F0) & Voicing Statistics
    # ------------------------------------------------------------
    # The FFT method gives the same peak as np.correlate, in a fraction of the time.
    corr = correlate(y, y, mode='full', method='fft')[len(y)-1:]
    min_lag = int(sr / 400)
    max_lag = int(sr / 70)
    peak_lag = min_lag + int(np.argmax(corr[min_lag:max_lag])) if len(corr) > max_lag else 0

    if peak_lag > 0 and corr[0] > 0:
        dist = max(1, int(peak_lag * 0.7))
        peaks, _ = find_peaks(y, distance=dist, height=np.std(y) * 0.2)
        periods = np.diff(peaks) / sr
    else:
        periods = np.array([])

    if len(periods) >= 8:
        f0_cycles = 1.0 / periods[periods > 0]
        feats['f0_mean']   = float(np.mean(f0_cycles))
        feats['f0_std']    = float(np.std(f0_cycles))
        feats['f0_min']    = float(np.min(f0_cycles))
        feats['f0_max']    = float(np.max(f0_cycles))
        feats['voiced_fraction'] = float(len(periods) / (len(y) / peak_lag))
    else:
        # Fallback to probabilistic YIN
        f0_pi, _, _ = librosa.pyin(y, fmin=70, fmax=400, sr=sr)
        valid_f0 = f0_pi[~np.isnan(f0_pi)]
        feats['f0_mean']   = float(np.mean(valid_f0)) if len(valid_f0) > 0 else 0.0
        feats['f0_std']    = float(np.std(valid_f0)) if len(valid_f0) > 0 else 0.0
        feats['f0_min']    = float(np.min(valid_f0)) if len(valid_f0) > 0 else 0.0
        feats['f0_max']    = float(np.max(valid_f0)) if len(valid_f0) > 0 else 0.0
        feats['voiced_fraction'] = float(len(valid_f0) / len(f0_pi)) if len(f0_pi) > 0 else 0.0

    return feats


def extract_features_vector(
    y: np.ndarray,
    feature_columns: List[str],
    sr: int = TARGET_SR
) -> np.ndarray:
    """Returns the features as one row, in the column order the model expects."""
    features = extract_all_acoustic_features(y, sr=sr)

    # A missing name is a bug. Filling it with zero would quietly corrupt the result.
    missing = [name for name in feature_columns if name not in features]
    if missing:
        raise ValueError(f"Features not computed: {missing}")

    row = np.array([[features[name] for name in feature_columns]], dtype=np.float64)
    return np.nan_to_num(row, nan=0.0, posinf=0.0, neginf=0.0)
