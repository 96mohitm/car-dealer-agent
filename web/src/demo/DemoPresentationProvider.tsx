import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEMO_DURATION_MS,
  getCurrentSection,
  getStagedMetrics,
  getStagedStageCounts,
  getVisibleSlice,
  isPast,
  isPresentationEnabled,
  type DemoSection,
  type StagedMetrics,
} from "@/demo/timeline";

type DemoPresentationContextValue = {
  active: boolean;
  complete: boolean;
  elapsedMs: number;
  progress: number;
  section: DemoSection;
  restart: () => void;
  stageMetrics: (actual: StagedMetrics) => StagedMetrics;
  stageCounts: (actual: Record<string, number>) => Record<string, number>;
  slice: <T>(items: T[], startMs: number, endMs: number) => T[];
  past: (atMs: number) => boolean;
};

const DemoPresentationContext = createContext<DemoPresentationContextValue | null>(null);

export function DemoPresentationProvider({ children }: { children: ReactNode }) {
  const active = isPresentationEnabled();
  const [elapsedMs, setElapsedMs] = useState(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (!active) return;
    setElapsedMs(0);
    const started = performance.now();
    let frame: number;

    const tick = (now: number) => {
      const next = Math.min(DEMO_DURATION_MS, now - started);
      setElapsedMs(next);
      if (next < DEMO_DURATION_MS) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, runId]);

  const restart = useCallback(() => setRunId((id) => id + 1), []);

  const value = useMemo<DemoPresentationContextValue>(() => {
    const complete = elapsedMs >= DEMO_DURATION_MS;
    return {
      active,
      complete,
      elapsedMs,
      progress: elapsedMs / DEMO_DURATION_MS,
      section: getCurrentSection(elapsedMs),
      restart,
      stageMetrics: (actual) => (active && !complete ? getStagedMetrics(actual, elapsedMs) : actual),
      stageCounts: (actual) =>
        active && !complete ? getStagedStageCounts(actual, elapsedMs) : actual,
      slice: (items, startMs, endMs) =>
        active && !complete ? getVisibleSlice(items, elapsedMs, startMs, endMs) : items,
      past: (atMs) => !active || complete || isPast(elapsedMs, atMs),
    };
  }, [active, elapsedMs, restart]);

  return (
    <DemoPresentationContext.Provider value={value}>{children}</DemoPresentationContext.Provider>
  );
}

export function useDemoPresentation() {
  const ctx = useContext(DemoPresentationContext);
  if (!ctx) {
    return {
      active: false,
      complete: true,
      elapsedMs: DEMO_DURATION_MS,
      progress: 1,
      section: getCurrentSection(DEMO_DURATION_MS),
      restart: () => {},
      stageMetrics: (actual: StagedMetrics) => actual,
      stageCounts: (actual: Record<string, number>) => actual,
      slice: <T,>(items: T[]) => items,
      past: () => true,
    };
  }
  return ctx;
}
