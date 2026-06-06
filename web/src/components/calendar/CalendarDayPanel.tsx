import { CalendarCheck, Car, Home, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Appointment } from "@/api/client";
import { appointmentTypeLabel } from "@/lib/utils";

type CalendarDayPanelProps = {
  date: Date | null;
  appointments: Appointment[];
};

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function CalendarDayPanel({ date, appointments }: CalendarDayPanelProps) {
  if (!date) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed bg-slate-50/80 p-8 text-center">
        <CalendarCheck className="mb-3 h-10 w-10 text-muted-foreground/50" />
        <p className="font-medium text-slate-700">Select a day</p>
        <p className="mt-1 text-sm text-muted-foreground">View scheduled test drives and showroom visits</p>
      </div>
    );
  }

  const label = date.toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const sorted = [...appointments].sort(
    (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
  );

  return (
    <div className="flex h-full min-h-[420px] flex-col rounded-xl border bg-white shadow-sm">
      <div className="border-b bg-gradient-to-r from-slate-50 to-white px-5 py-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Day schedule</p>
        <h3 className="mt-1 text-lg font-semibold text-slate-900">{label}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {sorted.length} appointment{sorted.length === 1 ? "" : "s"}
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm text-muted-foreground">No appointments on this day</p>
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <ul className="divide-y p-2">
            {sorted.map((appt) => {
              const isHome = appt.type === "home_visit";
              return (
                <li key={appt.id}>
                  <Link
                    to={`/leads/${appt.lead_id}`}
                    className="flex gap-4 rounded-lg p-3 transition hover:bg-slate-50"
                  >
                    <div className="flex w-16 shrink-0 flex-col items-center pt-0.5">
                      <span className="text-sm font-bold text-slate-900">{formatTime(appt.scheduled_at)}</span>
                      <span className="mt-1 h-2 w-2 rounded-full bg-emerald-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-slate-900">{appt.lead_name ?? "Customer"}</p>
                        <Badge variant="success" className="text-[10px]">
                          Confirmed
                        </Badge>
                      </div>
                      {appt.vehicle_label && (
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Car className="h-3.5 w-3.5" />
                          {appt.vehicle_label}
                        </p>
                      )}
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        {isHome ? <Home className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
                        {appointmentTypeLabel(appt.type)}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      )}
    </div>
  );
}

export function CalendarStatsBar({
  month,
  appointments,
  selectedDay,
}: {
  month: Date;
  appointments: Appointment[];
  selectedDay: Date | null;
}) {
  const today = new Date();
  const isCurrentMonth =
    month.getMonth() === today.getMonth() && month.getFullYear() === today.getFullYear();

  const todayCount = isCurrentMonth
    ? appointments.filter((a) => {
        const d = new Date(a.scheduled_at);
        return d.getDate() === today.getDate();
      }).length
    : 0;

  const selectedCount = selectedDay
    ? appointments.filter((a) => {
        const d = new Date(a.scheduled_at);
        return (
          d.getDate() === selectedDay.getDate() &&
          d.getMonth() === selectedDay.getMonth() &&
          d.getFullYear() === selectedDay.getFullYear()
        );
      }).length
    : 0;

  const showroom = appointments.filter((a) => a.type === "showroom").length;
  const home = appointments.filter((a) => a.type === "home_visit").length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "This month", value: appointments.length.toLocaleString() },
        { label: "Today", value: todayCount.toLocaleString() },
        { label: "Selected day", value: selectedCount.toLocaleString() },
        { label: "Showroom / Home", value: `${showroom} / ${home}` },
      ].map((stat) => (
        <div key={stat.label} className="rounded-xl border bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{stat.label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

export function isSameDay(a: Date, b: Date) {
  return (
    a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
  );
}

export function isToday(date: Date) {
  return isSameDay(date, new Date());
}

export function densityClass(count: number) {
  if (count === 0) return "";
  if (count <= 3) return "bg-emerald-50/80";
  if (count <= 8) return "bg-emerald-100/70";
  if (count <= 15) return "bg-emerald-200/60";
  return "bg-emerald-300/50";
}

export function formatDayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}
