import hashlib
import hmac
import json

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from agent.pipeline import LeadPipelineOrchestrator
from backend.app.db.models import Lead, LeadStage
from backend.app.db.session import SessionLocal, get_db
from backend.app.schemas import InjectLeadRequest, InjectLeadResponse, LeadStage as LeadStageSchema
from backend.app.services.crm import CRMService

router = APIRouter(prefix="/api", tags=["demo"])


async def _enqueue_pipeline(lead_id: str) -> None:
    orchestrator = LeadPipelineOrchestrator(SessionLocal)
    try:
        await orchestrator.enqueue_start(lead_id)
    except Exception:
        await orchestrator.run_pipeline(lead_id)


@router.post("/demo/inject-lead", response_model=InjectLeadResponse, status_code=201)
async def inject_lead(payload: InjectLeadRequest, db: Session = Depends(get_db)):
    crm = CRMService(db)
    vehicle_id = payload.vehicle_id
    if not vehicle_id:
        default_vehicle = crm.get_default_vehicle()
        vehicle_id = default_vehicle.id if default_vehicle else None

    lead = Lead(
        phone=payload.phone,
        name=payload.name,
        vehicle_id=vehicle_id,
        inbound_message=payload.message,
        stage=LeadStage.new,
        next_action="qualify",
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)

    crm.log_activity(lead.id, "LeadMonitorAgent", "lead_captured", payload.message)
    crm.log_activity(lead.id, "ListingAgent", "skipped", "Deferred — demo inject mode")

    await _enqueue_pipeline(lead.id)

    return InjectLeadResponse(
        lead_id=lead.id,
        stage=LeadStageSchema(lead.stage.value),
        message="Lead injected and pipeline started",
    )


webhooks_router = APIRouter(prefix="/api/webhooks", tags=["webhooks"])


@webhooks_router.post("/elevenlabs")
async def elevenlabs_webhook(request: Request):
    body = await request.body()
    orchestrator = LeadPipelineOrchestrator(SessionLocal)

    from backend.app.config import get_settings

    settings = get_settings()
    signature = request.headers.get("elevenlabs-signature")
    if settings.elevenlabs_webhook_secret and signature:
        expected = hmac.new(
            settings.elevenlabs_webhook_secret.encode(),
            body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(signature, expected):
            raise HTTPException(status_code=401, detail="Invalid webhook signature")

    payload = json.loads(body)
    event_type = payload.get("type") or payload.get("event_type")

    if event_type == "call_initiation_failure":
        conversation_id = payload.get("data", {}).get("conversation_id")
        await orchestrator.on_call_failed(conversation_id, payload.get("data", {}).get("reason", "unknown"))
        return {"ok": True}

    if event_type in ("post_call_transcription", "conversation.completed"):
        data = payload.get("data", payload)
        conversation_id = data.get("conversation_id")
        transcript = data.get("transcript") or data.get("analysis", {}).get("transcript") or ""
        if isinstance(transcript, list):
            transcript = "\n".join(
                f"{t.get('role', 'unknown')}: {t.get('message', t.get('text', ''))}" for t in transcript
            )
        await orchestrator.on_call_completed(conversation_id, transcript)
        return {"ok": True}

    return {"ok": True, "ignored": event_type}
