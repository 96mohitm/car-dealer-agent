import re
from datetime import UTC, datetime, timedelta

from pydantic import BaseModel, Field

from backend.app.db.models import AppointmentType, Lead
from backend.app.services.crm import CRMService


class QualificationResult(BaseModel):
    budget: int | None = None
    timeline: str | None = None
    interest_score: float = Field(default=0.7, ge=0, le=1)
    intent_score: float = Field(default=0.7, ge=0, le=1)
    summary: str = ""


async def qualify_lead(lead: Lead, crm: CRMService) -> QualificationResult:
    message = (lead.inbound_message or "").lower()
    budget = None
    timeline = None

    budget_match = re.search(r"(\d[\d,]{5,})", message.replace(",", ""))
    if budget_match:
        budget = int(budget_match.group(1))

    if "tomorrow" in message or "this week" in message:
        timeline = "this_week"
    elif "month" in message:
        timeline = "this_month"
    else:
        timeline = "exploring"

    interest_score = 0.85 if any(word in message for word in ("available", "interested", "see", "visit")) else 0.6
    intent_score = 0.9 if timeline == "this_week" else 0.75

    summary = (
        f"Inbound: {lead.inbound_message}. "
        f"Estimated budget={budget or 'unknown'}, timeline={timeline}, "
        f"interest={interest_score:.2f}, intent={intent_score:.2f}."
    )

    return QualificationResult(
        budget=budget or (lead.vehicle.price if lead.vehicle else None),
        timeline=timeline,
        interest_score=interest_score,
        intent_score=intent_score,
        summary=summary,
    )
