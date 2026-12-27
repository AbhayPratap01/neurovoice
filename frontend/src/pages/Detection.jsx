import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AudioLines,
  Check,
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
import { useRecorder } from "../hooks/useRecorder";
import { predictVoice } from "../services/api";
import { convertToWav } from "../utils/audioUtils";

const MAX_RECORDING_TIME = 5;
const MIN_RECORDING_TIME = 1.5;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

const formatTime = (seconds) => `00:0${Math.floor(seconds)}.${Math.floor((seconds % 1) * 10)}`;

export default function Detection() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("record");
  const [audio, setAudio] = useState(null); // { file, url }
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const chooseAudio = (file) => {
    setError("");
    setAudio({ file, url: URL.createObjectURL(file) });
  };

  const recorder = useRecorder({
    minSeconds: MIN_RECORDING_TIME,
    maxSeconds: MAX_RECORDING_TIME,
    onRecorded: chooseAudio,
    onError: setError,
  });
  const { isRecording, seconds: recordingTime } = recorder;

  useEffect(() => {
    if (!audio) return;
    return () => URL.revokeObjectURL(audio.url);
  }, [audio]);

  // Explain a long wait instead of leaving the user guessing.
  useEffect(() => {
    if (!isAnalyzing) return;
    const timer = setTimeout(() => setIsSlow(true), 5000);
    return () => clearTimeout(timer);
  }, [isAnalyzing]);

  const startRecording = () => {
    setError("");
    recorder.start();
  };

  const handleFile = (file) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setError("The file is larger than 15 MB.");
      return;
    }
    // Whether it really is audio is checked when it is decoded.
    chooseAudio(file);
  };

  const handleFileInput = (event) => {
    handleFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const reset = () => {
    setAudio(null);
    setError("");
  };

  const handleAnalyze = async () => {
    setError("");
    setIsSlow(false);
    setIsAnalyzing(true);

    try {
      const wavFile = await convertToWav(audio.file);
      const result = await predictVoice(wavFile);
      navigate("/results", { state: { result, audioFile: wavFile } });
    } catch (analysisError) {
      setError(analysisError.message);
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
            Voice studio
          </p>

          <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Analyze your voice
          </h1>

          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base sm:leading-7">
            Record a sustained &ldquo;/a/&rdquo; vowel sound or upload an existing audio
            sample. A clear, steady sound works best.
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
          {mode === "record" && !audio && (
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
                    stream={recorder.stream}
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
                        onClick={recorder.stop}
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
          {mode === "upload" && !audio && (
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
                  WAV · MP3 · M4A · WEBM · OGG · Max 15 MB, 30 s
                </span>
              </button>
            </div>
          )}

          {/* =================================================
              AUDIO PREVIEW & ANALYSIS
          ================================================== */}
          {audio && (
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
                        {audio.file.name}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono-tabular shrink-0 rounded-full border border-teal-600/20 bg-teal-500/10 px-2.5 py-1 text-[11px] font-medium text-teal-700 dark:border-cyan-400/20 dark:bg-cyan-400/10 dark:text-cyan-300">
                    Ready
                  </span>
                </div>

                {/* Audio playback */}
                <div className="mt-5 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
                  <audio controls src={audio.url} className="w-full" />
                </div>

                {/* File metadata */}
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Filename
                    </p>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm">
                      {audio.file.name}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Size
                    </p>
                    <p className="font-mono-tabular mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm">
                      {(audio.file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sent as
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
                    onClick={reset}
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
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Waves className="h-4 w-4" />
                        Analyze Voice
                      </>
                    )}
                  </button>
                </div>

                <p role="status" className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  {isAnalyzing &&
                    (isSlow
                      ? "Waking up the free server. The first analysis can take over a minute."
                      : "Measuring your recording...")}
                </p>
              </div>
            </div>
          )}

          {/* Instructions footer */}
          {!audio && !error && (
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
          {!audio && error && (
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
          Student research prototype, not a medical test. Your recording is sent to the server
          for analysis and is not stored.
        </p>
      </div>
    </main>
  );
}
