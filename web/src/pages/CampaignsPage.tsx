import { useCallback } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CampaignList } from "@/components/campaigns/CampaignList";
import { CreateCampaignDialog } from "@/components/campaigns/CreateCampaignDialog";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { fetchCampaigns, fetchVehicles } from "@/api/client";
import { usePolling } from "@/hooks/use-polling";

export function CampaignsPage() {
  const load = useCallback(async () => {
    const [campaigns, vehicles] = await Promise.all([fetchCampaigns(), fetchVehicles()]);
    return { campaigns, vehicles };
  }, []);

  const { data, error, lastUpdated, loading, refresh } = usePolling(load, 2000);

  return (
    <AppShell
      title="Campaigns"
      subtitle="Publish inventory to Facebook Marketplace and capture leads"
      lastUpdated={lastUpdated}
      action={<CreateCampaignDialog vehicles={data?.vehicles ?? []} onCreated={refresh} />}
    >
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
      {loading && !data ? (
        <LoadingSkeleton />
      ) : (
        <CampaignList campaigns={data?.campaigns ?? []} onRefresh={refresh} />
      )}
    </AppShell>
  );
}
