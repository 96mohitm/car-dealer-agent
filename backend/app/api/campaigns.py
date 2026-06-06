from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from backend.app.db.models import (
    Appointment,
    Campaign,
    CampaignChannel,
    CampaignStatus,
    Lead,
    Message,
    MessageType,
    Vehicle,
)
from backend.app.db.session import SessionLocal, get_db
from backend.app.schemas import (
    CalendarAppointmentOut,
    CalendarOut,
    CallOut,
    CampaignCreate,
    CampaignOut,
    MessageOut,
    StartLeadsResponse,
    VehicleOut,
)
from backend.app.services.campaign_simulation import CampaignSimulationService

router = APIRouter(prefix="/api", tags=["campaigns"])


async def _enqueue_campaign(campaign_id: str) -> None:
    from agent.worker import get_redis_pool

    redis = await get_redis_pool()
    await redis.enqueue_job("run_campaign_simulation", campaign_id)


async def _launch_campaign_simulation(campaign_id: str, background_tasks: BackgroundTasks) -> None:
    async def _run_simulation() -> None:
        sim_db = SessionLocal()
        try:
            service = CampaignSimulationService(sim_db)
            await service.run(campaign_id)
        finally:
            sim_db.close()

    try:
        await _enqueue_campaign(campaign_id)
    except Exception:
        background_tasks.add_task(_run_simulation)


def _campaign_to_out(campaign: Campaign, lead_count: int) -> CampaignOut:
    vehicle_out = VehicleOut.model_validate(campaign.vehicle) if campaign.vehicle else None
    return CampaignOut(
        id=campaign.id,
        name=campaign.name,
        vehicle_id=campaign.vehicle_id,
        channel=campaign.channel,
        status=campaign.status,
        listing_id=campaign.listing_id,
        created_at=campaign.created_at,
        lead_count=lead_count,
        vehicle=vehicle_out,
    )


@router.get("/campaigns", response_model=list[CampaignOut])
def list_campaigns(db: Session = Depends(get_db)):
    campaigns = (
        db.query(Campaign)
        .options(joinedload(Campaign.vehicle))
        .order_by(Campaign.created_at.desc())
        .all()
    )
    result = []
    for campaign in campaigns:
        count = db.query(func.count(Lead.id)).filter(Lead.campaign_id == campaign.id).scalar() or 0
        result.append(_campaign_to_out(campaign, count))
    return result


@router.post("/campaigns", response_model=CampaignOut, status_code=201)
def create_campaign(payload: CampaignCreate, db: Session = Depends(get_db)):
    vehicle = db.get(Vehicle, payload.vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    campaign = Campaign(name=payload.name, vehicle_id=payload.vehicle_id, channel=payload.channel)
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    campaign = (
        db.query(Campaign)
        .options(joinedload(Campaign.vehicle))
        .filter(Campaign.id == campaign.id)
        .first()
    )
    return _campaign_to_out(campaign, 0)


@router.post("/campaigns/{campaign_id}/launch", response_model=CampaignOut)
async def launch_campaign(
    campaign_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    campaign = (
        db.query(Campaign)
        .options(joinedload(Campaign.vehicle))
        .filter(Campaign.id == campaign_id)
        .first()
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if campaign.status != CampaignStatus.draft:
        raise HTTPException(status_code=400, detail="Campaign already launched")

    campaign.status = CampaignStatus.active
    db.commit()

    await _launch_campaign_simulation(campaign_id, background_tasks)

    db.refresh(campaign)
    count = db.query(func.count(Lead.id)).filter(Lead.campaign_id == campaign.id).scalar() or 0
    return _campaign_to_out(campaign, count)


@router.post("/vehicles/{vehicle_id}/start-leads", response_model=StartLeadsResponse)
async def start_leads_for_vehicle(
    vehicle_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """One-click agent flow: create Facebook campaign, capture leads, call, book appointment."""
    vehicle = db.get(Vehicle, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    running = (
        db.query(Campaign)
        .filter(Campaign.vehicle_id == vehicle_id, Campaign.status == CampaignStatus.active)
        .first()
    )
    if running:
        raise HTTPException(status_code=409, detail="Agents are already working on this vehicle")

    campaign_name = f"{vehicle.year} {vehicle.make} {vehicle.model} — Facebook Marketplace"
    campaign = Campaign(
        name=campaign_name,
        vehicle_id=vehicle_id,
        channel=CampaignChannel.facebook_marketplace,
        status=CampaignStatus.active,
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)

    await _launch_campaign_simulation(campaign.id, background_tasks)

    return StartLeadsResponse(
        campaign_id=campaign.id,
        vehicle_id=vehicle_id,
        status=CampaignStatus.active,
        message="Agents started: listing, lead capture, outreach, call, and appointment booking.",
    )


@router.get("/leads/{lead_id}/messages", response_model=list[MessageOut])
def get_lead_messages(lead_id: str, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    messages = (
        db.query(Message)
        .filter(Message.lead_id == lead_id, Message.message_type != MessageType.call_transcript)
        .order_by(Message.created_at)
        .all()
    )
    return messages


@router.get("/leads/{lead_id}/call", response_model=CallOut)
def get_lead_call(lead_id: str, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    transcript_messages = (
        db.query(Message)
        .filter(Message.lead_id == lead_id, Message.message_type == MessageType.call_transcript)
        .order_by(Message.created_at)
        .all()
    )
    return CallOut(
        lead_id=lead.id,
        call_status=lead.call_status.value,
        phone=lead.phone,
        transcript=lead.call_transcript,
        messages=transcript_messages,
    )


@router.get("/calendar", response_model=CalendarOut)
def get_calendar(month: str, db: Session = Depends(get_db)):
    try:
        year, mon = month.split("-")
        start = f"{year}-{mon}-01"
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid month format, use YYYY-MM") from exc

    from datetime import datetime

    start_dt = datetime.fromisoformat(start)
    if start_dt.month == 12:
        end_dt = start_dt.replace(year=start_dt.year + 1, month=1)
    else:
        end_dt = start_dt.replace(month=start_dt.month + 1)

    rows = (
        db.query(Appointment)
        .options(joinedload(Appointment.lead), joinedload(Appointment.vehicle))
        .filter(Appointment.scheduled_at >= start_dt, Appointment.scheduled_at < end_dt)
        .order_by(Appointment.scheduled_at)
        .all()
    )

    appointments = []
    for appt in rows:
        vehicle_label = None
        if appt.vehicle:
            vehicle_label = f"{appt.vehicle.year} {appt.vehicle.make} {appt.vehicle.model}"
        appointments.append(
            CalendarAppointmentOut(
                id=appt.id,
                lead_id=appt.lead_id,
                vehicle_id=appt.vehicle_id,
                type=appt.type,
                scheduled_at=appt.scheduled_at,
                status=appt.status,
                calendar_event_id=appt.calendar_event_id,
                created_at=appt.created_at,
                lead_name=appt.lead.name if appt.lead else None,
                vehicle_label=vehicle_label,
            )
        )

    return CalendarOut(month=month, appointments=appointments)
