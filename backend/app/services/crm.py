from datetime import UTC, datetime

from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.db.models import (
    Activity,
    Appointment,
    AppointmentStatus,
    AppointmentType,
    CallStatus,
    Campaign,
    CampaignStatus,
    Lead,
    LeadStage,
    Vehicle,
    VehicleStatus,
)


class CRMService:
    def __init__(self, db: Session):
        self.db = db

    def log_activity(self, lead_id: str, agent: str, action: str, detail: str | None = None) -> Activity:
        activity = Activity(lead_id=lead_id, agent=agent, action=action, detail=detail)
        self.db.add(activity)
        lead = self.db.get(Lead, lead_id)
        if lead:
            lead.last_action = f"{agent}:{action}"
        self.db.commit()
        self.db.refresh(activity)
        return activity

    def advance_stage(self, lead_id: str, stage: LeadStage, next_action: str | None = None) -> Lead:
        lead = self.db.get(Lead, lead_id)
        if not lead:
            raise ValueError(f"Lead {lead_id} not found")
        lead.stage = stage
        if next_action is not None:
            lead.next_action = next_action
        self.db.commit()
        self.db.refresh(lead)
        return lead

    def update_lead_fields(self, lead_id: str, **fields) -> Lead:
        lead = self.db.get(Lead, lead_id)
        if not lead:
            raise ValueError(f"Lead {lead_id} not found")
        for key, value in fields.items():
            if hasattr(lead, key):
                setattr(lead, key, value)
        self.db.commit()
        self.db.refresh(lead)
        return lead

    def create_appointment(
        self,
        lead_id: str,
        vehicle_id: str | None,
        appointment_type: AppointmentType,
        scheduled_at: datetime,
        calendar_event_id: str | None = None,
    ) -> Appointment:
        appointment = Appointment(
            lead_id=lead_id,
            vehicle_id=vehicle_id,
            type=appointment_type,
            scheduled_at=scheduled_at,
            status=AppointmentStatus.confirmed,
            calendar_event_id=calendar_event_id,
        )
        self.db.add(appointment)
        self.db.commit()
        self.db.refresh(appointment)
        return appointment

    def get_default_vehicle(self) -> Vehicle | None:
        return (
            self.db.query(Vehicle)
            .filter(Vehicle.status == VehicleStatus.available)
            .order_by(Vehicle.year.desc())
            .first()
        )

    def get_stage_counts(self) -> dict[str, int]:
        counts = {stage.value: 0 for stage in LeadStage}
        rows = self.db.query(Lead.stage).all()
        for (stage,) in rows:
            counts[stage.value] += 1
        return counts

    def get_todays_appointments(self) -> list[Appointment]:
        today = datetime.now(UTC).date()
        start = datetime.combine(today, datetime.min.time(), tzinfo=UTC)
        end = datetime.combine(today, datetime.max.time(), tzinfo=UTC)
        return (
            self.db.query(Appointment)
            .filter(Appointment.scheduled_at >= start, Appointment.scheduled_at <= end)
            .order_by(Appointment.scheduled_at)
            .all()
        )

    def get_recent_activities(self, limit: int = 20) -> list[Activity]:
        return self.db.query(Activity).order_by(Activity.created_at.desc()).limit(limit).all()

    def get_dashboard_metrics(self) -> dict:
        total_leads = self.db.query(func.count(Lead.id)).scalar() or 0
        total_vehicles = self.db.query(func.count(Vehicle.id)).scalar() or 0
        active_campaigns = (
            self.db.query(func.count(Campaign.id)).filter(Campaign.status == CampaignStatus.active).scalar() or 0
        )
        completed_campaigns = (
            self.db.query(func.count(Campaign.id)).filter(Campaign.status == CampaignStatus.completed).scalar() or 0
        )
        calls_in_progress = (
            self.db.query(func.count(Lead.id)).filter(Lead.call_status == CallStatus.in_progress).scalar() or 0
        )
        calls_ringing = (
            self.db.query(func.count(Lead.id)).filter(Lead.call_status == CallStatus.ringing).scalar() or 0
        )
        appointments_today = len(self.get_todays_appointments())
        appointments_total = self.db.query(func.count(Appointment.id)).scalar() or 0
        booked = (
            self.db.query(func.count(Lead.id))
            .filter(Lead.stage.in_([LeadStage.appointment_scheduled, LeadStage.completed]))
            .scalar()
            or 0
        )
        conversion = round((booked / total_leads) * 100, 1) if total_leads else 0.0
        return {
            "total_leads": total_leads,
            "total_vehicles": total_vehicles,
            "active_campaigns": active_campaigns,
            "completed_campaigns": completed_campaigns,
            "calls_in_progress": calls_in_progress,
            "calls_ringing": calls_ringing,
            "appointments_today": appointments_today,
            "appointments_total": appointments_total,
            "conversion_rate": conversion,
        }
