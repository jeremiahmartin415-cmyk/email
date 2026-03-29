"""
Analytics Routes — Performance Dashboards
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Endpoints for campaign performance data.
"""

from fastapi import APIRouter, Query

from ..services.analytics_service import AnalyticsService
from ..services.campaign_service import CampaignService

router = APIRouter()

analytics_service = AnalyticsService()
campaign_service = CampaignService()


@router.get("/summary")
async def get_summary(days: int = Query(default=30, ge=1, le=365)):
    """Get performance summary for the last N days."""
    return await analytics_service.get_summary(days)


@router.get("/top")
async def get_top_campaigns(
    days: int = Query(default=30, ge=1, le=365),
    metric: str = Query(default="unique_clicks"),
    limit: int = Query(default=5, ge=1, le=20),
):
    """Get top-performing campaigns."""
    return await analytics_service.get_top_campaigns(days, metric, limit)


@router.get("/campaign/{campaign_id}")
async def get_campaign_detail(campaign_id: str):
    """Get detailed metrics for a specific campaign."""
    return await analytics_service.get_campaign_detail(campaign_id)


@router.get("/archive")
async def get_campaign_archive(limit: int = Query(default=20, ge=1, le=100)):
    """Get the local campaign archive."""
    return await campaign_service.list_campaigns(limit)
