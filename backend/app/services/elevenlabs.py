from datetime import UTC, datetime, timedelta

import httpx

from backend.app.config import get_settings
from backend.app.db.models import Lead
from backend.app.services.crm import CRMService


class ElevenLabsService:
    def __init__(self, crm: CRMService):
        self.crm = crm
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return bool(
            self.settings.elevenlabs_api_key
            and self.settings.elevenlabs_agent_id
            and self.settings.elevenlabs_phone_number_id
        )

    async def initiate_call(self, lead: Lead) -> str | None:
        if not self.is_configured:
            return None

        vehicle_label = "vehicle"
        if lead.vehicle:
            vehicle_label = f"{lead.vehicle.year} {lead.vehicle.make} {lead.vehicle.model}"

        provider = self.settings.elevenlabs_provider.lower()
        if provider == "exotel":
            url = "https://api.elevenlabs.io/v1/convai/exotel/outbound-call"
        else:
            url = "https://api.elevenlabs.io/v1/convai/twilio/outbound-call"

        payload = {
            "agent_id": self.settings.elevenlabs_agent_id,
            "agent_phone_number_id": self.settings.elevenlabs_phone_number_id,
            "to_number": lead.phone,
            "conversation_initiation_client_data": {
                "dynamic_variables": {
                    "lead_name": lead.name or "there",
                    "vehicle_description": vehicle_label,
                    "dealership_name": self.settings.dealership_name,
                }
            },
        }

        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                url,
                headers={"xi-api-key": self.settings.elevenlabs_api_key, "Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            return data.get("conversation_id")

    def mock_transcript(self, lead: Lead) -> str:
        vehicle_label = "the vehicle"
        if lead.vehicle:
            vehicle_label = f"the {lead.vehicle.year} {lead.vehicle.make} {lead.vehicle.model}"
        name = lead.name or "Customer"
        tomorrow = (datetime.now(UTC) + timedelta(days=1)).strftime("%Y-%m-%d")
        return (
            f"Agent: Hello {name}, this is Sarah from {self.settings.dealership_name}. "
            f"I noticed your interest in {vehicle_label}. Would you like to schedule a test drive?\n"
            f"Customer: Yes, I am interested. Can I visit the showroom tomorrow at 10 AM?\n"
            f"Agent: Perfect, I have booked your showroom visit for tomorrow at 10 AM.\n"
            f"Customer: That works for me.\n"
            f"[appointment_confirmed: showroom {tomorrow}T10:00:00Z]"
        )
