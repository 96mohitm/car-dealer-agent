import { CalendarCheck, MapPin, User, Car } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Appointment, Lead, Vehicle } from "@/api/client";
import { StageBadge } from "@/components/shared/StageBadge";
import { appointmentTypeLabel, formatAppointmentLabel, vehicleLabel } from "@/lib/utils";

export type HeroData = {
  lead: Lead;
  appointment: Appointment;
  vehicle: Vehicle | null;
};

type AppointmentHeroProps = {
  hero: HeroData | null;
};

export function AppointmentHero({ hero }: AppointmentHeroProps) {
  if (!hero) return null;

  const { lead, appointment, vehicle } = hero;
  const calendarLinked = Boolean(appointment.calendar_event_id);

  return (
    <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
      <CardContent className="p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarCheck className="h-6 w-6 text-green-700" />
              <h2 className="text-2xl font-bold text-green-900">Appointment Confirmed</h2>
              <StageBadge stage={lead.stage} />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <HeroRow icon={User} label="Customer" value={lead.name ?? "Customer"} />
              <HeroRow
                icon={Car}
                label="Vehicle"
                value={vehicle ? vehicleLabel(vehicle.make, vehicle.model, vehicle.year) : "—"}
              />
              <HeroRow icon={CalendarCheck} label="Date" value={formatAppointmentLabel(appointment.scheduled_at)} />
              <HeroRow icon={MapPin} label="Location" value={appointmentTypeLabel(appointment.type)} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {calendarLinked ? (
              <Badge variant="success">Google Calendar Event Created</Badge>
            ) : (
              <Badge variant="secondary">CRM appointment saved</Badge>
            )}
            <p className="text-sm text-green-800">Lead stage: appointment_scheduled</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function HeroRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 h-4 w-4 text-green-700" />
      <div>
        <span className="text-green-800/70">{label}: </span>
        <span className="font-semibold text-green-950">{value}</span>
      </div>
    </div>
  );
}

export function buildHeroData(
  leads: Lead[],
  appointments: Appointment[],
  vehicles: Vehicle[],
): HeroData | null {
  const scheduledLeads = leads
    .filter((l) => l.stage === "appointment_scheduled")
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

  const lead = scheduledLeads[0];
  if (!lead) return null;

  const leadAppointments = appointments
    .filter((a) => a.lead_id === lead.id)
    .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime());
  const appointment = leadAppointments[0];
  if (!appointment) return null;

  const vehicle = vehicles.find((v) => v.id === (lead.vehicle_id ?? appointment.vehicle_id)) ?? null;
  return { lead, appointment, vehicle };
}
