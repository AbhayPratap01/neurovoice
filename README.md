# NeuroVoice

[![CI](https://github.com/AbhayPratap01/neurovoice/actions/workflows/ci.yml/badge.svg)](https://github.com/AbhayPratap01/neurovoice/actions/workflows/ci.yml)

NeuroVoice records a short "ah" sound, measures 100 features of the voice, and shows whether a machine learning model finds it closer to recordings from people with or without Parkinson's disease.

> **This is a student research prototype, not a medical test.** A result cannot show whether someone has or does not have Parkinson's. For any health concern, see a doctor.

**[Try the live demo](https://neurovoice-client.onrender.com/)**. The server is on a free plan, so the first analysis can take over a minute.

![Home page](docs/home.png)

<details>
<summary>See a result page (made from a computer-generated sound)</summary>

![Result page](docs/result.png)

</details>

## How it works

```mermaid
flowchart LR
    A[Browser<br/>records or uploads,<br/>converts to WAV] --> B[FastAPI<br/>checks the file]
    B --> C[Preprocess<br/>8 kHz mono, trim silence]
    C --> D[Measure<br/>100 features]
    D --> E[Random Forest<br/>uses the best 20]
    E --> F[Score and<br/>explanation]
```

| Features | What they describe |
|---|---|
| MFCCs and their changes (78) | The shape of the sound and how it moves from moment to moment |
| Spectral descriptors (12) | Brightness, spread, noisiness and energy |
| Spectral contrast (5) | Peaks against valleys in five frequency bands |
| Pitch and voicing (5) | How high the voice is and how steady |

Of the 20 features that the model uses, 18 measure variation over time rather than averages.

## The model

- **Algorithm:** a Random Forest of 200 trees with a depth of 4. The small depth limits overfitting.
- **Pipeline:** scaling, then selection of 20 features (ANOVA F-test), then the classifier. All three are saved together in one file.
- **Data:** 64 training recordings of a sustained "ah", from the public [Figshare voice dataset](https://figshare.com/articles/dataset/Voice_Samples_for_Patients_with_Parkinson_s_Disease_and_Healthy_Controls/23849127).

**Accuracy is not published here yet.** The original training notebook is not in this repository, so I do not quote a number that you cannot check. To measure it, download the dataset and run:

```bash
cd backend
python evaluate.py path/to/dataset
```

It uses repeated 5-fold cross-validation and refits scaling and feature selection in every fold, so nothing leaks from the test recordings. It reports accuracy, sensitivity, specificity and ROC AUC, next to the score of always guessing the larger class.

## Run it

You need Python 3.13 and Node.js 22.12 or later.

```bash
git clone https://github.com/AbhayPratap01/neurovoice.git
cd neurovoice/backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload        # http://localhost:8000/docs
```

In a second terminal:

```bash
cd neurovoice/frontend
npm install
npm run dev                      # http://localhost:5173
```

## API

`POST /predict` takes one WAV file in the form field `file`: up to 15 MB and 30 seconds, with at least 1 second of voice.

```json
{
  "success": true,
  "predicted_class": 0,
  "prediction_label": "Closer to the healthy recordings",
  "probability_parkinsons": 0.1869,
  "probability_healthy": 0.8131,
  "decision_threshold_applied": 0.5,
  "feature_count_used": 100,
  "disclaimer": "Student research prototype, not a medical device. ...",
  "filename": "recording.wav",
  "processing_time_ms": 25.1
}
```

An unusable recording returns status 400 with the reason, for example when it is silent or too short. `GET /health` shows which model is loaded.

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest
```

There are 20 tests. They check that the code and the model agree on every feature, that the installed scikit-learn matches the saved model, that pitch is measured correctly on generated sounds, and that broken, silent, disguised or oversized files are rejected. The tests use generated sounds, so no real person's voice is in this repository.

## Privacy

Recordings are analysed in memory and are not saved. Results are not written to the server log.

## Limits

- 64 recordings is very little data. The model can easily be wrong about a new voice, microphone, room or language.
- It does not check that the sound is a voice. Noise or music also gets a score.
- The score is not a calibrated probability, and it is not anyone's chance of having Parkinson's.

## Contributors

- [Abhay Pratap Singh](https://github.com/AbhayPratap01): application, API and interface
- [exinc-psharma](https://github.com/exinc-psharma): improved voice model ([pull request 2](https://github.com/AbhayPratap01/neurovoice/pull/2))

In December 2026, an AI coding assistant wrote most of a revision: tests, input checks, the evaluation script, clearer wording and this README. The trained model and its predictions did not change.

## License

[MIT](LICENSE)
