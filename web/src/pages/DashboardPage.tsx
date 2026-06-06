import { useCallback, useMemo, useState } from "react";
import { fetchAppointments, fetchDashboard, fetchLeads, fetchVehicles } from "@/api/client";
import { AppShell } from "@/components/layout/AppShell";
import { ActivityTimeline } from "@/components/dashboard/ActivityTimeline";
import { AppointmentHero, buildHeroData } from "@/components/dashboard/AppointmentHero";
import { AppointmentsPanel } from "@/components/dashboard/AppointmentsPanel";
import { LeadsTable } from "@/components/dashboard/LeadsTable";
import { LiveOperationsBar } from "@/components/dashboard/LiveOperationsBar";
import { PipelineFunnel } from "@/components/dashboard/PipelineFunnel";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { useDemoPresentation } from "@/demo/DemoPresentationProvider";
import { useAnimatedCounter } from "@/hooks/use-animated-counter";
import { usePolling } from "@/hooks/use-polling";
import { STAGE_ORDER } from "@/lib/utils";

export function DashboardPage() {
  const [stageFilter, setStageFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState<"all" | "current">("all");
  const [leadPage, setLeadPage] = useState(0);
  const pageSize = 25;
  const demo = useDemoPresentation();

  const loadDashboard = useCallback(async () => {
    const [dashboard, leadsPage, heroLeads, vehicles, appointments] = await Promise.all([
      fetchDashboard(),
      fetchLeads({
        stage: stageFilter === "all" ? undefined : stageFilter,
        limit: pageSize,
        offset: leadPage * pageSize,
      }),
      fetchLeads({ stage: "appointment_scheduled", limit: 10 }),
      fetchVehicles(),
      fetchAppointments(),
    ]);
    return { dashboard, leadsPage, heroLeads: heroLeads.items, vehicles, appointments };
  }, [stageFilter, leadPage]);

  const pollMs = demo.active && !demo.complete ? 60_000 : 2500;
  const { data, error, lastUpdated, loading } = usePolling(loadDashboard, pollMs);

  const rawMetrics = data?.dashboard.metrics ?? {};
  const metrics = demo.stageMetrics(rawMetrics);
  const stageCounts = demo.stageCounts(data?.dashboard.stage_counts ?? {});

  const funnelHighlight = useMemo(() => {
    if (!demo.active || demo.complete) return null;
    for (let i = STAGE_ORDER.length - 1; i >= 0; i--) {
      const stage = STAGE_ORDER[i];
      if ((stageCounts[stage] ?? 0) > 0) return stage;
    }
    return null;
  }, [demo.active, demo.complete, stageCounts]);

  const visibleActivities = demo.slice(data?.dashboard.recent_activities ?? [], 50_000, 68_000);
  const visibleLeads = demo.slice(data?.leadsPage.items ?? [], 55_000, 72_000);
  const visibleLeadTotal = demo.past(55_000) ? (data?.leadsPage.total ?? 0) : 0;

  const hero = useMemo(() => {
    if (!data || !demo.past(95_000)) return null;
    return buildHeroData(data.heroLeads, data.appointments, data.vehicles);
  }, [data, demo]);

  const activeLeads = useAnimatedCounter(metrics.total_leads ?? 0);
  const booked = useAnimatedCounter(
    (stageCounts.appointment_scheduled ?? 0) + (stageCounts.completed ?? 0),
  );

  const kpis = useMemo(() => {
    if (!data) return [];
    const apptsToday = demo.past(88_000)
      ? data.dashboard.todays_appointments.length
      : (metrics.appointments_today ?? 0);
    return [
      { label: "Active leads", value: activeLeads.toLocaleString() },
      { label: "Appointments today", value: apptsToday },
      { label: "Booked", value: booked.toLocaleString() },
      { label: "Conversion", value: `${metrics.conversion_rate ?? 0}%` },
    ];
  }, [data, activeLeads, booked, metrics, demo]);

  if (loading && !data) {
    return (
      <AppShell title="Dashboard" subtitle="Revenue pipeline overview">
        <LoadingSkeleton />
      </AppShell>
    );
  }

  return (
    <AppShell title="Dashboard" subtitle="Revenue pipeline overview" lastUpdated={lastUpdated}>
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      <div className="space-y-6">
        <LiveOperationsBar metrics={metrics} initializing={demo.active && demo.elapsedMs < 2_000} />

        {demo.past(18_000) && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 animate-slideIn">
            {kpis.map((kpi) => (
              <Card key={kpi.label} className="border-0 shadow-md">
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground">{kpi.label}</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums">{kpi.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {hero && <AppointmentHero hero={hero} />}

        {demo.past(38_000) && (
          <PipelineFunnel stageCounts={stageCounts} highlightStage={funnelHighlight} />
        )}

        {demo.past(50_000) && (
          <div className="grid gap-6 lg:grid-cols-2 animate-slideIn">
            {demo.past(88_000) && (
              <AppointmentsPanel
                appointments={data?.dashboard.todays_appointments ?? []}
                leads={data?.leadsPage.items ?? []}
              />
            )}
            <ActivityTimeline
              activities={visibleActivities}
              filter={activityFilter}
              onFilterChange={setActivityFilter}
            />
          </div>
        )}

        {demo.past(55_000) && (
          <LeadsTable
            leads={visibleLeads}
            totalLeads={visibleLeadTotal}
            vehicles={data?.vehicles ?? []}
            stageFilter={stageFilter}
            onStageFilterChange={(stage) => {
              setStageFilter(stage);
              setLeadPage(0);
            }}
            page={leadPage}
            pageSize={pageSize}
            onPageChange={setLeadPage}
          />
        )}
      </div>
    </AppShell>
  );
}
