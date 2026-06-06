import { useEffect, useRef, useState } from "react";

export function useAnimatedCounter(value: number, durationMs = 800) {
  const [display, setDisplay] = useState(value);
  const prev = useRef(value);

  useEffect(() => {
    const from = prev.current;
    const to = value;
    if (from === to) return;

    const start = performance.now();
    let frame: number;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        prev.current = to;
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  useEffect(() => {
    if (display === value) prev.current = value;
  }, [display, value]);

  return display;
}

export function useStageHighlight(stageCounts: Record<string, number>) {
  const prevRef = useRef<Record<string, number>>({});
  const [highlightStage, setHighlightStage] = useState<string | null>(null);

  useEffect(() => {
    let changed: string | null = null;
    for (const [stage, count] of Object.entries(stageCounts)) {
      const prev = prevRef.current[stage] ?? 0;
      if (count > prev) changed = stage;
    }
    prevRef.current = { ...stageCounts };
    if (changed) {
      setHighlightStage(changed);
      const t = setTimeout(() => setHighlightStage(null), 2000);
      return () => clearTimeout(t);
    }
  }, [stageCounts]);

  return highlightStage;
}
