import { useCallback } from "react";
import { useParams } from "react-router-dom";
import { fetchLead } from "@/api/client";
import { AppShell } from "@/components/layout/AppShell";
import { LeadActivityTimeline } from "@/components/leads/LeadActivityTimeline";
import { LeadHeader } from "@/components/leads/LeadHeader";
import { LeadOverrideForm } from "@/components/leads/LeadOverrideForm";
import { QualificationCard } from "@/components/leads/QualificationCard";
import { ConversationSummary } from "@/components/leads/ConversationSummary";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { usePolling } from "@/hooks/use-polling";

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();

  const loadLead = useCallback(async () => {
    if (!id) throw new Error("Missing lead id");
    return fetchLead(id);
  }, [id]);

  const { data: lead, error, lastUpdated, loading, refresh } = usePolling(loadLead, 3000, Boolean(id));

  if (!id) {
    return (
      <AppShell title="Lead">
        <p className="text-destructive">Invalid lead id.</p>
      </AppShell>
    );
  }

  if (loading && !lead) {
    return (
      <AppShell title="Lead detail">
        <LoadingSkeleton />
      </AppShell>
    );
  }

  if (!lead) {
    return (
      <AppShell title="Lead detail">
        <p className="text-destructive">{error ?? "Lead not found."}</p>
      </AppShell>
    );
  }

  return (
    <AppShell title="Lead detail" subtitle={lead.name ?? lead.phone ?? "Lead"} lastUpdated={lastUpdated}>
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="space-y-6">
        <LeadHeader lead={lead} />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <QualificationCard lead={lead} />
            <ConversationSummary summary={lead.conversation_summary} />
            <LeadActivityTimeline activities={lead.activities} />
          </div>
          <LeadOverrideForm leadId={lead.id} stage={lead.stage} notes={lead.notes} onUpdated={refresh} />
        </div>
      </div>
    </AppShell>
  );
}
