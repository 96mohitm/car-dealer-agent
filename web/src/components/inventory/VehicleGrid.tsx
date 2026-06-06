import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Campaign, Vehicle } from "@/api/client";
import { GetLeadsButton } from "@/components/inventory/GetLeadsButton";
import { StageBadge } from "@/components/shared/StageBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatPrice, vehicleLabel } from "@/lib/utils";

type VehicleGridProps = {
  vehicles: Vehicle[];
  campaigns: Campaign[];
  onLeadsStarted: () => void;
  showGetLeads?: boolean;
  showLiveCampaigns?: boolean;
};

export function VehicleGrid({
  vehicles,
  campaigns,
  onLeadsStarted,
  showGetLeads = true,
  showLiveCampaigns = true,
}: VehicleGridProps) {
  if (vehicles.length === 0) {
    return (
      <EmptyState
        title="Add your first vehicle"
        description="Upload inventory, then click Get leads — agents handle Facebook, chat, calls, and appointments."
      />
    );
  }

  const campaignByVehicle = new Map(
    campaigns
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((c) => [c.vehicle_id, c]),
  );

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {vehicles.map((vehicle) => {
        const photo = vehicle.images?.[0];
        const campaign = campaignByVehicle.get(vehicle.id);
        return (
          <Card key={vehicle.id} className="overflow-hidden border-0 shadow-md">
            <div className="aspect-[16/10] bg-slate-100">
              {photo ? (
                <img src={photo} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No photo
                </div>
              )}
            </div>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold">
                    {vehicleLabel(vehicle.make, vehicle.model, vehicle.year)}
                  </h3>
                  <p className="text-2xl font-bold text-slate-900">{formatPrice(vehicle.price)}</p>
                </div>
                <StageBadge stage={vehicle.status} />
              </div>
              {vehicle.marketplace_listing_id ? (
                <Badge variant="secondary" className="gap-1">
                  <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live on Facebook Marketplace
                </Badge>
              ) : (
                <Badge variant="outline">Not listed yet</Badge>
              )}
              {showLiveCampaigns && campaign?.status === "active" && (
                <Badge variant="outline" className="gap-1 border-violet-200 text-violet-700">
                  <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
                  Campaign running
                </Badge>
              )}
              {showGetLeads && (
                <GetLeadsButton vehicle={vehicle} campaign={campaign} onStarted={onLeadsStarted} />
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
