"""
Dashboard Server — Main Entry Point
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
FastAPI server with scheduler integration.

Usage:
    uvicorn dashboard.backend.main:app --reload --port 8000
    # or
    python -m dashboard.backend.main
"""

import logging
from contextlib import asynccontextmanager
from datetime import datetime

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import config
from .routes.analytics_routes import router as analytics_router
from .routes.chat_routes import router as chat_router
from .routes.strategy_routes import router as strategy_router

logger = logging.getLogger(__name__)

# ── Scheduler Setup ────────────────────────────────────

scheduler = AsyncIOScheduler(timezone=config.SCHEDULER_TIMEZONE)


async def daily_batch():
    """Run the daily email generation + scheduling batch."""
    from .services.draft_service import DraftService

    logger.info("Running daily batch at %s", datetime.now().isoformat())
    service = DraftService()
    try:
        result = await service.run_daily_batch()
        logger.info("Daily batch complete: %s", result)
    except Exception as e:
        logger.error("Daily batch failed: %s", e, exc_info=True)


async def check_missed_batch():
    """If the server starts after batch time, run the batch now."""
    if not config.SCHEDULER_ENABLED:
        return

    # Simple check: compare current time to batch time
    batch_hour, batch_minute = map(int, config.SCHEDULER_BATCH_TIME.split(":"))
    now = datetime.now()
    batch_today = now.replace(hour=batch_hour, minute=batch_minute, second=0)

    if now > batch_today:
        # Check if batch already ran today (would need a state file in production)
        logger.info("Server started after batch time. Running catch-up batch.")
        await daily_batch()


# ── App Lifecycle ──────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    if config.SCHEDULER_ENABLED:
        hour, minute = config.SCHEDULER_BATCH_TIME.split(":")
        scheduler.add_job(
            daily_batch,
            CronTrigger(hour=int(hour), minute=int(minute)),
            id="daily_batch",
            replace_existing=True,
        )
        scheduler.start()
        logger.info(
            "Scheduler started. Daily batch at %s %s",
            config.SCHEDULER_BATCH_TIME,
            config.SCHEDULER_TIMEZONE,
        )
        await check_missed_batch()

    yield

    # Shutdown
    if config.SCHEDULER_ENABLED:
        scheduler.shutdown()
        logger.info("Scheduler shut down.")


# ── FastAPI App ────────────────────────────────────────

app = FastAPI(
    title="AI Email Agent Dashboard",
    description="Monitor, chat with, and control your AI email marketing agent.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow the Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ─────────────────────────────────────────────

app.include_router(chat_router, prefix="/api/chat", tags=["Chat"])
app.include_router(strategy_router, prefix="/api/strategy", tags=["Strategy"])
app.include_router(analytics_router, prefix="/api/analytics", tags=["Analytics"])


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "scheduler_enabled": config.SCHEDULER_ENABLED,
        "draft_only": config.SCHEDULER_DRAFT_ONLY,
    }


# ── Direct Run ─────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    logging.basicConfig(level=logging.INFO)
    uvicorn.run(
        "dashboard.backend.main:app",
        host=config.DASHBOARD_HOST,
        port=config.DASHBOARD_PORT,
        reload=True,
    )
