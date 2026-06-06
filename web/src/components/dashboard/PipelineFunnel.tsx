import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StageBadge } from "@/components/shared/StageBadge";
import { useAnimatedCounter } from "@/hooks/use-animated-counter";
import { STAGE_ORDER, cn } from "@/lib/utils";

const STAGE_LABELS: Record<string, string> = {
  new: "New leads",
  contacted: "Contacted",
  qualified: "Qualified",
  appointment_scheduled: "Appointments",
  completed: "Closed won",
  lost: "Lost",
};

const STAGE_COLORS: Record<string, string> = {
  new: "from-sky-400 to-blue-500",
  contacted: "from-violet-400 to-purple-500",
  qualified: "from-emerald-400 to-teal-500",
  appointment_scheduled: "from-amber-400 to-orange-500",
  completed: "from-green-500 to-emerald-600",
  lost: "from-slate-400 to-slate-500",
};

type PipelineFunnelProps = {
  stageCounts: Record<string, number>;
  highlightStage?: string | null;
};

function FunnelStage({
  stage,
  count,
  maxCount,
  highlight,
}: {
  stage: string;
  count: number;
  maxCount: number;
  highlight: boolean;
}) {
  const animated = useAnimatedCounter(count);
  const widthPct = maxCount > 0 ? Math.max(12, (count / maxCount) * 100) : 12;

  return (
    <div className="flex flex-1 flex-col items-center gap-2">
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-xl border bg-white p-4 shadow-sm transition-all duration-500",
          highlight && "animate-pulseStage border-accent ring-2 ring-accent/30",
        )}
      >
        <StageBadge stage={stage} pulse={highlight} />
        <p className="mt-3 text-3xl font-bold tabular-nums">{animated.toLocaleString()}</p>
        <p className="text-xs text-muted-foreground">{STAGE_LABELS[stage] ?? stage}</p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out",
              STAGE_COLORS[stage] ?? "from-accent to-blue-500",
            )}
            style={{ width: `${widthPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function PipelineFunnel({ stageCounts, highlightStage }: PipelineFunnelProps) {
  const maxCount = Math.max(...STAGE_ORDER.map((s) => stageCounts[s] ?? 0), 1);
  const total = STAGE_ORDER.reduce((sum, s) => sum + (stageCounts[s] ?? 0), 0);

  return (
    <Card className="overflow-hidden border-0 shadow-md">
      <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-white pb-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Revenue funnel</CardTitle>
            <p className="text-sm text-muted-foreground">
              {total.toLocaleString()} leads flowing from Marketplace to showroom
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Live pipeline
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
          {STAGE_ORDER.map((stage, index) => (
            <div key={stage} className="flex flex-1 items-center gap-2">
              <FunnelStage
                stage={stage}
                count={stageCounts[stage] ?? 0}
                maxCount={maxCount}
                highlight={highlightStage === stage}
              />
              {index < STAGE_ORDER.length - 1 && (
                <div className="hidden flex-col items-center gap-1 lg:flex">
                  <span className="text-lg text-muted-foreground animate-flowArrow">→</span>
                  <span className="h-1 w-8 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full w-full animate-flowLine bg-gradient-to-r from-transparent via-accent to-transparent" />
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
