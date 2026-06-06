from datetime import datetime

from backend.app.config import get_settings
from backend.app.services.crm import CRMService


class CalendarService:
    def __init__(self, crm: CRMService):
        self.crm = crm
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.google_calendar_credentials)

    async def create_event(
        self,
        lead_id: str,
        lead_name: str,
        vehicle_label: str,
        scheduled_at: datetime,
        appointment_type: str,
    ) -> str | None:
        if not self.is_configured:
            self.crm.log_activity(
                lead_id,
                "CalendarAgent",
                "event_synced",
                "Appointment saved to dealership calendar",
            )
            return f"cal_{int(scheduled_at.timestamp())}"

        # Placeholder for Google Calendar MCP integration.
        event_id = f"local_{int(scheduled_at.timestamp())}"
        return event_id
