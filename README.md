# NeuroVoice — Parkinson's Disease Detection Using Voice

NeuroVoice is a web-based machine learning project that analyzes voice recordings and predicts whether the submitted sample is classified as **Parkinson's-related** or **non-Parkinson's-related** by the trained classification model.

The application connects a frontend with a **FastAPI** backend. The backend preprocesses an uploaded WAV recording, extracts acoustic features, and passes those features to a saved machine learning pipeline to generate a prediction.

Deployed LINK - https://neurovoice-client.onrender.com/

> **Research / educational project:** NeuroVoice is a prototype for exploring voice-based machine learning classification. It is not a medical diagnostic device and must not be used to diagnose Parkinson's disease or make treatment decisions. Any prediction should be interpreted as an experimental model output, not a clinical conclusion.

---

## Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [How It Works](#how-it-works)
- [Machine Learning Approach](#machine-learning-approach)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Getting Started](#getting-started)
- [Using the Application](#using-the-application)
- [Limitations](#limitations)
- [Future Improvements](#future-improvements)
- [Contributors](#contributors)

## Project Overview

Parkinson's disease can affect speech and vocal characteristics. NeuroVoice explores whether measurable acoustic properties in a short voice sample can be used by a machine learning classifier to distinguish between the two classes represented in its training data.

The application accepts a WAV audio sample, processes it on the backend, extracts acoustic features, and returns a model prediction through an API.

## Key Features

- Upload a WAV voice recording for analysis.
- Backend audio preprocessing and acoustic feature extraction.
- Machine learning inference using a saved classification pipeline.
- FastAPI endpoints for health checks and predictions.
- Separate frontend and backend codebases.
- Prediction output returned to the frontend for display.

## How It Works

```text
User
  |
  v
Frontend
  |
  | WAV audio upload
  v
FastAPI Backend
  |
  v
Audio Preprocessing
  |
  v
Acoustic Feature Extraction
  |
  v
Saved ML Pipeline
(Logistic Regression + ANOVA-F feature selection)
  |
  v
Prediction
  |
  v
API Response
  |
  v
Frontend displays result
```

### Processing flow

1. **Audio input:** The user records or uploads a WAV voice sample through the frontend.
2. **API request:** The frontend sends the audio file to the backend prediction endpoint.
3. **Preprocessing:** The backend prepares the audio for feature extraction.
4. **Feature extraction:** Acoustic characteristics are extracted from the recording.
5. **Model inference:** The extracted feature vector is passed to the saved machine learning pipeline.
6. **Prediction response:** The backend returns the classification result to the frontend.

## Machine Learning Approach

The currently integrated model is a **Logistic Regression classifier with ANOVA-F feature selection**.

The pipeline uses acoustic information extracted from voice recordings. The project's feature set includes characteristics such as:

- Mel-Frequency Cepstral Coefficients (MFCCs) and their changes over time
- Pitch-related characteristics
- Voicing-related characteristics
- Spectral properties

The deployed pipeline expects **100 extracted features**. ANOVA-F feature selection is used to identify informative features, and Logistic Regression produces the classification output. The current prediction pipeline uses a **0.5 decision threshold**.

### Model inference at a high level

```text
WAV audio
   |
   v
Preprocessing
   |
   v
100 acoustic features
   |
   v
ANOVA-F feature selection
   |
   v
Logistic Regression
   |
   v
Predicted class
```

The model is loaded from a serialized `.joblib` artifact by the backend. The repository's integrated inference model should be distinguished from any separate experimental scripts that compare multiple classifiers.

## Technology Stack

| Area | Technology |
|---|---|
| Backend API | Python, FastAPI |
| Machine Learning | Scikit-learn |
| Model persistence | Joblib |
| Audio input | WAV |
| Feature extraction | Acoustic / speech features, including MFCCs |
| Frontend | See the `frontend` directory for the implemented framework and dependencies |

## Project Structure

```text
neurovoice/
├── backend/
│   └── Backend API, audio processing, feature extraction,
│       and machine learning inference
├── frontend/
│   └── User interface for recording/uploading audio
│       and displaying prediction results
└── .gitignore
```

The folders contain the implementation details. Refer to their dependency and configuration files for the exact local setup commands and environment requirements.

## API Endpoints

The FastAPI backend exposes the following application endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Checks backend health |
| `POST` | `/predict` | Accepts a WAV file, processes it, and returns a model prediction |

### Health check

```http
GET /health
```

Use this endpoint to verify that the backend service is responding.

### Prediction

```http
POST /predict
Content-Type: multipart/form-data
```

**Input:** A WAV audio file uploaded as a multipart form-data file.

**Backend operation:** Audio preprocessing → feature extraction → saved model inference.

**Output:** A JSON response containing the prediction result. Refer to the backend implementation for the exact response field names and class labels.

## Getting Started

The repository has separate frontend and backend folders. Set up each part independently.

### 1. Clone the repository

```bash
git clone https://github.com/AbhayPratap01/neurovoice.git
cd neurovoice
```

### 2. Set up the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows (PowerShell):**
```powershell
.\venv\Scripts\Activate.ps1
```

** macOS / Linux:**
```bash
source venv/bin/activate
```

Install the dependencies using the dependency file present in the backend directory. For example, if it contains `requirements.txt`:

```bash
pip install -r requirements.txt
```

Start the FastAPI application using the actual application module and ASGI variable defined in the backend source:

```bash
uvicorn <module_name>:<asgi_app_variable> --reload
```

For example, `main:app` is appropriate only if the backend contains `main.py` with a FastAPI instance named `app`. Check the backend source before using the command.

### 3. Set up the frontend

Open a second terminal:

```bash
cd frontend
```

Install dependencies using the package manager and lockfile present in the frontend directory. For an npm-based project with `package.json`, use:

```bash
npm install
```

Start the frontend using the development script defined in `package.json`:

```bash
npm run dev
```

If the frontend uses a different package manager or start script, follow its project configuration.

### 4. Connect frontend and backend

Make sure the frontend is configured to send requests to the address where the FastAPI backend is running. Configure the API base URL using the project's existing configuration or environment-variable convention.

> **Setup note:** The exact backend entry-point, frontend start command, API base URL configuration, and dependency filenames should be checked against the current source files before publishing these instructions as verified run commands.

## Using the Application

1. Start the backend and frontend.
2. Open the frontend in your browser.
3. Record or select a supported WAV voice sample.
4. Submit the sample for analysis.
5. Wait for the backend to process the audio and run model inference.
6. Review the classification result displayed by the application.

## Limitations

- Model predictions depend on the quality and characteristics of the input recording.
- Background noise, recording equipment, speaking style, language, age, and other factors may affect extracted features and predictions.
- Model performance depends on the dataset, preprocessing, feature extraction and evaluation methodology used during development.
- A model prediction is not a medical diagnosis.
- The current repository documentation does not publish validated clinical performance metrics; do not interpret predictions as clinically validated.

## Future Improvements

- Add a documented dataset description and data provenance.
- Publish reproducible training and evaluation instructions.
- Report appropriate evaluation metrics, such as precision, recall, F1-score, confusion matrix and ROC-AUC, when verified results are available.
- Add input validation and clearer audio-quality feedback.
- Improve automated tests for preprocessing and prediction endpoints.
- Add deployment documentation and API configuration guidance.
- Evaluate robustness across different recording conditions and datasets.

## Contributors

- **Abhay Pratap Singh** — [GitHub](https://github.com/AbhayPratap01)

---

If you find this project useful for learning or research, feel free to explore the repository and its implementation.

**Repository:** https://github.com/AbhayPratap01/neurovoice
