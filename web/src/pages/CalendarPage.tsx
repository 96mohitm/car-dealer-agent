import { useCallback, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CalendarMonth, monthKey } from "@/components/calendar/CalendarMonth";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { useDemoPresentation } from "@/demo/DemoPresentationProvider";
import { fetchCalendar } from "@/api/client";
import { usePolling } from "@/hooks/use-polling";

export function CalendarPage() {
  const [month, setMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(() => new Date());
  const demo = useDemoPresentation();

  const load = useCallback(async () => {
    const result = await fetchCalendar(monthKey(month));
    return result.appointments;
  }, [month]);

  const pollMs = demo.active && !demo.complete ? 60_000 : 3000;
  const { data: appointments, error, lastUpdated, loading } = usePolling(load, pollMs);

  const visibleAppointments = demo.slice(appointments ?? [], 88_000, 102_000);

  function shiftMonth(delta: number) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  }

  function goToday() {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDay(now);
  }

  const subtitle = useMemo(() => {
    if (demo.active && !demo.past(88_000)) return "Agents booking showroom visits…";
    if (!visibleAppointments.length) return "Confirmed test drives and showroom visits";
    return `${visibleAppointments.length.toLocaleString()} appointments filling the calendar`;
  }, [demo, visibleAppointments.length]);

  return (
    <AppShell title="Calendar" subtitle={subtitle} lastUpdated={lastUpdated}>
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
      {loading && !appointments ? (
        <LoadingSkeleton />
      ) : !demo.past(88_000) ? (
        <div className="flex min-h-[480px] items-center justify-center rounded-xl border border-dashed bg-white p-8 text-center">
          <p className="text-muted-foreground">Calendar will populate as agents confirm test drives…</p>
        </div>
      ) : (
        <CalendarMonth
          month={month}
          appointments={visibleAppointments}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          onPrev={() => shiftMonth(-1)}
          onNext={() => shiftMonth(1)}
          onToday={goToday}
        />
      )}
    </AppShell>
  );
}
