import {
  Activity,
  ArrowRight,
  AudioWaveform,
  Brain,
  CheckCircle2,
  Cpu,
  Gauge,
  Mic,
  Pause,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import HeroWaveformPreview from "../components/HeroWaveformPreview";
import Reveal from "../components/Reveal";

const PIPELINE_STEPS = [
  {
    number: "01",
    title: "Capture",
    text: "Record or upload a 1.5–5s sustained /a/ vowel sample.",
    icon: Mic,
  },
  {
    number: "02",
    title: "Normalize",
    text: "Resample to 8 kHz mono, trim silence, and normalize amplitude.",
    icon: SlidersHorizontal,
  },
  {
    number: "03",
    title: "Extract",
    text: "Compute 100 temporal, spectral, MFCC, and F0 pitch descriptors.",
    icon: AudioWaveform,
  },
  {
    number: "04",
    title: "Classify",
    text: "Select top 20 ANOVA-F features and evaluate via Random Forest.",
    icon: Cpu,
  },
  {
    number: "05",
    title: "Calibrate",
    text: "Output class probability against the frozen 0.50 threshold.",
    icon: Gauge,
  },
];

const ACOUSTIC_BIOMARKERS = [
  "F0 / Pitch Dynamics",
  "Static MFCCs",
  "Delta & Delta-Delta MFCC",
  "Spectral Centroid",
  "Spectral Bandwidth",
  "Spectral Rolloff",
  "Zero-Crossing Rate",
  "ANOVA-F Selection",
];

const MODEL_SPECS = [
  { label: "Extracted Space", value: "100 features" },
  { label: "Selected Subset", value: "20 ANOVA-F" },
  { label: "Classifier", value: "Random Forest (d=4)" },
  { label: "Target Audio", value: "8,000 Hz Mono" },
];

export default function Home() {
  const [previewPlaying, setPreviewPlaying] = useState(true);

  return (
    <main id="home" className="nv-page-enter">
      {/* =====================================================
          HERO
      ====================================================== */}
      <section className="relative overflow-hidden pt-20 sm:pt-24">
        {/* Calm ambient background mist */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="nv-ambient-drift absolute left-1/2 top-12 h-[420px] w-[520px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px] dark:bg-cyan-400/10" />
          <div className="nv-ambient-drift absolute -right-24 top-1/3 h-[340px] w-[340px] rounded-full bg-teal-500/8 blur-[110px] dark:bg-blue-500/10" />
        </div>

        {/* Subtle architectural hairline grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.45] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse 80% 70% at 50% 35%, black 40%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 80% 70% at 50% 35%, black 40%, transparent 100%)",
          }}
        />

        <div className="relative mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl items-center gap-12 px-4 py-12 sm:gap-16 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8">
          {/* LEFT COLUMN */}
          <div className="min-w-0 lg:col-span-6">
            {/* Status badge */}
            <div
              className="nv-fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-600/20 bg-cyan-500/[0.07] px-3.5 py-1.5 dark:border-cyan-400/20 dark:bg-cyan-400/[0.08]"
              style={{ animationDelay: "40ms" }}
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-400" />
              <span className="font-mono-tabular text-[11px] font-semibold tracking-wider text-cyan-800 uppercase dark:text-cyan-300">
                Acoustic Biomarker Prototype
              </span>
            </div>

            {/* Editorial Headline */}
            <h1
              className="nv-fade-up max-w-2xl text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-slate-900 dark:text-white sm:text-5xl lg:text-[3.75rem]"
              style={{ animationDelay: "110ms" }}
            >
              Detecting Parkinson&apos;s
              <span className="mt-1.5 block bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent dark:from-cyan-300 dark:to-teal-400">
                through voice patterns.
              </span>
            </h1>

            {/* Subtitle */}
            <p
              className="nv-fade-up mt-6 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-400 sm:text-lg sm:leading-8"
              style={{ animationDelay: "180ms" }}
            >
              NeuroVoice extracts subtle temporal, spectral, and pitch dynamics from
              sustained vowel recordings to estimate Parkinson&apos;s-related acoustic
              patterns in seconds.
            </p>

            {/* Primary & Secondary CTAs */}
            <div
              className="nv-fade-up mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:items-center sm:gap-4"
              style={{ animationDelay: "250ms" }}
            >
              <Link
                to="/detect"
                className="group inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(15,23,42,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-cyan-400 dark:text-slate-950 dark:shadow-[0_8px_24px_-6px_rgba(34,211,238,0.3)] dark:hover:bg-cyan-300 sm:w-auto"
              >
                Start Voice Analysis
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>

              <a
                href="#research"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white/80 px-6 py-3.5 text-sm font-medium text-slate-700 shadow-xs transition-all duration-200 hover:border-slate-300 hover:bg-white hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-white/[0.08] sm:w-auto"
              >
                Explore Methodology
              </a>
            </div>

            {/* Trust strip */}
            <div
              className="nv-fade-up mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-200/80 pt-6 dark:border-white/[0.08]"
              style={{ animationDelay: "320ms" }}
            >
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                <ShieldCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                Non-invasive screening research
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                <Brain className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                100-feature acoustic space
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                <AudioWaveform className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                1.5–5s vowel sample
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN — Living Studio Signal Card */}
          <div
            className="nv-fade-up relative min-w-0 lg:col-span-6"
            style={{ animationDelay: "220ms" }}
          >
            <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-cyan-500/10 via-teal-500/5 to-transparent blur-2xl dark:from-cyan-400/10" />

            <div className="nv-card relative rounded-3xl p-4 sm:p-6">
              {/* Card Header */}
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10">
                    <Mic className="h-4 w-4 text-cyan-700 dark:text-cyan-400" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Acoustic Signal Telemetry
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Interactive sustained vowel preview
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewPlaying((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                  aria-label={previewPlaying ? "Pause signal preview" : "Play signal preview"}
                >
                  {previewPlaying ? (
                    <>
                      <Pause className="h-3 w-3" />
                      <span>Live</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      <span>Paused</span>
                    </>
                  )}
                </button>
              </div>

              {/* Interactive Canvas Waveform */}
              <HeroWaveformPreview isPlaying={previewPlaying} />

              {/* Telemetry Metrics */}
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Sample Rate
                  </p>
                  <p className="font-mono-tabular mt-1 text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    8.0 kHz
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Capture Window
                  </p>
                  <p className="font-mono-tabular mt-1 text-xs font-semibold text-cyan-700 dark:text-cyan-400 sm:text-sm">
                    1.5 – 5.0 s
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Pipeline
                  </p>
                  <p className="font-mono-tabular mt-1 text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    Exp C2 RF
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          HOW IT WORKS / METHODOLOGY
      ====================================================== */}
      <section
        id="how-it-works"
        className="border-t border-slate-200/80 py-20 dark:border-white/[0.06] sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-2xl">
              <p className="font-mono-tabular text-xs font-semibold tracking-[0.2em] text-cyan-700 uppercase dark:text-cyan-400">
                Signal Pipeline
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                From raw voice signal to calibrated probability
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-400">
                Every recording flows through a deterministic audio preprocessing,
                feature extraction, and ensemble scoring pipeline.
              </p>
            </div>
          </Reveal>

          {/* Connected 5-stage pipeline */}
          <div className="relative mt-14">
            {/* Subtle animated connector line on desktop */}
            <div className="pointer-events-none absolute left-10 right-10 top-11 hidden h-px overflow-hidden bg-slate-200 dark:bg-white/10 md:block">
              <div className="nv-flow-dash h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-500/70 to-transparent dark:via-cyan-400/70" />
            </div>

            <div className="grid gap-4 md:grid-cols-5">
              {PIPELINE_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <Reveal key={step.number} delay={idx * 70}>
                    <div className="nv-card group relative flex h-full flex-col rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/35 dark:hover:border-cyan-400/30">
                      <div className="flex items-center justify-between">
                        <div className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-cyan-700 transition-colors duration-300 group-hover:border-cyan-500/30 group-hover:bg-cyan-500/10 dark:border-white/10 dark:bg-[#071020] dark:text-cyan-400">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono-tabular text-xs font-semibold text-slate-400 transition-colors group-hover:text-cyan-700 dark:text-slate-500 dark:group-hover:text-cyan-400">
                          {step.number}
                        </span>
                      </div>

                      <h3 className="mt-6 text-base font-semibold text-slate-900 dark:text-white">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                        {step.text}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          RESEARCH FOUNDATION (Bento Architecture)
      ====================================================== */}
      <section
        id="research"
        className="border-t border-slate-200/80 py-20 dark:border-white/[0.06] sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="nv-card overflow-hidden rounded-3xl p-6 sm:p-10 lg:p-12">
              <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
                {/* Left narrative */}
                <div className="lg:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full border border-cyan-600/20 bg-cyan-500/10 px-3 py-1 dark:border-cyan-400/20 dark:bg-cyan-400/10">
                    <Activity className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-400" />
                    <span className="font-mono-tabular text-[11px] font-semibold tracking-wider text-cyan-800 uppercase dark:text-cyan-300">
                      Research Foundation
                    </span>
                  </div>

                  <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                    Vocal biomarkers capture subtle motor &amp; phonatory shifts.
                  </h2>

                  <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-400 sm:text-base">
                    Sustained vowel phonation (&ldquo;/a/&rdquo;) offers a controlled acoustic
                    window into vocal fold stability, harmonic clarity, and articulatory
                    dynamics. NeuroVoice evaluates 100 time-frequency descriptors and
                    selects the 20 most discriminative features via ANOVA-F scoring.
                  </p>

                  <div className="mt-7 flex flex-wrap gap-2">
                    {ACOUSTIC_BIOMARKERS.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-slate-200/90 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500/35 hover:text-cyan-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-cyan-400/30 dark:hover:text-cyan-300"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right spec bento */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-white/[0.08] dark:bg-[#050c18] sm:p-6">
                    <p className="font-mono-tabular text-[11px] font-semibold tracking-widest text-slate-400 uppercase dark:text-slate-500">
                      Deployed Model Architecture
                    </p>
                    <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                      Exp C2 · Random Forest Ensemble
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      {MODEL_SPECS.map((spec) => (
                        <div
                          key={spec.label}
                          className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-white/[0.06] dark:bg-white/[0.025]"
                        >
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {spec.label}
                          </p>
                          <p className="font-mono-tabular mt-1 text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                            {spec.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <Link
                      to="/detect"
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-cyan-600/30 hover:text-cyan-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-cyan-400/30 dark:hover:text-cyan-300"
                    >
                      Open Voice Studio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================================
          ABOUT / DISCLAIMER
      ====================================================== */}
      <section
        id="about"
        className="border-t border-slate-200/80 py-16 dark:border-white/[0.06] sm:py-20"
      >
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <Reveal>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10">
              <CheckCircle2 className="h-5 w-5 text-cyan-700 dark:text-cyan-400" />
            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Academic Research Prototype
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-500 dark:text-slate-400">
              NeuroVoice is developed as an educational and machine-learning research
              demonstration. Its probability outputs are experimental and are not
              intended to provide medical diagnosis or replace evaluation by a
              qualified healthcare professional.
            </p>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
