import { useCallback, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { CallPanel } from "@/components/inbox/CallPanel";
import { ChatThread } from "@/components/inbox/ChatThread";
import { LeadList } from "@/components/inbox/LeadList";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { useDemoPresentation } from "@/demo/DemoPresentationProvider";
import { fetchCall, fetchLeads, fetchMessages, fetchVehicles } from "@/api/client";
import { usePolling } from "@/hooks/use-polling";
import { vehicleLabel } from "@/lib/utils";

export function InboxPage() {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const demo = useDemoPresentation();

  const loadInbox = useCallback(async () => {
    const [leadsPage, vehicles] = await Promise.all([
      fetchLeads({ limit: 100, activeCalls: true }),
      fetchVehicles(),
    ]);
    const leads = leadsPage.items;
    const vehicleMap = new Map(
      vehicles.map((v) => [v.id, vehicleLabel(v.make, v.model, v.year)]),
    );
    const selected = leadId ?? leads[0]?.id ?? null;

    let messages: Awaited<ReturnType<typeof fetchMessages>> = [];
    let call = null;
    if (selected) {
      [messages, call] = await Promise.all([fetchMessages(selected), fetchCall(selected)]);
    }

    const selectedLead = leads.find((l) => l.id === selected) ?? null;
    return { leads, totalLeads: leadsPage.total, vehicleMap, selected, messages, call, selectedLead };
  }, [leadId]);

  const pollMs = demo.active && !demo.complete ? 60_000 : 2000;
  const { data, error, lastUpdated, loading } = usePolling(loadInbox, pollMs);

  const visibleLeads = demo.slice(data?.leads ?? [], 68_000, 84_000);
  const visibleMessages = demo.slice(data?.messages ?? [], 72_000, 80_000);
  const showCallPanel = demo.past(78_000);
  const showCallBadges = demo.past(75_000);
  const totalLeads = demo.past(68_000) ? (data?.totalLeads ?? 0) : 0;

  const selectedLead = useMemo(() => {
    const id = leadId ?? visibleLeads[0]?.id ?? null;
    return visibleLeads.find((l) => l.id === id) ?? null;
  }, [leadId, visibleLeads]);

  useEffect(() => {
    if (!leadId && visibleLeads[0]?.id && demo.past(68_000)) {
      navigate(`/inbox/${visibleLeads[0].id}`, { replace: true });
    }
  }, [leadId, visibleLeads, navigate, demo]);

  const vehicleMap = data?.vehicleMap ?? new Map();

  if (loading && !data) {
    return (
      <AppShell title="Inbox" subtitle="Marketplace conversations and voice outreach">
        <LoadingSkeleton />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Inbox"
      subtitle={
        demo.active && !demo.past(68_000)
          ? "Agents capturing Marketplace inquiries…"
          : `${totalLeads.toLocaleString()} leads · live calls and Marketplace chat`
      }
      lastUpdated={lastUpdated}
    >
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      {!demo.past(68_000) ? (
        <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-dashed bg-white p-8 text-center">
          <p className="text-muted-foreground">Inbox will populate as agents capture leads from campaigns…</p>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-3">
            <LeadList
              leads={visibleLeads}
              selectedId={selectedLead?.id ?? null}
              vehicles={vehicleMap}
              showCallBadges={showCallBadges}
            />
          </div>
          <div className="xl:col-span-5">
            {selectedLead && demo.past(72_000) ? (
              <ChatThread messages={visibleMessages} leadName={selectedLead.name ?? "Buyer"} />
            ) : (
              <div className="rounded-xl border bg-white p-8 text-center text-muted-foreground">
                {demo.past(68_000) ? "Opening conversation…" : "Select a lead to view the conversation."}
              </div>
            )}
          </div>
          <div className="xl:col-span-4">
            {showCallPanel && selectedLead ? (
              <CallPanel call={data?.call ?? null} leadName={selectedLead.name ?? "Customer"} />
            ) : (
              <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-dashed bg-white p-8 text-center text-muted-foreground">
                Voice outreach starts after chat qualification…
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
