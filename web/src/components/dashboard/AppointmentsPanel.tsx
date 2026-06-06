import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Appointment, Lead } from "@/api/client";
import { EmptyState } from "@/components/shared/EmptyState";
import { appointmentTypeLabel, formatDateTime } from "@/lib/utils";

type AppointmentsPanelProps = {
  appointments: Appointment[];
  leads: Lead[];
};

export function AppointmentsPanel({ appointments, leads }: AppointmentsPanelProps) {
  const leadMap = new Map(leads.map((l) => [l.id, l]));

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Today&apos;s Appointments</CardTitle>
      </CardHeader>
      <CardContent>
        {appointments.length === 0 ? (
          <EmptyState title="No appointments today" />
        ) : (
          <ul className="space-y-4">
            {appointments.map((appointment) => {
              const lead = leadMap.get(appointment.lead_id);
              return (
                <li key={appointment.id} className="rounded-lg border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{lead?.name ?? "Customer"}</p>
                      <p className="text-sm text-muted-foreground">
                        {appointmentTypeLabel(appointment.type)} · {formatDateTime(appointment.scheduled_at)}
                      </p>
                    </div>
                    {appointment.calendar_event_id ? (
                      <Badge variant="success">Calendar linked</Badge>
                    ) : (
                      <Badge variant="secondary">CRM only</Badge>
                    )}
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
