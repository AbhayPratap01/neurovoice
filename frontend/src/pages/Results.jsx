import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Cpu,
  FileAudio,
  Info,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import Reveal from "../components/Reveal";
import { useCountUp } from "../hooks/useCountUp";

function ProbabilityGauge({ probability, isBorderline, isParkinsons }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const clamped = Math.min(1, Math.max(0, probability));
  const animatedPercent = useCountUp(clamped * 100, 950);

  const radius = 100;
  const arcLength = Math.PI * radius;
  const offset = mounted ? arcLength * (1 - clamped) : arcLength;

  const strokeColor =
    isBorderline || isParkinsons ? "#d97706" : "#0891b2";
  const darkStrokeColor =
    isBorderline || isParkinsons ? "#fbbf24" : "#22d3ee";

  return (
    <div className="relative mx-auto flex flex-col items-center">
      <div className="relative w-full max-w-[270px]">
        <svg
          viewBox="0 0 260 148"
          className="w-full overflow-visible"
          role="img"
          aria-label={`Parkinson's class probability ${(clamped * 100).toFixed(1)}%`}
        >
          {/* Background Track */}
          <path
            d="M 30 130 A 100 100 0 0 1 230 130"
            fill="none"
            className="stroke-slate-200 dark:stroke-white/10"
            strokeWidth="14"
            strokeLinecap="round"
          />

          {/* 50% Decision Threshold Marker */}
          <line
            x1="130"
            y1="20"
            x2="130"
            y2="40"
            className="stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Animated Value Arc (Light) */}
          <path
            d="M 30 130 A 100 100 0 0 1 230 130"
            fill="none"
            stroke={strokeColor}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] dark:hidden"
          />

          {/* Animated Value Arc (Dark) */}
          <path
            d="M 30 130 A 100 100 0 0 1 230 130"
            fill="none"
            stroke={darkStrokeColor}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={offset}
            className="hidden transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] dark:block"
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-x-0 bottom-2 text-center">
          <div className="font-mono-tabular text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            {animatedPercent.toFixed(1)}%
          </div>
          <p className="mt-1 text-[11px] font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
            50.0% Threshold
          </p>
        </div>
      </div>

      <div className="font-mono-tabular mt-3 flex w-full max-w-[270px] justify-between text-[11px] text-slate-400 dark:text-slate-500">
        <span>0.0% Lower</span>
        <span>100.0% Higher</span>
      </div>
    </div>
  );
}

