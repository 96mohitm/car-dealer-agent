from arq import create_pool
from arq.connections import RedisSettings

from backend.app.services.campaign_simulation import CampaignSimulationService
from agent.pipeline import LeadPipelineOrchestrator
from backend.app.config import get_settings

_redis_pool = None


async def get_redis_pool():
    global _redis_pool
    if _redis_pool is None:
        settings = get_settings()
        _redis_pool = await create_pool(RedisSettings.from_dsn(settings.redis_url))
    return _redis_pool


async def process_lead_pipeline(ctx, lead_id: str) -> None:
    orchestrator = LeadPipelineOrchestrator(ctx["session_factory"])
    await orchestrator.run_pipeline(lead_id)


async def run_campaign_simulation(ctx, campaign_id: str) -> None:
    db = ctx["session_factory"]()
    try:
        service = CampaignSimulationService(db)
        await service.run(campaign_id)
    finally:
        db.close()


async def startup(ctx):
    from backend.app.db.session import SessionLocal

    ctx["session_factory"] = SessionLocal


async def shutdown(ctx):
    pass


class WorkerSettings:
    functions = [process_lead_pipeline, run_campaign_simulation]
    on_startup = startup
    on_shutdown = shutdown
    redis_settings = RedisSettings.from_dsn(get_settings().redis_url)
