"""
Analytics Tool
~~~~~~~~~~~~~~
Pull email campaign performance data from Klaviyo.
Used by the strategy brain and self-learning loop.

Usage:
    python tools/analytics.py summary --days 30
    python tools/analytics.py campaign --id CMP123
"""

import argparse
import json
from datetime import datetime, timedelta

from klaviyo_client import KlaviyoClient


def get_client() -> KlaviyoClient:
    return KlaviyoClient()


def get_campaign_metrics(campaign_id: str) -> dict:
    """Get performance metrics for a specific campaign."""
    client = get_client()

    # Get campaign details
    campaign = client.get(f"campaigns/{campaign_id}")
    attrs = campaign["data"]["attributes"]

    # Get campaign message metrics
    # Klaviyo uses the metrics/query endpoint for detailed stats
    metrics = query_campaign_metrics(client, campaign_id)

    return {
        "campaign_id": campaign_id,
        "name": attrs.get("name", "Unknown"),
        "status": attrs.get("status", "Unknown"),
        "metrics": metrics,
    }


def query_campaign_metrics(client: KlaviyoClient, campaign_id: str) -> dict:
    """Query metric aggregates for a campaign."""
    # Use the reporting API to get campaign stats
    payload = {
        "data": {
            "type": "campaign-values-report",
            "attributes": {
                "statistics": [
                    "opens",
                    "unique_opens",
                    "clicks",
                    "unique_clicks",
                    "recipients",
                    "bounces",
                    "unsubscribes",
                    "revenue",
                ],
                "timeframe": {"key": "last_365_days"},
                "filter": f'equals(campaign_id,"{campaign_id}")',
            },
        }
    }

    try:
        result = client.post("campaign-values-reports", payload)
        return result.get("data", {}).get("attributes", {}).get("results", [])
    except Exception as e:
        print(f"Warning: Could not fetch metrics for {campaign_id}: {e}")
        return {}


def get_performance_summary(days: int = 30) -> dict:
    """Get a summary of campaign performance over the last N days."""
    client = get_client()

    # List recent campaigns
    cutoff = (datetime.now() - timedelta(days=days)).isoformat() + "Z"
    params = {
        "page[size]": 50,
        "sort": "-created",
        "filter": f'greater-than(created,{cutoff})',
    }

    result = client.get("campaigns", params=params)
    campaigns = result.get("data", [])

    summary = {
        "period_days": days,
        "total_campaigns": len(campaigns),
        "campaigns": [],
    }

    for c in campaigns:
        campaign_id = c["id"]
        attrs = c["attributes"]
        metrics = query_campaign_metrics(client, campaign_id)

        campaign_data = {
            "id": campaign_id,
            "name": attrs.get("name", "Unknown"),
            "status": attrs.get("status", "Unknown"),
            "created": attrs.get("created", "Unknown"),
            "metrics": metrics,
        }
        summary["campaigns"].append(campaign_data)

    return summary


def get_top_performers(days: int = 30, metric: str = "unique_clicks", limit: int = 5) -> list[dict]:
    """Get top-performing campaigns by a specific metric."""
    summary = get_performance_summary(days)

    # Sort by the specified metric
    scored = []
    for c in summary["campaigns"]:
        metrics = c.get("metrics", {})
        score = 0
        if isinstance(metrics, list):
            for m in metrics:
                if m.get("statistic") == metric:
                    score = m.get("value", 0)
                    break
        scored.append({**c, "score": score})

    scored.sort(key=lambda x: x["score"], reverse=True)
    return scored[:limit]


def calculate_rates(recipients: int, opens: int, clicks: int) -> dict:
    """Calculate open rate and click rate."""
    if recipients == 0:
        return {"open_rate": 0, "click_rate": 0, "click_to_open_rate": 0}

    open_rate = (opens / recipients) * 100
    click_rate = (clicks / recipients) * 100
    cto_rate = (clicks / opens * 100) if opens > 0 else 0

    return {
        "open_rate": round(open_rate, 2),
        "click_rate": round(click_rate, 2),
        "click_to_open_rate": round(cto_rate, 2),
    }


# ── CLI ────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Klaviyo Analytics")
    sub = parser.add_subparsers(dest="action", required=True)

    # summary
    p_summary = sub.add_parser("summary")
    p_summary.add_argument("--days", type=int, default=30)

    # campaign
    p_campaign = sub.add_parser("campaign")
    p_campaign.add_argument("--id", required=True)

    # top
    p_top = sub.add_parser("top")
    p_top.add_argument("--days", type=int, default=30)
    p_top.add_argument("--metric", default="unique_clicks")
    p_top.add_argument("--limit", type=int, default=5)

    args = parser.parse_args()

    if args.action == "summary":
        result = get_performance_summary(args.days)
        print(json.dumps(result, indent=2))

    elif args.action == "campaign":
        result = get_campaign_metrics(args.id)
        print(json.dumps(result, indent=2))

    elif args.action == "top":
        result = get_top_performers(args.days, args.metric, args.limit)
        print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
