import { Activity, ArrowUpRight, GitFork } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white/60 py-12 backdrop-blur-sm dark:border-white/[0.07] dark:bg-[#050a14]/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          {/* Brand */}
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-600/20 bg-cyan-500/10 dark:border-cyan-400/20 dark:bg-cyan-400/10">
              <Activity className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                NeuroVoice
              </div>
              <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500 dark:text-slate-400">
                Academic voice-biomarker research prototype exploring acoustic speech
                characteristics with machine learning.
              </p>
            </div>
          </div>

          {/* Links */}
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Link
              to="/"
              className="transition hover:text-slate-900 dark:hover:text-white"
            >
              Overview
            </Link>
            <Link
              to="/detect"
              className="inline-flex items-center gap-1 text-cyan-700 transition hover:text-cyan-600 dark:text-cyan-400 dark:hover:text-cyan-300"
            >
              Voice Studio
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href="https://github.com/AbhayPratap01"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-slate-900 dark:hover:text-white"
            >
              <GitFork className="h-3.5 w-3.5" />
              GitHub
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-3 border-t border-slate-200/70 pt-6 text-[11px] text-slate-400 dark:border-white/[0.06] dark:text-slate-500 sm:flex-row sm:items-center">
          <p>
            Experimental research prototype — not a clinical diagnostic tool or medical device.
          </p>
          <p className="font-mono-tabular">
            Exp C2 · Random Forest (ANOVA-F) · 8 kHz Pipeline
          </p>
        </div>
      </div>
    </footer>
  );
}
