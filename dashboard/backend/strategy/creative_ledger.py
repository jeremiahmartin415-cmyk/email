"""
Creative Ledger — Hook/CTA Freshness Tracker
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Tracks every hook, analogy, CTA, and hero image used in recent drafts.
Surfaces "freshness" scores so the agent avoids repeating itself.
"""

import json
from datetime import datetime
from pathlib import Path

from .. import config


class CreativeLedger:
    def __init__(self):
        self.ledger_path = config.OUTPUTS_DIR / "creative_ledger.json"
        self._ensure_ledger()

    def _ensure_ledger(self):
        if not self.ledger_path.exists():
            self.ledger_path.parent.mkdir(parents=True, exist_ok=True)
            self.ledger_path.write_text(json.dumps({
                "hooks": [],
                "ctas": [],
                "images": [],
                "analogies": [],
            }))

    def _load(self) -> dict:
        return json.loads(self.ledger_path.read_text())

    def _save(self, data: dict):
        self.ledger_path.write_text(json.dumps(data, indent=2))

    def record(self, creative_type: str, value: str, campaign_ref: str = ""):
        """Record a creative element usage."""
        data = self._load()

        if creative_type not in data:
            data[creative_type] = []

        entry = {
            "value": value,
            "used_at": datetime.now().isoformat(),
            "campaign": campaign_ref,
        }

        data[creative_type].append(entry)

        # Keep only last 100 entries per type
        data[creative_type] = data[creative_type][-100:]
        self._save(data)

    def check_freshness(self, creative_type: str, value: str) -> dict:
        """Check how recently a creative element (or similar) was used."""
        data = self._load()
        entries = data.get(creative_type, [])

        # Simple exact-match check
        last_used = None
        for entry in reversed(entries):
            if entry["value"].lower() == value.lower():
                last_used = entry["used_at"]
                break

        if last_used is None:
            return {"fresh": True, "last_used": None, "times_used": 0}

        # Count total uses
        times_used = sum(
            1 for e in entries if e["value"].lower() == value.lower()
        )

        return {
            "fresh": times_used <= 1,
            "last_used": last_used,
            "times_used": times_used,
        }

    def get_recent(self, creative_type: str, limit: int = 30) -> list[dict]:
        """Get recent entries for a creative type."""
        data = self._load()
        return data.get(creative_type, [])[-limit:]

    def get_freshness_report(self) -> dict:
        """Get a summary of creative element freshness."""
        data = self._load()
        report = {}

        for ctype, entries in data.items():
            unique = set(e["value"].lower() for e in entries)
            report[ctype] = {
                "total_entries": len(entries),
                "unique_values": len(unique),
            }

        return report
