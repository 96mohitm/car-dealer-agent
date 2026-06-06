"""Background ticker that keeps the demo showroom feeling live after page refresh."""

from __future__ import annotations

import asyncio
import logging
import random
import uuid
from datetime import UTC, datetime, timedelta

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
)
from backend.app.db.session import SessionLocal

logger = logging.getLogger(__name__)

STAGE_FLOW = {
    LeadStage.new: LeadStage.contacted,
    LeadStage.contacted: LeadStage.qualified,
    LeadStage.qualified: LeadStage.appointment_scheduled,
}

TICK_ACTIONS = [
    ("EngagementAgent", "message_sent", "Reply sent on Facebook Marketplace"),
    ("LeadMonitorAgent", "lead_captured", "New inquiry from Marketplace"),
    ("CallAgent", "call_started", "Outbound voice call initiated"),
    ("CallAgent", "call_ringing", "Customer phone ringing"),
    ("QualificationAgent", "score_updated", "Interest and intent scores refreshed"),
    ("ListingAgent", "impression", "Listing viewed on Facebook Marketplace"),
    ("CRMAgent", "stage_updated", "Pipeline stage advanced"),
]


class DemoTicker:
    def __init__(self, interval_seconds: float = 3.0):
        self.interval_seconds = interval_seconds
        self._running = False

    async def run(self) -> None:
        self._running = True
        logger.info("Demo ticker started (interval=%ss)", self.interval_seconds)
        while self._running:
            try:
                await asyncio.to_thread(self._tick)
            except Exception:
                logger.exception("Demo ticker tick failed")
            await asyncio.sleep(self.interval_seconds)

    def stop(self) -> None:
        self._running = False

    def _tick(self) -> None:
        db = SessionLocal()
        try:
            self._rotate_calls(db)
            self._advance_leads(db)
            self._inject_activities(db)
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def _rotate_calls(self, db: Session) -> None:
        in_progress = (
            db.query(Lead)
            .filter(Lead.call_status == CallStatus.in_progress)
            .limit(40)
            .all()
        )
        for lead in in_progress:
            if random.random() < 0.35:
                lead.call_status = CallStatus.completed
                lead.call_transcript = (
                    lead.call_transcript
                    or "Agent: Thanks for picking up. Customer: I'd like to visit tomorrow at 10 AM."
                )

        ringing = db.query(Lead).filter(Lead.call_status == CallStatus.ringing).limit(30).all()
        for lead in ringing:
            if random.random() < 0.4:
                lead.call_status = CallStatus.in_progress

        contacted = (
            db.query(Lead)
            .filter(Lead.stage == LeadStage.contacted, Lead.call_status == CallStatus.idle)
            .order_by(Lead.updated_at)
            .limit(80)
            .all()
        )
        slots = max(0, 18 - len(in_progress) - len(ringing))
        for lead in random.sample(contacted, min(slots, len(contacted))):
            lead.call_status = random.choice([CallStatus.ringing, CallStatus.in_progress])
            lead.call_attempts = (lead.call_attempts or 0) + 1
            lead.updated_at = datetime.now(UTC)

    def _advance_leads(self, db: Session) -> None:
        for from_stage, to_stage in STAGE_FLOW.items():
            if random.random() > 0.25:
                continue
            candidates = (
                db.query(Lead)
                .filter(Lead.stage == from_stage)
                .order_by(Lead.updated_at)
                .limit(5)
                .all()
            )
            if not candidates:
                continue
            lead = random.choice(candidates)
            lead.stage = to_stage
            lead.updated_at = datetime.now(UTC)
            lead.last_action = f"CRMAgent:stage_updated"
            if to_stage == LeadStage.appointment_scheduled:
                self._maybe_book_appointment(db, lead)

    def _maybe_book_appointment(self, db: Session, lead: Lead) -> None:
        existing = db.query(Appointment).filter(Appointment.lead_id == lead.id).first()
        if existing:
            return
        scheduled = datetime.now(UTC).replace(hour=10, minute=30, second=0, microsecond=0) + timedelta(
            days=random.randint(0, 3)
        )
        db.add(
            Appointment(
                lead_id=lead.id,
                vehicle_id=lead.vehicle_id,
                type=AppointmentType.showroom,
                scheduled_at=scheduled,
                status=AppointmentStatus.confirmed,
                calendar_event_id=f"cal_{uuid.uuid4().hex[:8]}",
            )
        )

    def _inject_activities(self, db: Session) -> None:
        now = datetime.now(UTC)
        for _ in range(random.randint(2, 4)):
            lead = db.query(Lead).order_by(Lead.updated_at.desc()).offset(random.randint(0, 50)).first()
            if not lead:
                continue
            agent, action, detail = random.choice(TICK_ACTIONS)
            db.add(
                Activity(
                    lead_id=lead.id,
                    agent=agent,
                    action=action,
                    detail=detail,
                    created_at=now - timedelta(seconds=random.randint(0, 30)),
                )
            )
            lead.updated_at = now

        active = db.query(Campaign).filter(Campaign.status == CampaignStatus.active).count()
        if active < 38 and random.random() < 0.08:
            draft = db.query(Campaign).filter(Campaign.status == CampaignStatus.draft).first()
            if draft:
                draft.status = CampaignStatus.active
                if draft.vehicle and not draft.vehicle.marketplace_listing_id:
                    draft.vehicle.marketplace_listing_id = draft.listing_id or f"fb_{draft.id[:8]}"
