import { useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AddVehicleDialog } from "@/components/inventory/AddVehicleDialog";
import { InventoryStatsBar, useInventoryPagination } from "@/components/inventory/InventoryStatsBar";
import { VehicleGrid } from "@/components/inventory/VehicleGrid";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { useDemoPresentation } from "@/demo/DemoPresentationProvider";
import { fetchCampaigns, fetchDashboard, fetchVehicles } from "@/api/client";
import { usePolling } from "@/hooks/use-polling";

export function InventoryPage() {
  const demo = useDemoPresentation();

  const load = useCallback(async () => {
    const [vehicles, campaigns, dashboard] = await Promise.all([
      fetchVehicles(),
      fetchCampaigns(),
      fetchDashboard(),
    ]);
    return { vehicles, campaigns, metrics: dashboard.metrics };
  }, []);

  const pollMs = demo.active && !demo.complete ? 60_000 : 2500;
  const { data, error, lastUpdated, loading, refresh } = usePolling(load, pollMs);

  const visibleVehicles = demo.slice(data?.vehicles ?? [], 52_000, 66_000);
  const stagedMetrics = demo.stageMetrics(data?.metrics ?? {});
  const { slice, page, totalPages, setPage } = useInventoryPagination(visibleVehicles, 12);

  const subtitle = useMemo(() => {
    if (demo.active && !demo.past(52_000)) return "Agents preparing Marketplace listings…";
    const count = visibleVehicles.length;
    return `${count} vehicle${count === 1 ? "" : "s"} · campaigns going live on Facebook`;
  }, [demo, visibleVehicles.length]);

  return (
    <AppShell
      title="Inventory"
      subtitle={subtitle}
      lastUpdated={lastUpdated}
      action={demo.active ? undefined : <AddVehicleDialog onCreated={refresh} />}
    >
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
      {loading && !data ? (
        <LoadingSkeleton />
      ) : (
        <div className="space-y-6">
          {demo.past(52_000) && (
            <InventoryStatsBar
              vehicles={visibleVehicles}
              campaigns={data?.campaigns ?? []}
              totalLeads={stagedMetrics.total_leads}
              activeCampaignCount={stagedMetrics.active_campaigns}
            />
          )}
          {visibleVehicles.length === 0 ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-dashed bg-white p-8 text-center">
              <p className="text-muted-foreground">Listings will appear as agents publish inventory…</p>
            </div>
          ) : (
            <>
              <VehicleGrid
                vehicles={slice}
                campaigns={data?.campaigns ?? []}
                onLeadsStarted={refresh}
                showGetLeads={false}
                showLiveCampaigns={demo.past(56_000)}
              />
              {visibleVehicles.length > 12 && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Showing {page * 12 + 1}–{Math.min((page + 1) * 12, visibleVehicles.length)} of{" "}
                    {visibleVehicles.length}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage(page + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
