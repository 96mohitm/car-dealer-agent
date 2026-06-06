#!/usr/bin/env python3
"""Seed a rich demo showroom: 50 vehicles, campaigns, ~2500 leads, activities, appointments."""

from __future__ import annotations

import argparse
import random
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import func

from backend.app.db.models import (
    Activity,
    Appointment,
    AppointmentStatus,
    AppointmentType,
    CallStatus,
    Campaign,
    CampaignChannel,
    CampaignStatus,
    Lead,
    LeadStage,
    Message,
    MessageSender,
    MessageType,
    Vehicle,
    VehicleStatus,
)
from backend.app.db.session import SessionLocal

FIRST_NAMES = [
    "Rahul", "Priya", "Amit", "Sneha", "Vikram", "Ananya", "Rohan", "Kavya", "Arjun", "Meera",
    "Sanjay", "Divya", "Karan", "Neha", "Aditya", "Pooja", "Manish", "Shreya", "Nikhil", "Isha",
    "Deepak", "Tanvi", "Varun", "Ritu", "Gaurav", "Anjali", "Harsh", "Swati", "Yash", "Nidhi",
]
LAST_NAMES = [
    "Sharma", "Patel", "Singh", "Kumar", "Reddy", "Gupta", "Mehta", "Iyer", "Nair", "Joshi",
    "Kapoor", "Malhotra", "Chopra", "Desai", "Verma", "Rao", "Pillai", "Bhat", "Saxena", "Agarwal",
]
CAR_PHOTOS = [
    "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&h=500&fit=crop",
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&h=500&fit=crop",
    "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800&h=500&fit=crop",
    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&h=500&fit=crop",
    "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&h=500&fit=crop",
    "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&h=500&fit=crop",
    "https://images.unsplash.com/photo-1619767886555-ef0697847c74?w=800&h=500&fit=crop",
    "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=500&fit=crop",
]
CATALOG = [
    ("Hyundai", "Creta", 2022, 1199000),
    ("Hyundai", "Venue", 2023, 899000),
    ("Hyundai", "i20", 2022, 749000),
    ("Hyundai", "Verna", 2023, 1099000),
    ("Hyundai", "Alcazar", 2022, 1699000),
    ("Maruti", "Swift", 2022, 649000),
    ("Maruti", "Baleno", 2023, 749000),
    ("Maruti", "Brezza", 2023, 999000),
    ("Maruti", "Ertiga", 2022, 949000),
    ("Maruti", "Grand Vitara", 2023, 1299000),
    ("Tata", "Nexon", 2023, 899000),
    ("Tata", "Harrier", 2022, 1499000),
    ("Tata", "Punch", 2023, 699000),
    ("Tata", "Safari", 2023, 1699000),
    ("Tata", "Altroz", 2022, 749000),
    ("Mahindra", "XUV700", 2023, 1899000),
    ("Mahindra", "Scorpio-N", 2023, 1399000),
    ("Mahindra", "Thar", 2022, 1299000),
    ("Mahindra", "XUV300", 2022, 899000),
    ("Mahindra", "Bolero", 2021, 999000),
    ("Kia", "Seltos", 2023, 1299000),
    ("Kia", "Sonet", 2022, 899000),
    ("Kia", "Carens", 2023, 1199000),
    ("Kia", "EV6", 2023, 5999000),
    ("Honda", "City", 2022, 1199000),
    ("Honda", "Amaze", 2023, 799000),
    ("Honda", "Elevate", 2024, 1299000),
    ("Toyota", "Innova Crysta", 2022, 1899000),
    ("Toyota", "Fortuner", 2023, 3499000),
    ("Toyota", "Glanza", 2023, 849000),
    ("Skoda", "Kushaq", 2023, 1099000),
    ("Skoda", "Slavia", 2022, 999000),
    ("Volkswagen", "Taigun", 2023, 1149000),
    ("Volkswagen", "Virtus", 2023, 1099000),
    ("MG", "Hector", 2023, 1499000),
    ("MG", "Astor", 2022, 999000),
    ("MG", "ZS EV", 2023, 2199000),
    ("Jeep", "Compass", 2022, 2499000),
    ("Jeep", "Meridian", 2023, 3299000),
    ("BMW", "X1", 2022, 4299000),
    ("BMW", "3 Series", 2021, 4599000),
    ("Mercedes-Benz", "C-Class", 2022, 5499000),
    ("Mercedes-Benz", "GLA", 2023, 4699000),
    ("Audi", "Q3", 2022, 4299000),
    ("Audi", "A4", 2021, 4499000),
    ("Renault", "Kiger", 2023, 699000),
    ("Renault", "Triber", 2022, 749000),
    ("Nissan", "Magnite", 2023, 799000),
    ("Citroen", "C3", 2023, 649000),
    ("Citroen", "C5 Aircross", 2022, 2999000),
]
STAGE_COUNTS: dict[LeadStage, int] = {
    LeadStage.new: 420,
    LeadStage.contacted: 500,
    LeadStage.qualified: 580,
    LeadStage.appointment_scheduled: 450,
    LeadStage.completed: 350,
    LeadStage.lost: 200,
}
AGENTS = [
    ("ListingAgent", "listing_published"),
    ("LeadMonitorAgent", "lead_captured"),
    ("EngagementAgent", "message_sent"),
    ("QualificationAgent", "lead_qualified"),
    ("CallAgent", "call_started"),
    ("CallAgent", "call_completed"),
    ("AppointmentAgent", "appointment_booked"),
    ("CalendarAgent", "calendar_synced"),
    ("CRMAgent", "stage_updated"),
]
INBOUND_MESSAGES = [
    "Is this still available?",
    "What's the best price you can offer?",
    "Can I schedule a test drive this weekend?",
    "Is the car single owner?",
    "What's the mileage on this?",
    "Do you offer finance options?",
    "I'm interested — can we talk on call?",
]


