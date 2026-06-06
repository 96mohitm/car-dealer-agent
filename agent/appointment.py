import re
from datetime import UTC, datetime, timedelta

from pydantic import BaseModel, Field

from backend.app.db.models import AppointmentType, Lead


class AppointmentExtraction(BaseModel):
    confirmed: bool = False
    appointment_type: AppointmentType = AppointmentType.showroom
    scheduled_at: datetime = Field(default_factory=lambda: datetime.now(UTC) + timedelta(days=1))
    summary: str = ""


def extract_appointment_from_transcript(transcript: str, lead: Lead) -> AppointmentExtraction:
    text = transcript.lower()

    if any(phrase in text for phrase in ("not interested", "no thanks", "don't call")):
        return AppointmentExtraction(confirmed=False, summary="Customer declined")

    appointment_type = AppointmentType.home_visit if "home" in text else AppointmentType.showroom

    iso_match = re.search(r"(\d{4}-\d{2}-\d{2}t\d{2}:\d{2}:\d{2}z?)", text, re.IGNORECASE)
    if iso_match:
        scheduled_at = datetime.fromisoformat(iso_match.group(1).replace("z", "+00:00"))
    elif "tomorrow" in text and "10" in text:
        scheduled_at = (datetime.now(UTC) + timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0)
    else:
        scheduled_at = (datetime.now(UTC) + timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0)

    confirmed = any(
        phrase in text
        for phrase in ("works for me", "perfect", "booked", "appointment_confirmed", "see you", "yes")
    )

    return AppointmentExtraction(
        confirmed=confirmed,
        appointment_type=appointment_type,
        scheduled_at=scheduled_at,
        summary=f"Extracted {appointment_type.value} visit at {scheduled_at.isoformat()}",
    )
