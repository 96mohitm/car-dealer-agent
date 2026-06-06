from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql+psycopg://localhost/autobdc"
    redis_url: str = "redis://localhost:6379"
    dealership_name: str = "AutoBDC Motors"

    openai_api_key: str = ""
    anthropic_api_key: str = ""

    elevenlabs_api_key: str = ""
    elevenlabs_agent_id: str = ""
    elevenlabs_phone_number_id: str = ""
    elevenlabs_webhook_secret: str = ""
    elevenlabs_provider: str = "twilio"

    google_calendar_credentials: str = ""
    demo_mode_short_retries: bool = True
    demo_live_mode: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
