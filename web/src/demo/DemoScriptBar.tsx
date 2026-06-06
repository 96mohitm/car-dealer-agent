import { RotateCcw } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { DEMO_DURATION_MS, DEMO_SECTIONS, formatDemoTime } from "@/demo/timeline";
import { useDemoPresentation } from "@/demo/DemoPresentationProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function DemoScriptBar() {
  const { active, elapsedMs, progress, section, restart, complete } = useDemoPresentation();
  const location = useLocation();

  if (!active) return null;

  const nextSection = DEMO_SECTIONS.find((s) => s.startMs > section.startMs);
  const onSuggestedRoute = location.pathname === section.route;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-slate-950/95 text-white shadow-2xl backdrop-blur">
      <div className="mx-auto max-w-[1600px] px-6 py-3">
        <div className="mb-2 flex items-center justify-between gap-4 text-xs text-slate-400">
          <span>
            Demo presentation · {formatDemoTime(elapsedMs)} / {formatDemoTime(DEMO_DURATION_MS)}
            {complete && " · complete"}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 border-white/20 bg-white/5 text-white hover:bg-white/10"
            onClick={restart}
          >
            <RotateCcw className="mr-1 h-3 w-3" />
            Restart
          </Button>
        </div>

        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-accent to-violet-400 transition-[width] duration-300 ease-out"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap gap-2">
              {DEMO_SECTIONS.map((s) => (
                <span
                  key={s.id}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    s.id === section.id ? "bg-white text-slate-900" : "bg-white/10 text-slate-400",
                  )}
                >
                  {s.label}
                </span>
              ))}
            </div>
            <p className="text-sm text-slate-200">{section.cue}</p>
          </div>

          {!onSuggestedRoute && !complete && (
            <Link
              to={section.route}
              className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white shadow-lg animate-pulse"
            >
              Go to {section.label} →
            </Link>
          )}

          {onSuggestedRoute && nextSection && !complete && (
            <p className="shrink-0 text-xs text-emerald-300">
              Next at {formatDemoTime(nextSection.startMs)}: {nextSection.label}
              {nextSection.route !== section.route && ` → ${nextSection.route}`}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
