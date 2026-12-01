import { useEffect, useRef } from "react";
import { useTheme } from "../context/useTheme";

export default function AudioWaveform({
  stream,
  active = false,
  height = 220,
}) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    const isDark = theme === "dark";
    let animationFrame;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const drawGrid = (width, canvasHeight) => {
      context.fillStyle = isDark ? "#050d18" : "#f1f5f9";
      context.fillRect(0, 0, width, canvasHeight);

      context.strokeStyle = isDark
        ? "rgba(148, 163, 184, 0.09)"
        : "rgba(15, 23, 42, 0.06)";
      context.lineWidth = 1;

      for (const ratio of [0.25, 0.5, 0.75]) {
        const y = Math.round(canvasHeight * ratio) + 0.5;
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(width, y);
        context.stroke();
      }
    };

    /* --------------------------------------------------
     * No active microphone stream
     * -------------------------------------------------- */
    if (!stream || !active) {
      const width = canvas.clientWidth;
      const canvasHeight = canvas.clientHeight;
      drawGrid(width, canvasHeight);

      // Subtle resting center signal trace
      context.strokeStyle = isDark
        ? "rgba(34, 211, 238, 0.25)"
        : "rgba(8, 145, 178, 0.28)";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(0, canvasHeight / 2);
      context.lineTo(width, canvasHeight / 2);
      context.stroke();

      return () => {
        window.removeEventListener("resize", resizeCanvas);
      };
    }

    /* --------------------------------------------------
     * Web Audio API live waveform
     * -------------------------------------------------- */
    const audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    const bufferLength = analyser.fftSize;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationFrame = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);

      const width = canvas.clientWidth;
      const canvasHeight = canvas.clientHeight;
      drawGrid(width, canvasHeight);

      const sliceWidth = width / bufferLength;
      const strokeGradient = context.createLinearGradient(0, 0, width, 0);
      if (isDark) {
        strokeGradient.addColorStop(0, "#22d3ee");
        strokeGradient.addColorStop(0.5, "#38bdf8");
        strokeGradient.addColorStop(1, "#2dd4bf");
      } else {
        strokeGradient.addColorStop(0, "#0891b2");
        strokeGradient.addColorStop(0.5, "#0284c7");
        strokeGradient.addColorStop(1, "#0d9488");
      }

      context.beginPath();
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const normalized = dataArray[i] / 128.0;
        const y = (normalized * canvasHeight) / 2;

        if (i === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
        x += sliceWidth;
      }

      context.strokeStyle = strokeGradient;
      context.lineWidth = 2.25;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke();
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrame);
      source.disconnect();
      analyser.disconnect();
      audioContext.close();
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [stream, active, theme]);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 transition-colors dark:border-white/[0.07] dark:bg-[#050d18]"
      style={{ height }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {active ? (
        <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center gap-2 rounded-full border border-cyan-600/25 bg-white/90 px-3 py-1 shadow-xs backdrop-blur-md dark:border-cyan-400/25 dark:bg-slate-900/85">
          <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-600 dark:bg-cyan-400" />
          <span className="font-mono-tabular text-[11px] font-semibold tracking-wider text-cyan-800 dark:text-cyan-300">
            LIVE INPUT
          </span>
        </div>
      ) : (
        <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
          <span className="font-mono-tabular text-[10px] font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Oscilloscope Standby
          </span>
        </div>
      )}
    </div>
  );
}
