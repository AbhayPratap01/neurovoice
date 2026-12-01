import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/useTheme";

/**
 * Living harmonic waveform canvas for the hero studio card.
 * Gently animates a dual-envelope sustained vowel signal and responds subtly to pointer hover.
 */
export default function HeroWaveformPreview({ isPlaying = true }) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ active: false, x: 0.5 });
  const [hovered, setHovered] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId;
    let startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const drawFrame = (now) => {
      const t = reducedMotion || !isPlaying ? 1.2 : (now - startTime) * 0.001;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const midY = height / 2;
      const isDark = theme === "dark";

      ctx.clearRect(0, 0, width, height);

      // Subtle calibration grid lines
      ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.08)" : "rgba(15, 23, 42, 0.055)";
      ctx.lineWidth = 1;

      for (const ratio of [0.25, 0.5, 0.75]) {
        const y = Math.round(height * ratio) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Vertical bar harmonics (ElevenLabs / clinical telemetry style)
      const barCount = Math.max(44, Math.min(72, Math.floor(width / 8)));
      const gap = width / barCount;
      const barWidth = Math.max(2, Math.min(3.5, gap * 0.44));

      for (let i = 0; i < barCount; i++) {
        const normX = i / (barCount - 1);
        const edgeFade = Math.sin(normX * Math.PI);
        const harmonicA = Math.sin(normX * 11 - t * 2.1) * 0.5 + 0.5;
        const harmonicB = Math.cos(normX * 23 + t * 1.45) * 0.5 + 0.5;
        const harmonicC = Math.sin(normX * 5 + t * 0.9) * 0.5 + 0.5;

        let pointerBoost = 0;
        if (pointerRef.current.active) {
          const dist = Math.abs(normX - pointerRef.current.x);
          pointerBoost = Math.exp(-(dist * dist) / 0.015) * 0.28;
        }

        const amp = (0.14 + harmonicA * 0.38 + harmonicB * 0.22 + harmonicC * 0.12 + pointerBoost) * edgeFade;
        const barHeight = Math.max(4, amp * (height * 0.78));
        const x = i * gap + (gap - barWidth) / 2;
        const y = midY - barHeight / 2;

        const alpha = 0.35 + edgeFade * 0.55;
        ctx.fillStyle = isDark
          ? `rgba(34, 211, 238, ${alpha.toFixed(2)})`
          : `rgba(8, 145, 178, ${alpha.toFixed(2)})`;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
        ctx.fill();
      }

      // Smooth secondary harmonic sine trace overlay
      ctx.beginPath();
      const samples = 120;
      for (let s = 0; s <= samples; s++) {
        const normX = s / samples;
        const x = normX * width;
        const envelope = Math.sin(normX * Math.PI);
        const wave =
          Math.sin(normX * 18 - t * 2.6) * 0.55 +
          Math.sin(normX * 31 + t * 1.8) * 0.25;
        const y = midY + wave * envelope * (height * 0.22);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isDark ? "rgba(45, 212, 191, 0.5)" : "rgba(13, 148, 136, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (!reducedMotion && isPlaying) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [theme, isPlaying]);

  return (
    <div
      className="relative h-48 w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100/80 transition-colors duration-300 dark:border-white/[0.07] dark:bg-[#050d18] sm:h-56"
      onMouseEnter={() => {
        pointerRef.current.active = true;
        setHovered(true);
      }}
      onMouseLeave={() => {
        pointerRef.current.active = false;
        setHovered(false);
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-1 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <span className="h-1.5 w-1.5 rounded-full bg-teal-500 dark:bg-cyan-400" />
        <span className="font-mono-tabular text-[10px] font-medium tracking-wider text-slate-600 uppercase dark:text-slate-300">
          /a/ Sustained Vowel
        </span>
      </div>

      <div
        className={`pointer-events-none absolute bottom-3 right-3.5 rounded-full border border-slate-200/80 bg-white/85 px-2.5 py-1 font-mono-tabular text-[10px] text-slate-500 backdrop-blur-md transition-opacity duration-300 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-400 ${
          hovered ? "opacity-100" : "opacity-75"
        }`}
      >
        8,000 Hz · Mono PCM
      </div>
    </div>
  );
}
