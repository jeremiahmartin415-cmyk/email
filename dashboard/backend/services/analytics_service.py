"""
Analytics Service — Performance Data
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Provides campaign performance data for the dashboard and strategy engine.
"""

import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent.parent.parent.parent / "tools"
sys.path.insert(0, str(TOOLS_DIR))

from analytics import get_performance_summary, get_top_performers, get_campaign_metrics


class AnalyticsService:
    def __init__(self):
        pass

    async def get_summary(self, days: int = 30) -> dict:
        """Get performance summary for the last N days."""
        return get_performance_summary(days)

    async def get_campaign_detail(self, campaign_id: str) -> dict:
        """Get detailed metrics for a specific campaign."""
        return get_campaign_metrics(campaign_id)

    async def get_top_campaigns(
        self, days: int = 30, metric: str = "unique_clicks", limit: int = 5
    ) -> list[dict]:
        """Get top-performing campaigns."""
        return get_top_performers(days, metric, limit)

    async def get_summary_text(self, days: int = 30) -> str:
        """Get a plain-text summary for injecting into chat context."""
        summary = get_performance_summary(days)
        lines = [
            f"Performance Summary (last {days} days):",
            f"Total campaigns: {summary['total_campaigns']}",
            "",
        ]

        for c in summary.get("campaigns", [])[:10]:
            lines.append(f"  - {c['name']} ({c['status']})")

        return "\n".join(lines)
