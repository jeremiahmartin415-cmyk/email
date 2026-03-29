"""
Klaviyo Service — API Service Layer
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
High-level Klaviyo operations used by the dashboard and scheduler.
"""

import sys
from pathlib import Path

# Add tools/ to path so we can import the CLI tools
TOOLS_DIR = Path(__file__).resolve().parent.parent.parent.parent / "tools"
sys.path.insert(0, str(TOOLS_DIR))

from klaviyo_client import KlaviyoClient
from templates_api import upload_template, plain_text_to_html
from campaigns import create_campaign, schedule_campaign
from audiences import list_segments, get_segment_size

from .. import config


class KlaviyoService:
    def __init__(self):
        self.client = KlaviyoClient(api_key=config.KLAVIYO_API_KEY)

    async def upload_draft(self, draft: dict) -> dict:
        """Upload a draft as a Klaviyo template."""
        content = draft["content"]

        # Convert plain text to HTML if needed
        if draft["format"] == "plain_text":
            content = plain_text_to_html(content)

        name = f"AI Draft - {draft['filename']}"
        result = upload_template(name, content)
        return {
            "id": result["data"]["id"],
            "name": name,
        }

    async def create_and_schedule(
        self, draft: dict, template: dict, segment_id: str
    ) -> dict:
        """Create a campaign and schedule it."""
        # Find product exclusion segment
        excluded = None  # Would look up from products.yaml in production

        result = create_campaign(
            name=f"{draft['product']} - {draft['angle']}",
            subject=f"Email about {draft['product']}",  # Would use generated subject
            template_id=template["id"],
            segment_id=segment_id,
            from_email=config.FROM_EMAIL,
            from_label=config.FROM_LABEL,
            excluded_segment_id=excluded,
        )

        campaign_id = result["data"]["id"]

        # Schedule for the configured batch time tomorrow
        from datetime import datetime, timedelta

        send_time = (
            datetime.now().replace(
                hour=10, minute=15, second=0, microsecond=0
            )
            + timedelta(days=1)
        )
        schedule_campaign(campaign_id, send_time.isoformat() + "Z")

        return {"id": campaign_id}

    async def get_segments(self) -> list[dict]:
        """List all available segments."""
        return list_segments()

    async def get_segment_count(self, segment_id: str) -> int:
        """Get subscriber count for a segment."""
        return get_segment_size(segment_id)
