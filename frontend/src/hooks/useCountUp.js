import { useEffect, useState } from "react";

/**
 * Smooth easeOutExpo number count-up for clinical metrics.
 */
export function useCountUp(target, duration = 900) {
  const numericTarget = Number(target) || 0;
  const [value, setValue] = useState(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return numericTarget;
    }
    return 0;
  });

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId;
    const start = performance.now();

    const step = (now) => {
      if (reduced) {
        setValue(numericTarget);
        return;
      }
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setValue(numericTarget * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, duration]);

  return value;
}
