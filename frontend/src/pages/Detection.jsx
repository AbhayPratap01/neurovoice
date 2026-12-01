import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AudioLines,
  Check,
  CheckCircle2,
  CircleAlert,
  FileAudio,
  Info,
  LoaderCircle,
  Mic,
  RotateCcw,
  Upload,
  Waves,
} from "lucide-react";

import AudioWaveform from "../components/AudioWaveforms";
import { predictVoice } from "../services/api";
import { convertBlobToWav } from "../utils/audioUtils";

const MAX_RECORDING_TIME = 5;
const MIN_RECORDING_TIME = 1.5;

const ANALYSIS_STAGES = [
  "Preparing 16-bit PCM WAV stream",
  "Trimming silence & normalizing to 8 kHz mono",
  "Extracting 100 temporal, spectral & pitch descriptors",
  "Evaluating Exp C2 Random Forest ensemble",
];

export default function Detection() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("upload");
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(0);
  const [microphoneStream, setMicrophoneStream] = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const recordingStartTimeRef = useRef(null);
  const fileInputRef = useRef(null);

  /* -----------------------------
     Analysis stage visual progression
  ------------------------------ */
  useEffect(() => {
    if (!isAnalyzing) {
      return;
    }

    const timers = [
      setTimeout(() => setAnalysisStage(1), 450),
      setTimeout(() => setAnalysisStage(2), 1100),
      setTimeout(() => setAnalysisStage(3), 1850),
    ];

    return () => timers.forEach((t) => clearTimeout(t));
  }, [isAnalyzing]);

  /* -----------------------------
     Recording timer
  ------------------------------ */
  useEffect(() => {
    if (!isRecording) {
      clearInterval(timerRef.current);
      return;
    }

    recordingStartTimeRef.current = Date.now();

    timerRef.current = setInterval(() => {
      if (!recordingStartTimeRef.current) return;

      const elapsed = (Date.now() - recordingStartTimeRef.current) / 1000;
      const clampedElapsed = Math.min(elapsed, MAX_RECORDING_TIME);
      setRecordingTime(clampedElapsed);

      if (elapsed >= MAX_RECORDING_TIME) {
        clearInterval(timerRef.current);
        if (
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== "inactive"
        ) {
          mediaRecorderRef.current.stop();
        }
        setIsRecording(false);
      }
    }, 50);

    return () => clearInterval(timerRef.current);
  }, [isRecording]);

  /* -----------------------------
     Cleanup
  ------------------------------ */
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      if (microphoneStream) {
        microphoneStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [audioUrl, microphoneStream]);

  const formatTime = (seconds) => {
    const safeSeconds = Math.min(Math.max(seconds, 0), MAX_RECORDING_TIME);
    const secondsPart = Math.floor(safeSeconds);
    const milliseconds = Math.floor((safeSeconds % 1) * 10);
    return `00:${String(secondsPart).padStart(2, "0")}.${milliseconds}`;
  };

  /* -----------------------------
     Start recording
  ------------------------------ */
  const startRecording = async () => {
    try {
      setError("");

      if (microphoneStream) {
        microphoneStream.getTracks().forEach((track) => track.stop());
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch (constraintErr) {
        if (
          constraintErr.name === "OverconstrainedError" ||
          constraintErr.name === "TypeError"
        ) {
          console.warn(
            "Microphone constraints rejected, falling back to default audio:",
            constraintErr
          );
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw constraintErr;
        }
      }

      setMicrophoneStream(stream);

      let recorder;
      try {
        if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
          recorder = new MediaRecorder(stream, {
            mimeType: "audio/webm;codecs=opus",
          });
        } else {
          recorder = new MediaRecorder(stream);
        }
      } catch {
        recorder = new MediaRecorder(stream);
      }

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = (event) => {
        console.error("MediaRecorder error:", event);
        setError("An error occurred while recording your voice.");
        setIsRecording(false);
        clearInterval(timerRef.current);
      };

      recorder.onstop = () => {
        const elapsed = recordingStartTimeRef.current
          ? (Date.now() - recordingStartTimeRef.current) / 1000
          : recordingTime;

        if (elapsed < MIN_RECORDING_TIME) {
          setError(
            "The recording is too short. Please record for at least 1.5 seconds."
          );
          stream.getTracks().forEach((track) => track.stop());
          setMicrophoneStream(null);
          setRecordingTime(0);
          recordingStartTimeRef.current = null;
          return;
        }

        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);

        setAudioUrl(url);
        setAudioFile(
          new File([blob], "neurovoice-recording.webm", { type: mimeType })
        );

        stream.getTracks().forEach((track) => track.stop());
        setMicrophoneStream(null);
        recordingStartTimeRef.current = null;
      };

      recorder.start();
      setRecordingTime(0);
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone access error:", err);
      setIsRecording(false);
      setMicrophoneStream(null);

      let userMsg =
        "Microphone access was denied or is unavailable. Please allow microphone permission and try again.";
      if (
        err?.name === "NotAllowedError" ||
        err?.name === "PermissionDeniedError"
      ) {
        userMsg =
          "Microphone permission was denied. Please allow microphone access in your browser settings to record your voice.";
      } else if (
        err?.name === "NotFoundError" ||
        err?.name === "DevicesNotFoundError"
      ) {
        userMsg =
          "No microphone detected on your device. Please connect a microphone or use file upload.";
      } else if (
        err?.name === "NotReadableError" ||
        err?.name === "TrackStartError"
      ) {
        userMsg =
          "Your microphone is in use by another application. Please close other audio apps and try again.";
      }

      setError(userMsg);
    }
  };

  /* -----------------------------
     Stop recording
  ------------------------------ */
  const stopRecording = () => {
    clearInterval(timerRef.current);
    setIsRecording(false);

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  /* -----------------------------
     Handle uploaded file
  ------------------------------ */
  const handleFile = (file) => {
    if (!file) return;
    setError("");

    const allowedExtensions = [
      ".wav",
      ".mp3",
      ".mpeg",
      ".m4a",
      ".mp4",
      ".webm",
      ".ogg",
    ];
    const fileName = file.name.toLowerCase();
    const hasAllowedExtension = allowedExtensions.some((ext) =>
      fileName.endsWith(ext)
    );
    const isAudio = file.type.startsWith("audio/") || hasAllowedExtension;

    if (!isAudio) {
      setError("Please select a valid audio file.");
      return;
    }

    const MAX_FILE_SIZE = 25 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      setError("The selected file is larger than the 25 MB limit.");
      return;
    }

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    setAudioFile(file);
    setAudioUrl(URL.createObjectURL(file));
    setMode("upload");
  };

  const handleFileInput = (event) => {
    const file = event.target.files?.[0];
    handleFile(file);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    handleFile(file);
  };

  /* -----------------------------
     Reset
  ------------------------------ */
  const resetRecording = () => {
    clearInterval(timerRef.current);

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    if (microphoneStream) {
      microphoneStream.getTracks().forEach((track) => track.stop());
    }

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    setAudioUrl(null);
    setAudioFile(null);
    setMicrophoneStream(null);
    setRecordingTime(0);
    setIsRecording(false);
    setIsAnalyzing(false);
    setError("");

    recordingStartTimeRef.current = null;
    audioChunksRef.current = [];

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  /* -----------------------------
     Analyze voice
  ------------------------------ */
  const handleAnalyze = async () => {
    if (!audioFile) {
      setError("Please record or upload a voice sample first.");
      return;
    }

    setError("");
    setAnalysisStage(0);
    setIsAnalyzing(true);

    try {
      let wavFile = audioFile;

      if (!audioFile.name.toLowerCase().endsWith(".wav")) {
        const wavBlob = await convertBlobToWav(audioFile);
        wavFile = new File([wavBlob], "neurovoice-recording.wav", {
          type: "audio/wav",
        });
      }

      const result = await predictVoice(wavFile);

      navigate("/results", {
        state: {
          result,
          audioFile: wavFile,
        },
      });
    } catch (err) {
      console.error("Voice analysis failed:", err);
      setError(
        err?.message || "Unable to analyze the voice sample. Please try again."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const progressPct = Math.min((recordingTime / MAX_RECORDING_TIME) * 100, 100);
  const minThresholdPct = (MIN_RECORDING_TIME / MAX_RECORDING_TIME) * 100;
  const reachedMinDuration = recordingTime >= MIN_RECORDING_TIME;

  return (
    <main className="nv-page-enter relative min-h-screen overflow-hidden pt-20 sm:pt-24">
      {/* Subtle studio ambient glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="nv-ambient-drift absolute left-1/2 top-24 h-[380px] w-[460px] -translate-x-1/2 rounded-full bg-cyan-500/8 blur-[130px] dark:bg-cyan-400/[0.06]" />
      </div>

      <div className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Back link */}
        <Link
          to="/"
          className="group mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white sm:mb-8"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back to Overview
        </Link>

        {/* Heading */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10 sm:h-14 sm:w-14">
            <AudioLines className="h-6 w-6 text-cyan-700 dark:text-cyan-400" />
          </div>

          <p className="font-mono-tabular mt-4 text-xs font-semibold tracking-[0.2em] text-cyan-700 uppercase dark:text-cyan-400">
            Acoustic Studio
          </p>

          <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Analyze your voice
          </h1>

          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base sm:leading-7">
            Record a sustained &ldquo;/a/&rdquo; vowel sound or upload an existing audio
            sample for feature extraction.
          </p>
        </div>

        {/* Main Studio Card */}
        <div className="nv-card mt-8 rounded-3xl p-4 sm:mt-10 sm:p-8">
          {/* Sliding segmented mode selector */}
          <div className="relative mx-auto grid max-w-sm grid-cols-2 rounded-xl border border-slate-200/80 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/[0.04]">
            <div
              className={`pointer-events-none absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-cyan-400 ${mode === "upload" ? "translate-x-[calc(100%+2px)]" : "translate-x-0"
                }`}
            />

            <button
              type="button"
              onClick={() => {
                setError("");
                setMode("record");
              }}
              disabled={isAnalyzing || isRecording}
              className={`relative z-10 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 sm:text-sm ${mode === "record"
                ? "text-slate-900 dark:text-slate-950"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
            >
              <Mic className="h-4 w-4" />
              Record
            </button>

            <button
              type="button"
              onClick={() => {
                setError("");
                setMode("upload");
              }}
              disabled={isAnalyzing || isRecording}
              className={`relative z-10 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 sm:text-sm ${mode === "upload"
                ? "text-slate-900 dark:text-slate-950"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
            >
              <Upload className="h-4 w-4" />
              Upload
            </button>
          </div>

          {/* =================================================
              RECORD MODE
          ================================================== */}
          {mode === "record" && !audioUrl && (
            <div className="nv-page-enter mt-8">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-white/[0.08] dark:bg-[#050c18] sm:p-10">
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10">
                    <Mic className="h-5 w-5 text-cyan-700 dark:text-cyan-400" />
                  </div>

                  <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white sm:text-xl">
                    {isRecording ? 'Keep saying "AH"...' : "Ready to record"}
                  </h2>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                    {isRecording
                      ? `Hold a steady vowel tone. Auto-stops at ${MAX_RECORDING_TIME} seconds.`
                      : 'Take a breath and sustain the vowel sound "AH" clearly for 1.5 to 5 seconds.'}
                  </p>
                </div>

                {/* Live oscilloscope waveform */}
                <div className="mt-7">
                  <AudioWaveform
                    stream={microphoneStream}
                    active={isRecording}
                    height={188}
                  />
                </div>

                {/* Precision timer & min-duration bar */}
                <div className="mt-7 text-center">
                  <div className="font-mono-tabular text-4xl font-semibold tracking-tight text-slate-900 dark:text-white">
                    {formatTime(recordingTime)}
                  </div>

                  <div className="relative mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full transition-[width,background-color] duration-100 ${reachedMinDuration
                        ? "bg-teal-600 dark:bg-cyan-400"
                        : "bg-cyan-600 dark:bg-cyan-400/80"
                        }`}
                      style={{ width: `${progressPct}%` }}
                    />
                    {/* 1.5s minimum threshold marker */}
                    <div
                      className="absolute bottom-0 top-0 w-0.5 bg-slate-400/70 dark:bg-white/40"
                      style={{ left: `${minThresholdPct}%` }}
                      title="Minimum 1.5s required"
                    />
                  </div>

                  <div className="font-mono-tabular mx-auto mt-2 flex max-w-xs justify-between text-[11px] text-slate-400 dark:text-slate-500">
                    <span>0.0s</span>
                    <span
                      className={
                        reachedMinDuration
                          ? "font-medium text-teal-600 dark:text-cyan-400"
                          : ""
                      }
                    >
                      1.5s min
                    </span>
                    <span>{MAX_RECORDING_TIME}.0s max</span>
                  </div>
                </div>

                {/* Record button with concentric pulse rings */}
                <div className="mt-8 flex justify-center">
                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={startRecording}
                      disabled={isAnalyzing}
                      className="group relative flex h-20 w-20 items-center justify-center rounded-full bg-slate-900 text-white shadow-[0_12px_28px_-8px_rgba(15,23,42,0.45)] transition-all duration-200 hover:scale-105 hover:bg-slate-800 disabled:opacity-50 dark:bg-cyan-400 dark:text-slate-950 dark:shadow-[0_12px_28px_-8px_rgba(34,211,238,0.35)] dark:hover:bg-cyan-300"
                      aria-label="Start recording"
                    >
                      <Mic className="h-7 w-7 transition-transform group-hover:scale-110" />
                    </button>
                  ) : (
                    <div className="relative flex items-center justify-center">
                      <span className="nv-pulse-ring pointer-events-none absolute h-20 w-20 rounded-full border-2 border-cyan-600/45 dark:border-cyan-400/50" />
                      <span
                        className="nv-pulse-ring pointer-events-none absolute h-20 w-20 rounded-full border-2 border-cyan-600/30 dark:border-cyan-400/30"
                        style={{ animationDelay: "0.7s" }}
                      />
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="group relative z-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-cyan-500/25 bg-cyan-600 text-white shadow-lg transition hover:scale-105 hover:bg-cyan-500 dark:border-cyan-400/25 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                        aria-label="Stop recording"
                      >
                        <div className="h-6 w-6 rounded-md bg-white transition-transform group-hover:scale-90 dark:bg-slate-950" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="mt-4 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isRecording
                    ? "Click to stop capture"
                    : "Click the microphone to begin"}
                </p>
              </div>
            </div>
          )}

          {/* =================================================
              UPLOAD MODE
          ================================================== */}
          {mode === "upload" && !audioUrl && (
            <div className="nv-page-enter mt-8">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleFileInput}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                disabled={isAnalyzing}
                className={`group flex min-h-72 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 disabled:opacity-50 ${dragActive
                  ? "scale-[1.005] border-cyan-600 bg-cyan-500/[0.06] dark:border-cyan-400 dark:bg-cyan-400/[0.06]"
                  : "border-slate-300/90 bg-slate-50/70 hover:border-cyan-600/45 hover:bg-slate-50 dark:border-white/10 dark:bg-[#050c18] dark:hover:border-cyan-400/35 dark:hover:bg-white/[0.02]"
                  }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-600/20 bg-cyan-500/10 transition-transform duration-300 group-hover:-translate-y-1 dark:border-cyan-400/20 dark:bg-cyan-400/10">
                  <FileAudio className="h-6 w-6 text-cyan-700 dark:text-cyan-400" />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">
                  Upload a voice recording
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Drag and drop your audio file here, or click to browse your device.
                </p>

                <span className="font-mono-tabular mt-5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[11px] font-medium text-slate-600 shadow-2xs dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                  WAV · MP3 · M4A · WEBM · OGG · Max 25 MB
                </span>
              </button>
            </div>
          )}

          {/* =================================================
              AUDIO PREVIEW & ANALYSIS
          ================================================== */}
          {audioUrl && audioFile && (
            <div className="nv-page-enter mt-8">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-white/[0.08] dark:bg-[#050c18] sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-teal-700 dark:bg-cyan-400/15 dark:text-cyan-400">
                      <Check className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Voice sample ready
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {audioFile.name}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono-tabular shrink-0 rounded-full border border-teal-600/20 bg-teal-500/10 px-2.5 py-1 text-[11px] font-medium text-teal-700 dark:border-cyan-400/20 dark:bg-cyan-400/10 dark:text-cyan-300">
                    Ready
                  </span>
                </div>

                {/* Audio playback */}
                <div className="mt-5 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
                  <audio controls src={audioUrl} className="w-full" />
                </div>

                {/* File metadata */}
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Filename
                    </p>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm">
                      {audioFile.name}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Size
                    </p>
                    <p className="font-mono-tabular mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm">
                      {(audioFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Target Format
                    </p>
                    <p className="font-mono-tabular mt-1 text-xs font-semibold text-cyan-700 dark:text-cyan-400 sm:text-sm">
                      16-bit WAV
                    </p>
                  </div>
                </div>

                {/* Error banner */}
                {error && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 p-4">
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <div>
                      <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                        Analysis failed
                      </p>
                      <p className="mt-1 text-xs leading-5 text-rose-700/80 dark:text-rose-300/75">
                        {error}
                      </p>
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={resetRecording}
                    disabled={isAnalyzing}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Choose Another
                  </button>

                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                  >
                    {isAnalyzing ? (
                      <>
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                        Running Pipeline...
                      </>
                    ) : (
                      <>
                        <Waves className="h-4 w-4" />
                        Analyze Voice
                      </>
                    )}
                  </button>
                </div>

                {/* Live multi-stage analysis progress */}
                {isAnalyzing && (
                  <div className="nv-page-enter mt-5 rounded-xl border border-cyan-600/20 bg-white p-4 dark:border-cyan-400/15 dark:bg-white/[0.03]">
                    <div className="space-y-2.5">
                      {ANALYSIS_STAGES.map((stageLabel, index) => {
                        const completed = index < analysisStage;
                        const active = index === analysisStage;
                        return (
                          <div
                            key={stageLabel}
                            className={`flex items-center gap-2.5 text-xs transition-opacity duration-300 ${completed || active
                              ? "opacity-100"
                              : "opacity-40"
                              }`}
                          >
                            {completed ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600 dark:text-cyan-400" />
                            ) : active ? (
                              <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-cyan-600 dark:text-cyan-400" />
                            ) : (
                              <span className="h-4 w-4 shrink-0 rounded-full border border-slate-300 dark:border-white/20" />
                            )}
                            <span
                              className={
                                active
                                  ? "font-medium text-slate-900 dark:text-white"
                                  : "text-slate-600 dark:text-slate-400"
                              }
                            >
                              {stageLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Instructions footer */}
          {!audioUrl && !error && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-400" />
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                For best consistency with the research workflow, sustain a single clear
                vowel sound such as &ldquo;AH&rdquo; in a quiet room at a steady
                microphone distance.
              </p>
            </div>
          )}

          {/* Error before file */}
          {!audioUrl && error && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 p-4">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                  Something went wrong
                </p>
                <p className="mt-1 text-xs leading-5 text-rose-700/80 dark:text-rose-300/75">
                  {error}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Disclaimer */}
        <p className="mx-auto mt-7 max-w-2xl text-center text-xs leading-6 text-slate-400 dark:text-slate-500">
          Academic research prototype — outputs are experimental and do not constitute
          a medical diagnosis.
        </p>
      </div>
    </main>
  );
}
