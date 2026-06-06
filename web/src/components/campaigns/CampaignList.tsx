import { useState } from "react";
import { Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { launchCampaign, type Campaign } from "@/api/client";
import { formatDateTime, vehicleLabel } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const STEPS = ["Listed", "Lead", "Chat", "Call", "Booked"];

function stepIndex(campaign: Campaign): number {
  if (campaign.status === "draft") return -1;
  if (campaign.status === "completed") return 4;
  if (campaign.lead_count > 0) return 2;
  return 0;
}

type CampaignListProps = {
  campaigns: Campaign[];
  onRefresh: () => void;
};

export function CampaignList({ campaigns, onRefresh }: CampaignListProps) {
  const { toast } = useToast();
  const [launching, setLaunching] = useState<string | null>(null);

  async function handleLaunch(id: string) {
    setLaunching(id);
    try {
      await launchCampaign(id);
      toast({ title: "Campaign launched", description: "Publishing to Facebook Marketplace..." });
      onRefresh();
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Launch failed",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setLaunching(null);
    }
  }

  if (campaigns.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          Create a campaign to publish inventory and start receiving leads.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {campaigns.map((campaign) => {
        const activeStep = stepIndex(campaign);
        const vehicle = campaign.vehicle;
        const thumb = vehicle?.images?.[0];
        return (
          <Card key={campaign.id} className="overflow-hidden border-0 shadow-md">
            <div className="flex flex-col lg:flex-row">
              <div className="h-40 w-full shrink-0 bg-slate-100 lg:h-auto lg:w-48">
                {thumb ? (
                  <img src={thumb} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No photo</div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-4 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardHeader className="p-0">
                      <CardTitle className="text-xl">{campaign.name}</CardTitle>
                    </CardHeader>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {vehicle ? vehicleLabel(vehicle.make, vehicle.model, vehicle.year) : "—"} · Facebook Marketplace
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(campaign.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={campaign.status === "completed" ? "success" : "secondary"}>
                      {campaign.status}
                    </Badge>
                    {campaign.status === "draft" && (
                      <Button size="sm" onClick={() => handleLaunch(campaign.id)} disabled={launching === campaign.id}>
                        <Play className="h-4 w-4" />
                        {launching === campaign.id ? "Launching..." : "Launch"}
                      </Button>
                    )}
                  </div>
                </div>
                {campaign.status !== "draft" && (
                  <div className="flex flex-wrap items-center gap-2">
                    {STEPS.map((step, i) => (
                      <div key={step} className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            i <= activeStep ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {step}
                        </span>
                        {i < STEPS.length - 1 && <span className="text-slate-300">→</span>}
                      </div>
                    ))}
                    <span className="ml-auto text-sm text-muted-foreground">{campaign.lead_count} lead(s)</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
