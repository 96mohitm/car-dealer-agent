import { Link } from "react-router-dom";
import { PhoneCall } from "lucide-react";
import type { Lead } from "@/api/client";
import { StageBadge } from "@/components/shared/StageBadge";
import { cn, formatRelativeTime } from "@/lib/utils";

type LeadListProps = {
  leads: Lead[];
  selectedId: string | null;
  vehicles: Map<string, string>;
  showCallBadges?: boolean;
};

export function LeadList({ leads, selectedId, vehicles, showCallBadges = true }: LeadListProps) {
  return (
    <div className="divide-y rounded-xl border bg-white">
      {leads.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">
          No leads yet. Agents will populate this inbox from running campaigns.
        </p>
      ) : (
        leads.map((lead) => (
          <Link
            key={lead.id}
            to={`/inbox/${lead.id}`}
            className={cn(
              "block p-4 transition hover:bg-slate-50",
              selectedId === lead.id && "bg-accent/5 border-l-4 border-l-accent",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">{lead.name ?? "New lead"}</p>
                  {showCallBadges && (lead.call_status === "in_progress" || lead.call_status === "ringing") && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                      <PhoneCall className="h-3 w-3 animate-pulse" />
                      {lead.call_status === "ringing" ? "Ringing" : "On call"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {lead.vehicle_id ? vehicles.get(lead.vehicle_id) ?? "Vehicle inquiry" : "General inquiry"}
                </p>
              </div>
              <StageBadge stage={lead.stage} />
            </div>
            <p className="mt-2 line-clamp-1 text-sm text-muted-foreground">{lead.inbound_message ?? lead.last_action}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatRelativeTime(lead.updated_at)}</p>
          </Link>
        ))
      )}
    </div>
  );
}
