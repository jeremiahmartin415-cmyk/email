"""
Campaign Service — Campaign CRUD
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Manages the campaign lifecycle: list, get, archive, track status.
"""

import json
from datetime import datetime
from pathlib import Path

from .. import config


class CampaignService:
    """Tracks campaigns created by the agent with local metadata."""

    def __init__(self):
        self.archive_path = config.OUTPUTS_DIR / "campaign_archive.json"
        self._ensure_archive()

    def _ensure_archive(self):
        if not self.archive_path.exists():
            self.archive_path.parent.mkdir(parents=True, exist_ok=True)
            self.archive_path.write_text("[]")

    def _load_archive(self) -> list[dict]:
        return json.loads(self.archive_path.read_text())

    def _save_archive(self, archive: list[dict]):
        self.archive_path.write_text(json.dumps(archive, indent=2))

    async def record_campaign(self, campaign_data: dict) -> dict:
        """Record a new campaign in the local archive."""
        archive = self._load_archive()

        record = {
            "id": len(archive) + 1,
            "created_at": datetime.now().isoformat(),
            "klaviyo_campaign_id": campaign_data.get("campaign_id"),
            "template_id": campaign_data.get("template_id"),
            "draft_filename": campaign_data.get("draft", {}).get("filename"),
            "product": campaign_data.get("draft", {}).get("product"),
            "angle": campaign_data.get("draft", {}).get("angle"),
            "format": campaign_data.get("draft", {}).get("format"),
            "status": campaign_data.get("status", "draft"),
            "metrics": None,  # Populated by self-learning loop later
        }

        archive.append(record)
        self._save_archive(archive)
        return record

    async def list_campaigns(self, limit: int = 20) -> list[dict]:
        """List recent campaigns from the archive."""
        archive = self._load_archive()
        return archive[-limit:]

    async def get_campaign(self, campaign_id: int) -> dict | None:
        """Get a specific campaign by local ID."""
        archive = self._load_archive()
        for c in archive:
            if c["id"] == campaign_id:
                return c
        return None

    async def update_status(self, campaign_id: int, status: str) -> dict | None:
        """Update a campaign's status."""
        archive = self._load_archive()
        for c in archive:
            if c["id"] == campaign_id:
                c["status"] = status
                c["updated_at"] = datetime.now().isoformat()
                self._save_archive(archive)
                return c
        return None

    async def update_metrics(self, campaign_id: int, metrics: dict) -> dict | None:
        """Attach performance metrics to a campaign record."""
        archive = self._load_archive()
        for c in archive:
            if c["id"] == campaign_id:
                c["metrics"] = metrics
                c["metrics_updated_at"] = datetime.now().isoformat()
                self._save_archive(archive)
                return c
        return None
