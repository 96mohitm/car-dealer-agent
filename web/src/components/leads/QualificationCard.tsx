import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LeadDetail } from "@/api/client";
import { formatPrice, vehicleLabel } from "@/lib/utils";

type QualificationCardProps = {
  lead: LeadDetail;
};

export function QualificationCard({ lead }: QualificationCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Qualification</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <Fact label="Budget" value={lead.budget != null ? formatPrice(lead.budget) : "Unknown"} />
        <Fact label="Timeline" value={lead.timeline ?? "Unknown"} />
        <Fact
          label="Vehicle"
          value={
            lead.vehicle
              ? vehicleLabel(lead.vehicle.make, lead.vehicle.model, lead.vehicle.year)
              : "Not linked"
          }
        />
        <Fact label="Next action" value={lead.next_action ?? "—"} />
        <div className="sm:col-span-2">
          <p className="text-sm text-muted-foreground">Inbound message</p>
          <p className="mt-1 rounded-md bg-muted/50 p-3 text-sm">{lead.inbound_message ?? "—"}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
