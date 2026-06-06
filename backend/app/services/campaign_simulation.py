import asyncio
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session, joinedload

from backend.app.config import get_settings
from backend.app.db.models import (
    AppointmentType,
    CallStatus,
    Campaign,
    CampaignStatus,
    Lead,
    LeadStage,
    Message,
    MessageSender,
    MessageType,
)
from backend.app.services.calendar_mcp import CalendarService
from backend.app.services.crm import CRMService


async def _sleep(seconds: float) -> None:
    await asyncio.sleep(seconds)


class CampaignSimulationService:
    def __init__(self, db: Session):
        self.db = db
        self.crm = CRMService(db)
        self.settings = get_settings()

    async def run(self, campaign_id: str) -> None:
        campaign = (
            self.db.query(Campaign)
            .options(joinedload(Campaign.vehicle))
            .filter(Campaign.id == campaign_id)
            .first()
        )
        if not campaign or not campaign.vehicle:
            return

        vehicle = campaign.vehicle
        vehicle_label = f"{vehicle.year} {vehicle.make} {vehicle.model}"
        listing_id = f"fb_{campaign.id[:8]}"
        campaign.listing_id = listing_id
        vehicle.marketplace_listing_id = listing_id
        campaign.status = CampaignStatus.active
        self.db.commit()

        await _sleep(2)
        lead = Lead(
            name="Rahul Sharma",
            phone=None,
            vehicle_id=vehicle.id,
            campaign_id=campaign.id,
            inbound_message="Hi, is this still available?",
            stage=LeadStage.new,
            next_action="chat",
            interest_score=0.82,
        )
        self.db.add(lead)
        self.db.commit()
        self.db.refresh(lead)

        self.crm.log_activity(
            lead.id,
            "ListingAgent",
            "listing_published",
            f"{vehicle_label} listed on Facebook Marketplace",
        )
        self._add_message(lead.id, MessageSender.lead, "Hi, is this still available?", MessageType.text)
        self.crm.log_activity(lead.id, "LeadMonitorAgent", "lead_captured", "Inbound Marketplace inquiry")
        self.crm.advance_stage(lead.id, LeadStage.new, next_action="respond")

        await _sleep(3)
        self._add_message(
            lead.id,
            MessageSender.agent,
            f"Hello! Yes, the {vehicle_label} is available. Would you like more details or to schedule a visit?",
            MessageType.text,
        )
        self.crm.log_activity(lead.id, "EngagementAgent", "message_sent", "Responded to buyer inquiry")

        await _sleep(4)
        self._add_message(
            lead.id,
            MessageSender.lead,
            "Looks great. What's the on-road price? Can I see it this week?",
            MessageType.text,
        )

        await _sleep(3)
        self._add_message(
            lead.id,
            MessageSender.agent,
            f"The listed price is ₹{vehicle.price:,}. We have showroom slots open this week — shall I arrange a visit?",
            MessageType.text,
        )
        self.crm.advance_stage(lead.id, LeadStage.qualified, next_action="collect_phone")
        lead.intent_score = 0.91
        lead.budget = vehicle.price
        lead.timeline = "this_week"
        self.db.commit()

        await _sleep(4)
        phone = "+919876543210"
        self._add_message(
            lead.id,
            MessageSender.lead,
            f"Yes please. You can reach me at {phone} — tomorrow morning works.",
            MessageType.phone_reveal,
        )
        lead.phone = phone
        self.db.commit()
        self.crm.log_activity(lead.id, "EngagementAgent", "phone_captured", phone)

        await _sleep(2)
        lead.call_status = CallStatus.ringing
        self.db.commit()
        self.crm.advance_stage(lead.id, LeadStage.contacted, next_action="voice_call")
        self.crm.log_activity(lead.id, "CallAgent", "call_initiated", f"Outbound call to {phone}")

        await _sleep(3)
        lead.call_status = CallStatus.in_progress
        self.db.commit()

        transcript_lines = [
            ("agent", f"Hello Rahul, this is Sarah from {self.settings.dealership_name}."),
            ("agent", f"I'm calling about your interest in the {vehicle_label}."),
            ("lead", "Hi Sarah, yes I'm very interested."),
            ("agent", "Wonderful. Would you like to visit our showroom for a test drive tomorrow at 10 AM?"),
            ("lead", "Yes, that works perfectly for me."),
            ("agent", "Great — I've booked your showroom visit for tomorrow at 10 AM. See you then!"),
        ]

        full_transcript: list[str] = []
        for role, line in transcript_lines:
            await _sleep(2.5)
            prefix = "Agent" if role == "agent" else "Customer"
            formatted = f"{prefix}: {line}"
            full_transcript.append(formatted)
            self._add_message(lead.id, MessageSender.agent if role == "agent" else MessageSender.lead, formatted, MessageType.call_transcript)
            lead.call_transcript = "\n".join(full_transcript)
            self.db.commit()

        lead.call_status = CallStatus.completed
        lead.conversation_summary = lead.call_transcript
        self.db.commit()
        self.crm.log_activity(lead.id, "CallAgent", "call_completed", "Voice qualification completed")

        await _sleep(2)
        scheduled_at = (datetime.now(UTC) + timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0)
        calendar = CalendarService(self.crm)
        event_id = await calendar.create_event(
            lead_id=lead.id,
            lead_name=lead.name or "Customer",
            vehicle_label=vehicle_label,
            scheduled_at=scheduled_at,
            appointment_type="showroom",
        )
        if event_id:
            self.crm.log_activity(lead.id, "CalendarAgent", "event_created", "Google Calendar event created")
        else:
            self.crm.log_activity(lead.id, "CalendarAgent", "event_synced", "Appointment synced to calendar")

        self.crm.create_appointment(
            lead_id=lead.id,
            vehicle_id=vehicle.id,
            appointment_type=AppointmentType.showroom,
            scheduled_at=scheduled_at,
            calendar_event_id=event_id or f"cal_{lead.id[:8]}",
        )
        self.crm.advance_stage(lead.id, LeadStage.appointment_scheduled, next_action="await_visit")
        self.crm.log_activity(
            lead.id,
            "AppointmentAgent",
            "appointment_confirmed",
            f"Showroom visit {scheduled_at.isoformat()}",
        )
        self.crm.log_activity(
            lead.id,
            "CRMAgent",
            "pipeline_complete",
            "Lead converted to booked appointment",
        )

        campaign.status = CampaignStatus.completed
        self.db.commit()

    def _add_message(
        self,
        lead_id: str,
        sender: MessageSender,
        content: str,
        message_type: MessageType = MessageType.text,
    ) -> Message:
        message = Message(lead_id=lead_id, sender=sender, content=content, message_type=message_type)
        self.db.add(message)
        lead = self.db.get(Lead, lead_id)
        if lead:
            lead.updated_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(message)
        return message
