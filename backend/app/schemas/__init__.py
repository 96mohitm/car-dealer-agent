from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class LeadStage(str, Enum):
    new = "new"
    contacted = "contacted"
    qualified = "qualified"
    appointment_scheduled = "appointment_scheduled"
    completed = "completed"
    lost = "lost"


class VehicleStatus(str, Enum):
    available = "available"
    sold = "sold"
    reserved = "reserved"


class AppointmentType(str, Enum):
    showroom = "showroom"
    home_visit = "home_visit"


class AppointmentStatus(str, Enum):
    pending = "pending"
    confirmed = "confirmed"
    cancelled = "cancelled"


class VehicleCreate(BaseModel):
    make: str
    model: str
    year: int
    price: int
    status: VehicleStatus = VehicleStatus.available
    images: list[str] = Field(default_factory=list)


class VehicleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    make: str
    model: str
    year: int
    price: int
    status: VehicleStatus
    images: list
    marketplace_listing_id: str | None = None


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    lead_id: str
    agent: str
    action: str
    detail: str | None = None
    created_at: datetime


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    phone: str | None = None
    name: str | None = None
    vehicle_id: str | None = None
    campaign_id: str | None = None
    call_status: str = "idle"
    call_transcript: str | None = None
    stage: LeadStage
    interest_score: float | None = None
    intent_score: float | None = None
    budget: int | None = None
    timeline: str | None = None
    inbound_message: str | None = None
    conversation_summary: str | None = None
    last_action: str | None = None
    next_action: str | None = None
    call_attempts: int = 0
    notes: str | None = None
    created_at: datetime
    updated_at: datetime


class LeadDetailOut(LeadOut):
    activities: list[ActivityOut] = Field(default_factory=list)
    vehicle: VehicleOut | None = None


class LeadUpdate(BaseModel):
    stage: LeadStage | None = None
    notes: str | None = None
    name: str | None = None


class AppointmentCreate(BaseModel):
    lead_id: str
    vehicle_id: str | None = None
    type: AppointmentType
    scheduled_at: datetime
    status: AppointmentStatus = AppointmentStatus.confirmed
    calendar_event_id: str | None = None


class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    lead_id: str
    vehicle_id: str | None = None
    type: AppointmentType
    scheduled_at: datetime
    status: AppointmentStatus
    calendar_event_id: str | None = None
    created_at: datetime


class InjectLeadRequest(BaseModel):
    message: str
    phone: str
    name: str | None = None
    vehicle_id: str | None = None


class InjectLeadResponse(BaseModel):
    lead_id: str
    stage: LeadStage
    message: str


class DashboardOut(BaseModel):
    stage_counts: dict[str, int]
    todays_appointments: list[AppointmentOut]
    recent_activities: list[ActivityOut]
    metrics: dict[str, int | float] = Field(default_factory=dict)


class LeadsPageOut(BaseModel):
    total: int
    items: list[LeadOut]


class CampaignChannel(str, Enum):
    facebook_marketplace = "facebook_marketplace"


class CampaignStatus(str, Enum):
    draft = "draft"
    active = "active"
    completed = "completed"


class CampaignCreate(BaseModel):
    name: str
    vehicle_id: str
    channel: CampaignChannel = CampaignChannel.facebook_marketplace


class CampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    vehicle_id: str
    channel: CampaignChannel
    status: CampaignStatus
    listing_id: str | None = None
    created_at: datetime
    lead_count: int = 0
    vehicle: VehicleOut | None = None


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    lead_id: str
    sender: str
    content: str
    message_type: str
    created_at: datetime


class CallOut(BaseModel):
    lead_id: str
    call_status: str
    phone: str | None = None
    transcript: str | None = None
    messages: list[MessageOut] = Field(default_factory=list)


class CalendarAppointmentOut(AppointmentOut):
    lead_name: str | None = None
    vehicle_label: str | None = None


class CalendarOut(BaseModel):
    month: str
    appointments: list[CalendarAppointmentOut]


class StartLeadsResponse(BaseModel):
    campaign_id: str
    vehicle_id: str
    status: CampaignStatus
    message: str
