import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Appointment } from "@/api/client";
import {
  CalendarDayPanel,
  CalendarStatsBar,
  densityClass,
  formatDayKey,
  isSameDay,
  isToday,
} from "@/components/calendar/CalendarDayPanel";
import { cn } from "@/lib/utils";

type CalendarMonthProps = {
  month: Date;
  appointments: Appointment[];
  selectedDay: Date | null;
  onSelectDay: (day: Date) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
};

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function daysInMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarMonth({
  month,
  appointments,
  selectedDay,
  onSelectDay,
  onPrev,
  onNext,
  onToday,
}: CalendarMonthProps) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const totalDays = daysInMonth(month);
  const label = month.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const byDayKey: Record<string, Appointment[]> = {};
  appointments.forEach((a) => {
    const d = new Date(a.scheduled_at);
    const key = formatDayKey(d);
    byDayKey[key] = byDayKey[key] ?? [];
    byDayKey[key].push(a);
  });

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let day = 1; day <= totalDays; day++) cells.push(day);

  const selectedAppointments =
    selectedDay && selectedDay.getMonth() === month.getMonth()
      ? byDayKey[formatDayKey(selectedDay)] ?? []
      : [];

  return (
    <div className="space-y-6">
      <CalendarStatsBar month={month} appointments={appointments} selectedDay={selectedDay} />

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="border-0 shadow-md xl:col-span-3">
          <div className="flex flex-col gap-3 border-b px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">{label}</h2>
              <p className="text-sm text-muted-foreground">Click a day to view the full schedule</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={onToday}>
                Today
              </Button>
              <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={onPrev}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={onNext}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <CardContent className="p-4 sm:p-6">
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:gap-2">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-2">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {cells.map((day, idx) => {
                if (!day) {
                  return <div key={`empty-${idx}`} className="min-h-[72px] sm:min-h-[88px]" />;
                }

                const cellDate = new Date(month.getFullYear(), month.getMonth(), day);
                const key = formatDayKey(cellDate);
                const dayAppts = byDayKey[key] ?? [];
                const count = dayAppts.length;
                const selected = selectedDay ? isSameDay(cellDate, selectedDay) : false;
                const today = isToday(cellDate);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectDay(cellDate)}
                    className={cn(
                      "group flex min-h-[72px] flex-col rounded-xl border p-2 text-left transition-all sm:min-h-[88px] sm:p-3",
                      "hover:border-accent/40 hover:shadow-sm",
                      densityClass(count),
                      selected && "border-accent ring-2 ring-accent/30 shadow-md",
                      today && !selected && "border-emerald-400 ring-1 ring-emerald-300/50",
                      count === 0 && "bg-white",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold",
                          today && "bg-emerald-600 text-white",
                          selected && !today && "bg-accent text-white",
                          !today && !selected && "text-slate-900",
                        )}
                      >
                        {day}
                      </span>
                      {count > 0 && (
                        <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white sm:text-xs">
                          {count}
                        </span>
                      )}
                    </div>

                    {count > 0 && (
                      <div className="mt-auto space-y-1 pt-2">
                        <div className="flex gap-0.5">
                          {Array.from({ length: Math.min(count, 4) }).map((_, i) => (
                            <span
                              key={i}
                              className="h-1 flex-1 rounded-full bg-emerald-500/70 group-hover:bg-emerald-600"
                            />
                          ))}
                        </div>
                        <p className="hidden text-[10px] font-medium text-emerald-800 sm:block">
                          {count} visit{count === 1 ? "" : "s"}
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="xl:col-span-2">
          <CalendarDayPanel date={selectedDay} appointments={selectedAppointments} />
        </div>
      </div>
    </div>
  );
}

export { monthKey };
