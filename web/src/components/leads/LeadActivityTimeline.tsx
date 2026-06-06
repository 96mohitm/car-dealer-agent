import { Bot, Calendar, MessageSquare, Phone, ShoppingBag, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Activity } from "@/api/client";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatDateTime } from "@/lib/utils";

const AGENT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  ListingAgent: ShoppingBag,
  LeadMonitorAgent: MessageSquare,
  QualificationAgent: UserCheck,
  CallAgent: Phone,
  AppointmentAgent: Calendar,
  CalendarAgent: Calendar,
  CRMAgent: Bot,
};

type LeadActivityTimelineProps = {
  activities: Activity[];
};

export function LeadActivityTimeline({ activities }: LeadActivityTimelineProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agent timeline</CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <EmptyState title="No agent activity" />
        ) : (
          <ul className="space-y-4">
            {activities.map((activity, index) => {
              const Icon = AGENT_ICONS[activity.agent] ?? Bot;
              return (
                <li key={activity.id} className="relative flex gap-3">
                  {index < activities.length - 1 && (
                    <span className="absolute left-[15px] top-8 h-[calc(100%+4px)] w-px bg-border" />
                  )}
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {activity.agent} · {activity.action.replace(/_/g, " ")}
                    </p>
                    {activity.detail && <p className="mt-1 text-sm text-muted-foreground">{activity.detail}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(activity.created_at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
