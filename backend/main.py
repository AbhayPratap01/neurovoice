"""NeuroVoice API: a student research prototype, not a medical device."""

import logging
import os
import threading
import time
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from services.audio_preprocessing import AudioValidationError
from services.prediction import VoiceClassifier

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("neurovoice")

MAX_FILE_BYTES = 15 * 1024 * 1024

DEFAULT_ORIGINS = (
    "http://localhost:5173,http://127.0.0.1:5173,https://neurovoice-client.onrender.com"
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Loading once at startup means a broken model stops the deploy, not a user's request.
    app.state.classifier = VoiceClassifier()
    logger.info("Model loaded: %s", app.state.classifier.config["model_name"])
    # In the background, so the server can answer health checks at once.
    threading.Thread(target=app.state.classifier.warm_up, daemon=True).start()
    yield


app = FastAPI(
    title="NeuroVoice API",
    description="Compares a recorded vowel with the recordings a model was trained on. "
    "Research prototype, not a medical device.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", DEFAULT_ORIGINS).split(",")
        if origin.strip()
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def failure(status_code: int, message: str) -> HTTPException:
    return HTTPException(status_code, detail={"success": False, "error": message})


@app.get("/")
def root() -> dict[str, str]:
    return {"name": app.title, "version": app.version, "docs": "/docs"}


@app.get("/health")
def health(request: Request) -> dict[str, Any]:
    classifier: VoiceClassifier = request.app.state.classifier
    return {
        "status": "ok",
        "model_loaded": True,
        "model_name": classifier.config["model_name"],
        "features_expected": len(classifier.feature_columns),
    }


# A plain function, not async: FastAPI then runs it in a worker thread, so the audio
# analysis does not block other requests.
@app.post("/predict")
def predict(request: Request, file: UploadFile = File(...)) -> dict[str, Any]:
    started_at = time.perf_counter()

    if not (file.filename or "").lower().endswith(".wav"):
        raise failure(400, "Only .wav recordings are accepted.")

    # Read one byte more than the limit, so an oversized file is never fully loaded.
    audio_bytes = file.file.read(MAX_FILE_BYTES + 1)
    if len(audio_bytes) > MAX_FILE_BYTES:
        raise failure(413, f"The file is larger than {MAX_FILE_BYTES // (1024 * 1024)} MB.")
    if not audio_bytes:
        raise failure(400, "The uploaded file is empty.")

    try:
        result = request.app.state.classifier.predict(audio_bytes)
    except AudioValidationError as error:
        raise failure(400, str(error)) from error
    except Exception as error:
        logger.exception("Analysis failed")
        raise failure(500, "The recording could not be analysed.") from error

    result["filename"] = file.filename
    result["processing_time_ms"] = round((time.perf_counter() - started_at) * 1000, 1)
    # Results are health-related, so they are not written to the log.
    logger.info("Recording analysed in %s ms", result["processing_time_ms"])
    return result
