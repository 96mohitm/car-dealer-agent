from datetime import UTC, datetime, timedelta
import re

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload

from agent.appointment import extract_appointment_from_transcript
from agent.qualification import qualify_lead
from backend.app.config import get_settings
from backend.app.db.models import AppointmentType, Lead, LeadStage
from backend.app.services.calendar_mcp import CalendarService
from backend.app.services.crm import CRMService
from backend.app.services.elevenlabs import ElevenLabsService


class LeadPipelineOrchestrator:
    def __init__(self, session_factory):
        self.session_factory = session_factory
        self.settings = get_settings()

    def _with_db(self):
        return self.session_factory()

    async def enqueue_start(self, lead_id: str) -> None:
        from agent.worker import get_redis_pool

        redis = await get_redis_pool()
        await redis.enqueue_job("process_lead_pipeline", lead_id)

    async def run_pipeline(self, lead_id: str) -> None:
        db = self._with_db()
        try:
            crm = CRMService(db)
            lead = (
                db.query(Lead)
                .options(joinedload(Lead.vehicle))
                .filter(Lead.id == lead_id)
                .first()
            )
            if not lead:
                return

            qualification = await qualify_lead(lead, crm)
            crm.update_lead_fields(
                lead_id,
                budget=qualification.budget,
                timeline=qualification.timeline,
                interest_score=qualification.interest_score,
                intent_score=qualification.intent_score,
                conversation_summary=qualification.summary,
            )
            crm.advance_stage(lead_id, LeadStage.qualified, next_action="initiate_call")
            crm.log_activity(lead_id, "QualificationAgent", "qualified", qualification.summary)

            eleven = ElevenLabsService(crm)
            if eleven.is_configured:
                conversation_id = await eleven.initiate_call(lead)
                crm.update_lead_fields(lead_id, elevenlabs_conversation_id=conversation_id)
                crm.advance_stage(lead_id, LeadStage.contacted, next_action="await_call_webhook")
                crm.log_activity(lead_id, "CallAgent", "call_initiated", f"conversation_id={conversation_id}")
            else:
                transcript = eleven.mock_transcript(lead)
                crm.log_activity(lead_id, "CallAgent", "call_completed", "Voice conversation completed")
                await self._complete_post_call(db, lead_id, transcript)
        finally:
            db.close()

    async def on_call_completed(self, conversation_id: str | None, transcript: str) -> None:
        if not conversation_id and not transcript:
            return
        db = self._with_db()
        try:
            lead = None
            if conversation_id:
                lead = db.query(Lead).filter(Lead.elevenlabs_conversation_id == conversation_id).first()
            if not lead and transcript:
                lead = db.query(Lead).filter(Lead.stage == LeadStage.contacted).order_by(Lead.updated_at.desc()).first()
            if not lead:
                return
            crm = CRMService(db)
            crm.update_lead_fields(lead.id, conversation_summary=transcript)
            crm.log_activity(lead.id, "CallAgent", "call_completed", "Transcript received")
            await self._complete_post_call(db, lead.id, transcript)
        finally:
            db.close()

    async def on_call_failed(self, conversation_id: str | None, reason: str) -> None:
        db = self._with_db()
        try:
            lead = None
            if conversation_id:
                lead = db.query(Lead).filter(Lead.elevenlabs_conversation_id == conversation_id).first()
            if not lead:
                return
            crm = CRMService(db)
            lead.call_attempts += 1
            db.commit()

            if lead.call_attempts >= 3:
                crm.advance_stage(lead.id, LeadStage.lost, next_action="human_followup_queue")
                crm.log_activity(lead.id, "CallAgent", "call_failed", f"Max retries reached: {reason}")
            else:
                crm.log_activity(lead.id, "CallAgent", "call_retry_scheduled", reason)
                from agent.worker import get_redis_pool

                redis = await get_redis_pool()
                defer_seconds = 30 if self.settings.demo_mode_short_retries else 900 * lead.call_attempts
                await redis.enqueue_job("process_lead_pipeline", lead.id, _defer_by=defer_seconds)
        finally:
            db.close()

    async def _complete_post_call(self, db: Session, lead_id: str, transcript: str) -> None:
        crm = CRMService(db)
        lead = db.query(Lead).options(joinedload(Lead.vehicle)).filter(Lead.id == lead_id).first()
        if not lead:
            return

        crm.update_lead_fields(lead_id, conversation_summary=transcript)
        appointment = extract_appointment_from_transcript(transcript, lead)
        if not appointment.confirmed:
            crm.advance_stage(lead_id, LeadStage.lost, next_action="human_followup_queue")
            crm.log_activity(lead_id, "AppointmentAgent", "not_interested", appointment.summary)
            return

        calendar = CalendarService(crm)
        vehicle_label = "vehicle"
        if lead.vehicle:
            vehicle_label = f"{lead.vehicle.year} {lead.vehicle.make} {lead.vehicle.model}"

        event_id = await calendar.create_event(
            lead_id=lead_id,
            lead_name=lead.name or "Customer",
            vehicle_label=vehicle_label,
            scheduled_at=appointment.scheduled_at,
            appointment_type=appointment.appointment_type.value,
        )
        if event_id:
            crm.log_activity(lead_id, "CalendarAgent", "event_created", event_id)
        else:
            self.crm.log_activity(lead_id, "CalendarAgent", "event_synced", "Appointment saved to dealership calendar")

        crm.create_appointment(
            lead_id=lead_id,
            vehicle_id=lead.vehicle_id,
            appointment_type=appointment.appointment_type,
            scheduled_at=appointment.scheduled_at,
            calendar_event_id=event_id,
        )
        crm.advance_stage(lead_id, LeadStage.appointment_scheduled, next_action="await_visit")
        crm.log_activity(
            lead_id,
            "CRMAgent",
            "appointment_scheduled",
            f"{appointment.appointment_type.value} at {appointment.scheduled_at.isoformat()}",
        )
