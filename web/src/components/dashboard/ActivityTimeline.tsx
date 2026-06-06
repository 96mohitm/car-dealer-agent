import {
  Bot,
  Calendar,
  MessageSquare,
  Phone,
  ShoppingBag,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Activity } from "@/api/client";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatRelativeTime } from "@/lib/utils";

type ActivityTimelineProps = {
  activities: Activity[];
  filter: "all" | "current";
  onFilterChange: (filter: "all" | "current") => void;
  currentLeadId?: string | null;
};

const AGENT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  ListingAgent: ShoppingBag,
  LeadMonitorAgent: MessageSquare,
  EngagementAgent: MessageSquare,
  QualificationAgent: UserCheck,
  CallAgent: Phone,
  AppointmentAgent: Calendar,
  CalendarAgent: Calendar,
  CRMAgent: Bot,
};

export function ActivityTimeline({
  activities,
  filter,
  onFilterChange,
  currentLeadId,
}: ActivityTimelineProps) {
  const filtered =
    filter === "current" && currentLeadId
      ? activities.filter((a) => a.lead_id === currentLeadId)
      : activities;

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle>Activity Feed</CardTitle>
        <Tabs value={filter} onValueChange={(v) => onFilterChange(v as "all" | "current")}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="current" disabled={!currentLeadId}>
              Current lead
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {filtered.length === 0 ? (
          <EmptyState title="No activity yet" />
        ) : (
          <ScrollArea className="h-[320px] pr-4">
            <ul className="space-y-4">
              {filtered.map((activity, index) => {
                const Icon = AGENT_ICONS[activity.agent] ?? Bot;
                return (
                  <li key={activity.id} className="relative flex gap-3 pl-1 animate-slideIn">
                    {index < filtered.length - 1 && (
                      <span className="absolute left-[15px] top-8 h-[calc(100%+4px)] w-px bg-border" />
                    )}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {activity.agent} · {activity.action.replace(/_/g, " ")}
                      </p>
                      {activity.detail && (
                        <p className="mt-1 text-sm text-muted-foreground">{activity.detail}</p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatRelativeTime(activity.created_at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
