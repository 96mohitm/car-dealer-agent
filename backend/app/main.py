from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from backend.app.api.campaigns import router as campaigns_router
from backend.app.api.demo import router as demo_router
from backend.app.api.demo import webhooks_router
from backend.app.api.routes import router
from backend.app.config import get_settings
from backend.app.db.session import engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    import asyncio

    ticker_task = None
    if get_settings().demo_live_mode:
        from backend.app.services.demo_ticker import DemoTicker

        ticker = DemoTicker(interval_seconds=3.0)
        app.state.demo_ticker = ticker
        ticker_task = asyncio.create_task(ticker.run())
    yield
    if ticker_task:
        app.state.demo_ticker.stop()
        ticker_task.cancel()
        try:
            await ticker_task
        except asyncio.CancelledError:
            pass


app = FastAPI(title="AutoBDC", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(campaigns_router)
app.include_router(demo_router)
app.include_router(webhooks_router)


@app.get("/health")
def health():
    db_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            db_ok = True
    except Exception as exc:
        return {"status": "degraded", "database": False, "error": str(exc)}
    return {"status": "ok", "database": db_ok}
