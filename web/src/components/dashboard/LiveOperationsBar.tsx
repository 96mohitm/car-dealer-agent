import { Loader2, Megaphone, PhoneCall, Users, Car } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useAnimatedCounter } from "@/hooks/use-animated-counter";

type LiveOpsMetrics = {
  total_leads?: number;
  total_vehicles?: number;
  active_campaigns?: number;
  calls_in_progress?: number;
  calls_ringing?: number;
  appointments_today?: number;
  conversion_rate?: number;
};

type LiveOperationsBarProps = {
  metrics: LiveOpsMetrics;
  initializing?: boolean;
};

function MetricCard({
  label,
  value,
  sub,
  icon,
  accent,
  highlight,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accent: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-white p-4 shadow-sm ${
        highlight ? "ring-2 ring-amber-300/60" : ""
      }`}
    >
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
          {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">{icon}</div>
      </div>
    </div>
  );
}

export function LiveOperationsBar({ metrics, initializing }: LiveOperationsBarProps) {
  const leads = useAnimatedCounter(metrics.total_leads ?? 0);
  const campaigns = useAnimatedCounter(metrics.active_campaigns ?? 0);
  const calling = useAnimatedCounter((metrics.calls_in_progress ?? 0) + (metrics.calls_ringing ?? 0));
  const vehicles = useAnimatedCounter(metrics.total_vehicles ?? 0);
  const appts = useAnimatedCounter(metrics.appointments_today ?? 0);

  return (
    <Card className="border-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white shadow-xl">
      <CardContent className="p-6">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              <p className="text-sm font-medium text-emerald-300">
                {initializing ? "Agents initializing…" : "Agents running live"}
              </p>
            </div>
            <h2 className="mt-1 text-xl font-semibold">Dealership command center</h2>
          </div>
          <p className="text-sm text-slate-300">
            {(metrics.conversion_rate ?? 0) > 0
              ? `${metrics.conversion_rate}% lead-to-appointment conversion`
              : "Pipeline warming up…"}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            label="Inventory listed"
            value={vehicles}
            accent="from-blue-400 to-cyan-400"
            icon={<Car className="h-5 w-5 text-muted-foreground" />}
          />
          <MetricCard
            label="Campaigns live"
            value={campaigns}
            accent="from-violet-400 to-fuchsia-400"
            icon={
              campaigns > 0 ? (
                <Loader2 className="h-5 w-5 animate-spin text-violet-500" />
              ) : (
                <Loader2 className="h-5 w-5 text-muted-foreground/40" />
              )
            }
          />
          <MetricCard
            label="Leads captured"
            value={leads.toLocaleString()}
            accent="from-emerald-400 to-teal-400"
            icon={<Users className="h-5 w-5 text-emerald-600" />}
          />
          <MetricCard
            label="Calls active"
            value={calling}
            sub={
              calling > 0
                ? `${metrics.calls_ringing ?? 0} ringing · ${metrics.calls_in_progress ?? 0} on line`
                : "Waiting for outreach…"
            }
            accent="from-amber-400 to-orange-400"
            highlight={calling > 0}
            icon={
              calling > 0 ? (
                <PhoneCall className="h-5 w-5 animate-pulse text-amber-500" />
              ) : (
                <PhoneCall className="h-5 w-5 text-muted-foreground/40" />
              )
            }
          />
          <MetricCard
            label="Appointments today"
            value={appts}
            accent="from-rose-400 to-pink-400"
            icon={<Megaphone className="h-5 w-5 text-rose-500" />}
          />
        </div>
      </CardContent>
    </Card>
  );
}
