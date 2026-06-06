import { useState } from "react";
import { Loader2, Megaphone, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Campaign, Vehicle } from "@/api/client";

type InventoryStatsBarProps = {
  vehicles: Vehicle[];
  campaigns: Campaign[];
  totalLeads?: number;
  activeCampaignCount?: number;
};

export function InventoryStatsBar({
  vehicles,
  campaigns,
  totalLeads,
  activeCampaignCount,
}: InventoryStatsBarProps) {
  const active = activeCampaignCount ?? campaigns.filter((c) => c.status === "active").length;
  const leads = totalLeads ?? campaigns.reduce((sum, c) => sum + c.lead_count, 0);

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card className="border-0 shadow-md">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
            <Megaphone className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Vehicles listed</p>
            <p className="text-2xl font-bold">{vehicles.length}</p>
          </div>
        </CardContent>
      </Card>
      <Card className="border-0 shadow-md ring-2 ring-violet-100">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-100">
            <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Campaigns running</p>
            <p className="text-2xl font-bold">{active}</p>
          </div>
        </CardContent>
      </Card>
      <Card className="border-0 shadow-md">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
            <Users className="h-6 w-6 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Leads from campaigns</p>
            <p className="text-2xl font-bold">{leads.toLocaleString()}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function useInventoryPagination<T>(items: T[], pageSize = 12) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const slice = items.slice(safePage * pageSize, safePage * pageSize + pageSize);
  return { page: safePage, totalPages, slice, setPage, pageSize };
}
