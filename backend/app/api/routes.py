from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case
from sqlalchemy.orm import Session, joinedload

from backend.app.db.models import Activity, Appointment, CallStatus, Lead, Vehicle
from backend.app.db.session import get_db
from backend.app.schemas import (
    ActivityOut,
    AppointmentCreate,
    AppointmentOut,
    DashboardOut,
    InjectLeadRequest,
    InjectLeadResponse,
    LeadDetailOut,
    LeadOut,
    LeadsPageOut,
    LeadStage,
    LeadUpdate,
    VehicleCreate,
    VehicleOut,
)
from backend.app.services.crm import CRMService

router = APIRouter(prefix="/api", tags=["crm"])


@router.get("/leads", response_model=LeadsPageOut)
def list_leads(
    stage: LeadStage | None = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    active_calls: bool = Query(False),
    db: Session = Depends(get_db),
):
    query = db.query(Lead)
    if stage:
        query = query.filter(Lead.stage == stage)
    total = query.count()
    if active_calls:
        call_priority = case(
            (Lead.call_status == CallStatus.in_progress, 0),
            (Lead.call_status == CallStatus.ringing, 1),
            else_=2,
        )
        query = query.order_by(call_priority, Lead.updated_at.desc())
    else:
        query = query.order_by(Lead.updated_at.desc())
    items = query.offset(offset).limit(limit).all()
    return LeadsPageOut(total=total, items=items)


@router.get("/leads/{lead_id}", response_model=LeadDetailOut)
def get_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = (
        db.query(Lead)
        .options(joinedload(Lead.activities), joinedload(Lead.vehicle))
        .filter(Lead.id == lead_id)
        .first()
    )
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.patch("/leads/{lead_id}", response_model=LeadOut)
def update_lead(lead_id: str, payload: LeadUpdate, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if payload.stage is not None:
        lead.stage = payload.stage
    if payload.notes is not None:
        lead.notes = payload.notes
    if payload.name is not None:
        lead.name = payload.name
    db.commit()
    db.refresh(lead)
    return lead


@router.get("/vehicles", response_model=list[VehicleOut])
def list_vehicles(db: Session = Depends(get_db)):
    return db.query(Vehicle).order_by(Vehicle.year.desc()).all()


@router.post("/vehicles", response_model=VehicleOut, status_code=201)
def create_vehicle(payload: VehicleCreate, db: Session = Depends(get_db)):
    vehicle = Vehicle(**payload.model_dump())
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.get("/appointments", response_model=list[AppointmentOut])
def list_appointments(db: Session = Depends(get_db)):
    return db.query(Appointment).order_by(Appointment.scheduled_at.desc()).all()


@router.post("/appointments", response_model=AppointmentOut, status_code=201)
def create_appointment(payload: AppointmentCreate, db: Session = Depends(get_db)):
    crm = CRMService(db)
    appointment = crm.create_appointment(
        lead_id=payload.lead_id,
        vehicle_id=payload.vehicle_id,
        appointment_type=payload.type,
        scheduled_at=payload.scheduled_at,
        calendar_event_id=payload.calendar_event_id,
    )
    return appointment


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(db: Session = Depends(get_db)):
    crm = CRMService(db)
    return DashboardOut(
        stage_counts=crm.get_stage_counts(),
        todays_appointments=crm.get_todays_appointments(),
        recent_activities=crm.get_recent_activities(limit=30),
        metrics=crm.get_dashboard_metrics(),
    )


@router.get("/activities", response_model=list[ActivityOut])
def list_activities(limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    return db.query(Activity).order_by(Activity.created_at.desc()).limit(limit).all()