def _rand_ts(days_back: int = 14, hours_back: int = 0) -> datetime:
    now = datetime.now(UTC)
    delta = timedelta(
        days=random.randint(0, days_back),
        hours=random.randint(0, 23),
        minutes=random.randint(0, 59),
    )
    return now - delta - timedelta(hours=hours_back)


def _phone() -> str:
    return f"+919{random.randint(100000000, 999999999)}"


def _name() -> str:
    return f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"


def clear_demo_data(db) -> None:
    db.query(Message).delete()
    db.query(Activity).delete()
    db.query(Appointment).delete()
    db.query(Lead).delete()
    db.query(Campaign).delete()
    db.query(Vehicle).delete()
    db.commit()


def seed_demo_data(db, *, force: bool = False) -> None:
    count = db.query(func.count(Vehicle.id)).scalar() or 0
    if count >= 50 and not force:
        print(f"Demo data already present ({count} vehicles). Use --force to reseed.")
        return

    if force and count > 0:
        print("Clearing existing data…")
        clear_demo_data(db)

    rng = random.Random(42)
    random.seed(42)

    now = datetime.now(UTC)
    vehicle_rows: list[dict] = []
    campaign_rows: list[dict] = []
    vehicle_ids: list[str] = []
    campaign_ids: list[str] = []

    for idx, (make, model, year, price) in enumerate(CATALOG):
        vid = str(uuid.uuid4())
        cid = str(uuid.uuid4())
        vehicle_ids.append(vid)
        campaign_ids.append(cid)
        listing = f"fb_{cid[:8]}"
        if idx < 38:
            status = CampaignStatus.active
        elif idx < 47:
            status = CampaignStatus.completed
        else:
            status = CampaignStatus.draft

        vehicle_rows.append(
            {
                "id": vid,
                "make": make,
                "model": model,
                "year": year,
                "price": price,
                "status": VehicleStatus.available,
                "images": [CAR_PHOTOS[idx % len(CAR_PHOTOS)]],
                "marketplace_listing_id": listing if status != CampaignStatus.draft else None,
            }
        )
        campaign_rows.append(
            {
                "id": cid,
                "name": f"{year} {make} {model} — Facebook Marketplace",
                "vehicle_id": vid,
                "channel": CampaignChannel.facebook_marketplace,
                "status": status,
                "listing_id": listing if status != CampaignStatus.draft else None,
                "created_at": now - timedelta(days=rng.randint(1, 21)),
            }
        )

    db.bulk_insert_mappings(Vehicle, vehicle_rows)
    db.bulk_insert_mappings(Campaign, campaign_rows)
    db.commit()
    print(f"Seeded {len(vehicle_rows)} vehicles and {len(campaign_rows)} campaigns")

    lead_rows: list[dict] = []
    lead_ids_by_stage: dict[LeadStage, list[str]] = {s: [] for s in STAGE_COUNTS}
    active_campaign_ids = [c["id"] for c in campaign_rows if c["status"] == CampaignStatus.active]

    for stage, total in STAGE_COUNTS.items():
        for _ in range(total):
            lid = str(uuid.uuid4())
            lead_ids_by_stage[stage].append(lid)
            vid = rng.choice(vehicle_ids)
            cid = rng.choice(active_campaign_ids) if active_campaign_ids else rng.choice(campaign_ids)
            created = _rand_ts(14)
            updated = created + timedelta(hours=rng.randint(1, 72))

            call_status = CallStatus.idle
            call_attempts = 0
            if stage == LeadStage.contacted:
                roll = rng.random()
                if roll < 0.12:
                    call_status = CallStatus.in_progress
                    call_attempts = 1
                elif roll < 0.22:
                    call_status = CallStatus.ringing
                    call_attempts = 1
            elif stage in (LeadStage.qualified, LeadStage.appointment_scheduled):
                call_status = CallStatus.completed
                call_attempts = rng.randint(1, 2)
            elif stage == LeadStage.lost:
                call_attempts = rng.randint(1, 3)

            interest = round(rng.uniform(0.45, 0.98), 2)
            intent = round(rng.uniform(0.4, 0.95), 2)

            lead_rows.append(
                {
                    "id": lid,
                    "phone": _phone(),
                    "name": _name(),
                    "vehicle_id": vid,
                    "campaign_id": cid,
                    "call_status": call_status,
                    "call_transcript": "Agent: Thanks for your interest. Customer: I'd like to visit this weekend."
                    if call_status == CallStatus.completed
                    else None,
                    "stage": stage,
                    "interest_score": interest,
                    "intent_score": intent,
                    "budget": rng.randint(500000, 3500000),
                    "timeline": rng.choice(["this week", "2 weeks", "this month", "flexible"]),
                    "inbound_message": rng.choice(INBOUND_MESSAGES),
                    "conversation_summary": "Buyer asked about price and availability.",
                    "last_action": "EngagementAgent:message_sent",
                    "next_action": "CallAgent:place_call" if stage == LeadStage.contacted else None,
                    "call_attempts": call_attempts,
                    "created_at": created,
                    "updated_at": updated,
                }
            )

    for batch_start in range(0, len(lead_rows), 500):
        db.bulk_insert_mappings(Lead, lead_rows[batch_start : batch_start + 500])
        db.commit()
    print(f"Seeded {len(lead_rows)} leads")

    activity_rows: list[dict] = []
    all_lead_ids = [r["id"] for r in lead_rows]
    for lid in rng.sample(all_lead_ids, min(800, len(all_lead_ids))):
        agent, action = rng.choice(AGENTS)
        activity_rows.append(
            {
                "id": str(uuid.uuid4()),
                "lead_id": lid,
                "agent": agent,
                "action": action,
                "detail": "Automated pipeline step",
                "created_at": now - timedelta(minutes=rng.randint(1, 180)),
            }
        )
    for batch_start in range(0, len(activity_rows), 500):
        db.bulk_insert_mappings(Activity, activity_rows[batch_start : batch_start + 500])
        db.commit()
    print(f"Seeded {len(activity_rows)} activities")

    appointment_rows: list[dict] = []
    sched_stages = lead_ids_by_stage[LeadStage.appointment_scheduled] + lead_ids_by_stage[LeadStage.completed]
    lead_lookup = {r["id"]: r for r in lead_rows}
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_slots = [10, 11, 12, 14, 15, 16, 17]
    today_leads = rng.sample(sched_stages, min(len(today_slots), len(sched_stages)))

    for idx, lid in enumerate(sched_stages):
        lead = lead_lookup[lid]
        if lid in today_leads:
            slot = today_slots[today_leads.index(lid)]
            scheduled = today.replace(hour=slot, minute=rng.choice([0, 30]))
        else:
            scheduled = today.replace(hour=10, minute=0, second=0, microsecond=0) + timedelta(
                days=rng.randint(1, 14),
                hours=rng.choice([0, 2, 4]),
            )
        appointment_rows.append(
            {
                "id": str(uuid.uuid4()),
                "lead_id": lid,
                "vehicle_id": lead["vehicle_id"],
                "type": rng.choice([AppointmentType.showroom, AppointmentType.home_visit]),
                "scheduled_at": scheduled,
                "status": AppointmentStatus.confirmed,
                "calendar_event_id": f"cal_{lid[:8]}",
                "created_at": lead["created_at"] + timedelta(hours=2),
            }
        )
    db.bulk_insert_mappings(Appointment, appointment_rows)
    db.commit()
    print(f"Seeded {len(appointment_rows)} appointments")

    message_rows: list[dict] = []
    featured = (
        lead_ids_by_stage[LeadStage.contacted][:40]
        + lead_ids_by_stage[LeadStage.qualified][:30]
        + lead_ids_by_stage[LeadStage.appointment_scheduled][:20]
    )
    chat_lines = [
        ("lead", "Hi, is this car still available?"),
        ("agent", "Yes! It's in excellent condition. Would you like to schedule a visit?"),
        ("lead", "What's the on-road price?"),
        ("agent", "I'll share the best offer on call. Can I reach you at this number?"),
        ("lead", "Sure, call me in the evening."),
    ]
    for lid in featured:
        base = now - timedelta(minutes=rng.randint(5, 120))
        for i, (sender, content) in enumerate(chat_lines):
            message_rows.append(
                {
                    "id": str(uuid.uuid4()),
                    "lead_id": lid,
                    "sender": MessageSender.lead if sender == "lead" else MessageSender.agent,
                    "content": content,
                    "message_type": MessageType.text,
                    "created_at": base + timedelta(minutes=i * 2),
                }
            )
    db.bulk_insert_mappings(Message, message_rows)
    db.commit()
    print(f"Seeded {len(message_rows)} messages for inbox threads")
    print("Demo seed complete. Start API with DEMO_LIVE_MODE=true for live ticker.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed AutoBDC demo showroom data")
    parser.add_argument("--force", action="store_true", help="Clear and reseed all demo data")
    args = parser.parse_args()

    db = SessionLocal()
    try:
        seed_demo_data(db, force=args.force)
    finally:
        db.close()


if __name__ == "__main__":
    main()
