"""
Strategy Routes — Strategy Recommendations
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Endpoints for strategy recommendations, angle rotation status,
and the self-learning loop.
"""

from fastapi import APIRouter, HTTPException

from ..strategy.engine import StrategyEngine
from ..strategy.brain import StrategyBrain
from ..strategy.synthesizer import Synthesizer
from ..strategy.self_writer import SelfWriter
from ..strategy.creative_ledger import CreativeLedger
from ..services.analytics_service import AnalyticsService

router = APIRouter()

strategy_engine = StrategyEngine()
analytics_service = AnalyticsService()


@router.get("/recommendation")
async def get_recommendation():
    """Get the next recommended email (angle, product, format)."""
    return strategy_engine.get_recommendation()


@router.get("/angles")
async def get_angles():
    """Get all available angles with their cooldown status."""
    angles = strategy_engine.load_angles()
    evolved = strategy_engine.load_evolved_angles()
    return {"angles": angles, "evolved_angles": evolved}


@router.get("/memo")
async def get_strategy_memo():
    """Get the current strategy analysis memo."""
    brain = StrategyBrain()
    memo = brain.get_memo()
    if memo is None:
        return {"status": "no_memo", "message": "No strategy memo generated yet."}
    return memo


@router.post("/analyse")
async def run_analysis():
    """Trigger a strategy brain analysis."""
    brain = StrategyBrain()
    analytics = AnalyticsService()
    performance = await analytics.get_summary(days=30)
    memo = await brain.analyse(performance)
    return memo


@router.post("/learn")
async def run_self_learning():
    """Trigger a self-learning cycle."""
    writer = SelfWriter()
    result = await writer.learn()
    return result


@router.get("/freshness")
async def get_creative_freshness():
    """Get the creative element freshness report."""
    ledger = CreativeLedger()
    return ledger.get_freshness_report()


@router.get("/recent-sends")
async def get_recent_sends():
    """Get recent send history for rotation context."""
    return strategy_engine.get_recent_sends(limit=20)