export default function Results() {
  const location = useLocation();
  const result = location.state?.result;
  const audioFile = location.state?.audioFile;

  const playbackUrl = useMemo(() => {
    if (!audioFile || !(audioFile instanceof Blob)) {
      return null;
    }
    return URL.createObjectURL(audioFile);
  }, [audioFile]);

  useEffect(() => {
    return () => {
      if (playbackUrl) {
        URL.revokeObjectURL(playbackUrl);
      }
    };
  }, [playbackUrl]);

  if (!result) {
    return (
      <main className="nv-page-enter flex min-h-screen items-center justify-center px-6 pt-24">
        <div className="nv-card mx-auto max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10">
            <Activity className="h-6 w-6 text-cyan-700 dark:text-cyan-400" />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">
            No analysis found
          </h1>

          <p className="mt-2.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
            Please submit or record a voice sample before viewing results.
          </p>

          <Link
            to="/detect"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Open Voice Studio
          </Link>
        </div>
      </main>
    );
  }

  const probability = Number(result.probability_parkinsons) || 0;
  const healthyProbability =
    result.probability_healthy !== undefined
      ? Number(result.probability_healthy)
      : Math.max(0, 1 - probability);

  const percentage = (probability * 100).toFixed(1);
  const healthyPercentage = (healthyProbability * 100).toFixed(1);
  const label = result.prediction_label || "Unknown";
  const isParkinsons = label.toLowerCase().includes("parkinson");
  const isBorderline = probability >= 0.40 && probability <= 0.60;
  const processingTime = result.processing_time_ms;
  const featureCountUsed = result.feature_count_used ?? 100;
  const thresholdApplied = result.decision_threshold_applied ?? 0.50;

  return (
    <main className="nv-page-enter relative min-h-screen overflow-hidden px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="nv-ambient-drift absolute left-1/2 top-16 h-[360px] w-[460px] -translate-x-1/2 rounded-full bg-cyan-500/8 blur-[130px] dark:bg-cyan-400/[0.06]" />
      </div>

      <div className="relative mx-auto max-w-6xl">
        {/* Top bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/detect"
            className="group inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            Back to Voice Studio
          </Link>

          <span className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 shadow-2xs dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500 dark:bg-cyan-400" />
            Analysis Complete
          </span>
        </div>

        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10 sm:h-14 sm:w-14">
            <Activity className="h-6 w-6 text-cyan-700 dark:text-cyan-400" />
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Voice Pattern Results
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            Statistical acoustic classification generated from your submitted sustained
            vowel sample.
          </p>
        </div>

        {/* Borderline Notice Banner (0.40 to 0.60 inclusive) */}
        {isBorderline && (
          <Reveal delay={60}>
            <div className="mt-8 rounded-3xl border border-amber-500/35 bg-amber-50/90 p-5 dark:border-amber-400/30 dark:bg-amber-400/[0.06] sm:p-7">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-bold text-amber-900 dark:text-amber-200 sm:text-lg">
                      Borderline result — interpretation uncertain
                    </h3>
                    <span className="font-mono-tabular rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                      Score: {percentage}%
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-amber-900/80 dark:text-slate-300">
                    The model&apos;s estimated probability for the Parkinson&apos;s pattern class ({percentage}%) falls within the neutral borderline zone (40.0% – 60.0%) surrounding the 50.0% decision threshold. In this range, acoustic features overlap between natural voice variations and mild dysarthric acoustic patterns, making algorithmic classification uncertain.
                  </p>
                  <p className="mt-2 text-xs leading-5 text-amber-800/75 dark:text-slate-400">
                    Notice: Repeating a recording is available below, though it does not guarantee a more accurate result. Factors such as microphone distance, natural pitch fluctuation, room acoustics, or vocal fatigue can affect measurements.
                  </p>
                  <div className="mt-4">
                    <Link
                      to="/detect"
                      className="inline-flex items-center gap-2 rounded-xl border border-amber-600/25 bg-white/80 px-4 py-2 text-xs font-semibold text-amber-900 transition hover:bg-white dark:border-amber-400/25 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Optionally Re-record Sample
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        )}

        {/* Main Result Grid */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Left: Probability Gauge & Category Card */}
          <Reveal className="lg:col-span-6" delay={80}>
            <div className="nv-card flex h-full flex-col justify-between rounded-3xl p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono-tabular text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                    Predicted Acoustic Category
                  </p>
                  <h2 className="mt-1.5 break-words text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                    {label}
                  </h2>
                </div>

                {isParkinsons || isBorderline ? (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-400/15 dark:text-amber-400">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:bg-cyan-400/15 dark:text-cyan-400">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                )}
              </div>

              {/* Animated Semi-Circular Arc Gauge */}
              <div className="my-8">
                <ProbabilityGauge
                  probability={probability}
                  isBorderline={isBorderline}
                  isParkinsons={isParkinsons}
                />

                <p className="mt-5 text-center text-xs font-medium text-slate-700 dark:text-slate-300">
                  Model&apos;s Estimated Probability for Parkinson&apos;s Class
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Algorithmic score generated from acoustic research features — not a
                  clinically validated risk score or medical diagnosis.
                </p>
              </div>

              {/* Dual-Class Distribution Bar */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-600 dark:text-slate-300">
                    Healthy Pattern: <strong className="font-mono-tabular">{healthyPercentage}%</strong>
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    PD Pattern: <strong className="font-mono-tabular">{percentage}%</strong>
                  </span>
                </div>

                <div className="mt-2.5 flex h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    className="h-full bg-teal-600 transition-all duration-700 dark:bg-cyan-400"
                    style={{ width: `${Math.min(healthyProbability * 100, 100)}%` }}
                  />
                  <div
                    className="h-full bg-amber-500 transition-all duration-700 dark:bg-amber-400"
                    style={{ width: `${Math.min(probability * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right: Technical Telemetry & Audio Playback */}
          <Reveal className="lg:col-span-6" delay={140}>
            <div className="nv-card flex h-full flex-col justify-between rounded-3xl p-6 sm:p-8">
              <div>
                <p className="font-mono-tabular text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                  Telemetry &amp; Metadata
                </p>
                <h2 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                  Analysis Breakdown
                </h2>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      PD-Class Probability
                    </p>
                    <p className="font-mono-tabular mt-1.5 text-sm font-semibold text-cyan-700 dark:text-cyan-400">
                      {percentage}% ({probability.toFixed(4)})
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Clock3 className="h-3.5 w-3.5" />
                      Inference Latency
                    </div>
                    <p className="font-mono-tabular mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {processingTime ?? "—"} ms
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Cpu className="h-3.5 w-3.5" />
                      Features Evaluated
                    </div>
                    <p className="font-mono-tabular mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {featureCountUsed} extracted → 20 selected
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Decision Boundary
                    </p>
                    <p className="font-mono-tabular mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {thresholdApplied.toFixed(2)} calibrated
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <FileAudio className="h-3.5 w-3.5" />
                    Evaluated Audio File
                  </div>
                  <p className="mt-1.5 truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {result.filename || "Voice recording"}
                  </p>
                </div>
              </div>

              {/* Audio playback if file is in route state */}
              {playbackUrl && (
                <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/[0.06] dark:bg-[#050c18]">
                  <p className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Submitted Sample Playback
                  </p>
                  <audio controls src={playbackUrl} className="w-full" />
                </div>
              )}
            </div>
          </Reveal>
        </div>

        {/* Underlying Model Architecture */}
        <Reveal delay={180}>
          <div className="nv-card mt-6 rounded-3xl p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10 sm:flex">
                <Info className="h-5 w-5 text-cyan-700 dark:text-cyan-400" />
              </div>
              <div>
                <p className="font-mono-tabular text-[11px] font-semibold tracking-[0.18em] text-cyan-700 uppercase dark:text-cyan-400">
                  Underlying Model Architecture
                </p>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                  Exp C2 - Random Forest (ANOVA-F, d=4, k=20)
                </h2>
                <p className="mt-2.5 max-w-4xl text-sm leading-7 text-slate-600 dark:text-slate-400">
                  The classification is generated from 20 acoustic features selected via ANOVA-F from a 100-feature space (including static, delta, and delta-delta MFCCs, spectral descriptors, and F0 pitch dynamics). An ensemble of 200 regularized decision trees (depth 4) with balanced class weighting provides calibrated probability estimates. The decision boundary is fixed at 0.50 based on training cross-validation.
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Mandatory Research & Regulatory Disclaimer */}
        <Reveal delay={220}>
          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white/70 p-6 text-center dark:border-white/[0.08] dark:bg-white/[0.02]">
            <p className="font-mono-tabular text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Educational &amp; Research Prototype Disclaimer
            </p>
            <p className="mx-auto mt-2 max-w-4xl text-xs leading-6 text-slate-500 dark:text-slate-400">
              NeuroVoice is an educational and research prototype demonstration exploring acoustic speech patterns. It is NOT a medical device, diagnostic system, or clinical screening instrument. It does not provide medical diagnoses or personal health risk assessments. Clinical diagnosis of Parkinson&apos;s disease requires comprehensive, in-person neurological examination by licensed healthcare professionals.
            </p>
          </div>
        </Reveal>

        {/* Action Button */}
        <div className="mt-8 flex justify-center">
          <Link
            to="/detect"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300 sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Analyze Another Recording
          </Link>
        </div>
      </div>
    </main>
  );
}
