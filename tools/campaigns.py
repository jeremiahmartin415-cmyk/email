"""
Campaign Management Tool
~~~~~~~~~~~~~~~~~~~~~~~~
Create, schedule, list, and manage Klaviyo email campaigns.

Usage:
    python tools/campaigns.py create --name "My Campaign" --subject "Hello" --template-id TPL123 --segment-id SEG456
    python tools/campaigns.py schedule --campaign-id CMP789 --send-at "2026-03-30T10:00:00Z"
    python tools/campaigns.py list --limit 10
"""

import argparse
import json
import os
import sys
from datetime import datetime

from klaviyo_client import KlaviyoClient


def get_client() -> KlaviyoClient:
    return KlaviyoClient()


def create_campaign(
    name: str,
    subject: str,
    template_id: str,
    segment_id: str,
    from_email: str = "hello@yourbrand.com",
    from_label: str = "Dr. Jane Smith",
    excluded_segment_id: str | None = None,
    smart_sending: bool = False,
) -> dict:
    """Create a new campaign in Klaviyo."""
    client = get_client()

    excluded = []
    if excluded_segment_id:
        excluded.append({"type": "segment", "id": excluded_segment_id})

    payload = {
        "data": {
            "type": "campaign",
            "attributes": {
                "name": name,
                "audiences": {
                    "included": [{"type": "segment", "id": segment_id}],
                    "excluded": excluded,
                },
                "send_options": {"use_smart_sending": smart_sending},
                "campaign-messages": {
                    "data": [
                        {
                            "type": "campaign-message",
                            "attributes": {
                                "channel": "email",
                                "label": name,
                                "content": {
                                    "subject": subject,
                                    "from_email": from_email,
                                    "from_label": from_label,
                                },
                                "template_id": template_id,
                            },
                        }
                    ]
                },
            },
        }
    }

    result = client.post("campaigns", payload)
    campaign_id = result["data"]["id"]
    print(f"Campaign created: {campaign_id}")
    return result


def schedule_campaign(campaign_id: str, send_at: str) -> dict:
    """Schedule a campaign to send at a specific time (ISO 8601)."""
    client = get_client()

    payload = {
        "data": {
            "type": "campaign-send-job",
            "attributes": {"send_at": send_at},
        }
    }

    result = client.post(f"campaign-send-jobs", payload)
    print(f"Campaign {campaign_id} scheduled for {send_at}")
    return result


def list_campaigns(limit: int = 20, status: str | None = None) -> list[dict]:
    """List recent campaigns."""
    client = get_client()

    params = {"page[size]": limit, "sort": "-created"}
    if status:
        params["filter"] = f'equals(status,"{status}")'

    result = client.get("campaigns", params=params)
    campaigns = result.get("data", [])

    for c in campaigns:
        attrs = c["attributes"]
        print(
            f"  {c['id']} | {attrs.get('name', 'N/A')} | "
            f"Status: {attrs.get('status', 'N/A')}"
        )

    return campaigns


def get_campaign(campaign_id: str) -> dict:
    """Get details of a specific campaign."""
    client = get_client()
    result = client.get(f"campaigns/{campaign_id}")
    return result


def cancel_campaign(campaign_id: str) -> dict:
    """Cancel a scheduled campaign."""
    client = get_client()
    result = client.post(
        f"campaign-send-jobs",
        {"data": {"type": "campaign-send-job", "id": campaign_id}},
    )
    print(f"Campaign {campaign_id} cancelled.")
    return result


# ── CLI ────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Klaviyo Campaign Manager")
    sub = parser.add_subparsers(dest="action", required=True)

    # create
    p_create = sub.add_parser("create")
    p_create.add_argument("--name", required=True)
    p_create.add_argument("--subject", required=True)
    p_create.add_argument("--template-id", required=True)
    p_create.add_argument("--segment-id", required=True)
    p_create.add_argument("--from-email", default="hello@yourbrand.com")
    p_create.add_argument("--from-label", default="Dr. Jane Smith")
    p_create.add_argument("--exclude-segment")

    # schedule
    p_sched = sub.add_parser("schedule")
    p_sched.add_argument("--campaign-id", required=True)
    p_sched.add_argument("--send-at", required=True, help="ISO 8601 datetime")

    # list
    p_list = sub.add_parser("list")
    p_list.add_argument("--limit", type=int, default=20)
    p_list.add_argument("--status")

    args = parser.parse_args()

    if args.action == "create":
        result = create_campaign(
            name=args.name,
            subject=args.subject,
            template_id=args.template_id,
            segment_id=args.segment_id,
            from_email=args.from_email,
            from_label=args.from_label,
            excluded_segment_id=args.exclude_segment,
        )
        print(json.dumps(result, indent=2))

    elif args.action == "schedule":
        result = schedule_campaign(args.campaign_id, args.send_at)
        print(json.dumps(result, indent=2))

    elif args.action == "list":
        list_campaigns(limit=args.limit, status=args.status)


if __name__ == "__main__":
    main()
