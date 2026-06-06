import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class VehicleStatus(str, enum.Enum):
    available = "available"
    sold = "sold"
    reserved = "reserved"


class LeadStage(str, enum.Enum):
    new = "new"
    contacted = "contacted"
    qualified = "qualified"
    appointment_scheduled = "appointment_scheduled"
    completed = "completed"
    lost = "lost"


class AppointmentType(str, enum.Enum):
    showroom = "showroom"
    home_visit = "home_visit"


class AppointmentStatus(str, enum.Enum):
    pending = "pending"
    confirmed = "confirmed"
    cancelled = "cancelled"


class CampaignChannel(str, enum.Enum):
    facebook_marketplace = "facebook_marketplace"


class CampaignStatus(str, enum.Enum):
    draft = "draft"
    active = "active"
    completed = "completed"


class MessageSender(str, enum.Enum):
    lead = "lead"
    agent = "agent"


class MessageType(str, enum.Enum):
    text = "text"
    phone_reveal = "phone_reveal"
    call_transcript = "call_transcript"


class CallStatus(str, enum.Enum):
    idle = "idle"
    ringing = "ringing"
    in_progress = "in_progress"
    completed = "completed"


class Vehicle(Base):
    __tablename__ = "vehicles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    make: Mapped[str] = mapped_column(String(100))
    model: Mapped[str] = mapped_column(String(100))
    year: Mapped[int] = mapped_column(Integer)
    price: Mapped[int] = mapped_column(Integer)
    status: Mapped[VehicleStatus] = mapped_column(Enum(VehicleStatus), default=VehicleStatus.available)
    images: Mapped[list] = mapped_column(JSONB, default=list)
    marketplace_listing_id: Mapped[str | None] = mapped_column(String(100), nullable=True)

    leads: Mapped[list["Lead"]] = relationship(back_populates="vehicle")
    appointments: Mapped[list["Appointment"]] = relationship(back_populates="vehicle")
    campaigns: Mapped[list["Campaign"]] = relationship(back_populates="vehicle")


class Campaign(Base):
    __tablename__ = "campaigns"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(200))
    vehicle_id: Mapped[str] = mapped_column(ForeignKey("vehicles.id"))
    channel: Mapped[CampaignChannel] = mapped_column(
        Enum(CampaignChannel), default=CampaignChannel.facebook_marketplace
    )
    status: Mapped[CampaignStatus] = mapped_column(Enum(CampaignStatus), default=CampaignStatus.draft)
    listing_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    vehicle: Mapped[Vehicle] = relationship(back_populates="campaigns")
    leads: Mapped[list["Lead"]] = relationship(back_populates="campaign")


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    vehicle_id: Mapped[str | None] = mapped_column(ForeignKey("vehicles.id"), nullable=True)
    campaign_id: Mapped[str | None] = mapped_column(ForeignKey("campaigns.id"), nullable=True)
    call_status: Mapped[CallStatus] = mapped_column(Enum(CallStatus), default=CallStatus.idle)
    call_transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    stage: Mapped[LeadStage] = mapped_column(Enum(LeadStage), default=LeadStage.new)
    interest_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    intent_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    budget: Mapped[int | None] = mapped_column(Integer, nullable=True)
    timeline: Mapped[str | None] = mapped_column(String(50), nullable=True)
    inbound_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    conversation_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_action: Mapped[str | None] = mapped_column(String(200), nullable=True)
    next_action: Mapped[str | None] = mapped_column(String(200), nullable=True)
    call_attempts: Mapped[int] = mapped_column(Integer, default=0)
    elevenlabs_conversation_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    vehicle: Mapped[Vehicle | None] = relationship(back_populates="leads")
    campaign: Mapped["Campaign | None"] = relationship(back_populates="leads")
    activities: Mapped[list["Activity"]] = relationship(back_populates="lead", order_by="Activity.created_at")
    appointments: Mapped[list["Appointment"]] = relationship(back_populates="lead")
    messages: Mapped[list["Message"]] = relationship(back_populates="lead", order_by="Message.created_at")


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    lead_id: Mapped[str] = mapped_column(ForeignKey("leads.id"))
    sender: Mapped[MessageSender] = mapped_column(Enum(MessageSender))
    content: Mapped[str] = mapped_column(Text)
    message_type: Mapped[MessageType] = mapped_column(Enum(MessageType), default=MessageType.text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    lead: Mapped[Lead] = relationship(back_populates="messages")


class Appointment(Base):
    __tablename__ = "appointments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    lead_id: Mapped[str] = mapped_column(ForeignKey("leads.id"))
    vehicle_id: Mapped[str | None] = mapped_column(ForeignKey("vehicles.id"), nullable=True)
    type: Mapped[AppointmentType] = mapped_column(Enum(AppointmentType))
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[AppointmentStatus] = mapped_column(Enum(AppointmentStatus), default=AppointmentStatus.confirmed)
    calendar_event_id: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    lead: Mapped[Lead] = relationship(back_populates="appointments")
    vehicle: Mapped[Vehicle | None] = relationship(back_populates="appointments")


class Activity(Base):
    __tablename__ = "activities"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    lead_id: Mapped[str] = mapped_column(ForeignKey("leads.id"))
    agent: Mapped[str] = mapped_column(String(100))
    action: Mapped[str] = mapped_column(String(100))
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    lead: Mapped[Lead] = relationship(back_populates="activities")
