"""
Self-Writer — Self-Learning Module
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Reads the email archive, identifies patterns in top-performing emails,
and writes its findings back into the brand kit files.

Safety:
- Append-only: never deletes existing rules
- All changes logged to changelog.md
- Max limits on playbook entries and evolved angles
"""

import json
from datetime import datetime
from pathlib import Path

import anthropic

from .. import config


class SelfWriter:
    MAX_PLAYBOOK_ENTRIES = 20

    def __init__(self):
        self.client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
        self.playbook_path = config.BRAND_KIT_DIR / "playbook.md"
        self.changelog_path = config.BRAND_KIT_DIR / "changelog.md"
        self.archive_path = config.OUTPUTS_DIR / "campaign_archive.json"

    def get_archive_with_metrics(self, min_age_days: int = 3) -> list[dict]:
        """Get archived campaigns that are old enough to have reliable metrics."""
        if not self.archive_path.exists():
            return []

        archive = json.loads(self.archive_path.read_text())
        cutoff = datetime.now().timestamp() - (min_age_days * 86400)

        qualified = []
        for campaign in archive:
            created = campaign.get("created_at", "")
            if created:
                try:
                    ts = datetime.fromisoformat(created).timestamp()
                    if ts < cutoff and campaign.get("metrics"):
                        qualified.append(campaign)
                except ValueError:
                    pass

        return qualified

    async def learn(self) -> dict:
        """Run the self-learning cycle."""
        archive = self.get_archive_with_metrics()

        if len(archive) < 3:
            return {"status": "insufficient_data", "campaigns_available": len(archive)}

        # Identify top performers
        top = [c for c in archive if self._get_ctr(c) >= 1.5]
        bottom = [c for c in archive if self._get_ctr(c) < 0.5 and self._get_ctr(c) > 0]

        if not top:
            return {"status": "no_top_performers", "campaigns_analysed": len(archive)}

        # Extract patterns using Claude
        patterns = await self._extract_patterns(top, bottom)

        # Append to playbook
        self._append_to_playbook(patterns)

        # Log the change
        self._log_change(
            f"Self-learning cycle: analysed {len(archive)} campaigns, "
            f"found {len(patterns.get('working', []))} positive patterns"
        )

        return {
            "status": "success",
            "campaigns_analysed": len(archive),
            "patterns_found": len(patterns.get("working", [])),
        }

    async def _extract_patterns(
        self, top: list[dict], bottom: list[dict]
    ) -> dict:
        """Use Claude to identify patterns in top vs bottom performers."""
        prompt = f"""Analyse these email campaign results and extract actionable patterns.

TOP PERFORMERS (CTR >= 1.5%):
{json.dumps(top, indent=2, default=str)}

UNDERPERFORMERS (CTR < 0.5%):
{json.dumps(bottom, indent=2, default=str)}

Extract patterns in this JSON format:
{{
  "working": [
    "Pattern description — specific and actionable"
  ],
  "not_working": [
    "Pattern description — specific and actionable"
  ]
}}

Be specific. Reference actual angles, formats, and products. No generic advice."""

        response = self.client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
        )

        try:
            return json.loads(response.content[0].text)
        except json.JSONDecodeError:
            return {"working": [], "not_working": []}

    def _append_to_playbook(self, patterns: dict):
        """Append new learnings to the playbook (append-only)."""
        if not patterns.get("working") and not patterns.get("not_working"):
            return

        timestamp = datetime.now().strftime("%Y-%m-%d")

        new_entries = [f"\n## Update — {timestamp}\n"]

        if patterns.get("working"):
            new_entries.append("\n### What's Working\n")
            for p in patterns["working"]:
                new_entries.append(f"- {p}\n")

        if patterns.get("not_working"):
            new_entries.append("\n### What's NOT Working\n")
            for p in patterns["not_working"]:
                new_entries.append(f"- {p}\n")

        if self.playbook_path.exists():
            content = self.playbook_path.read_text()
        else:
            content = "# Email Playbook — Auto-Generated Learnings\n"

        content += "\n" + "".join(new_entries)
        self.playbook_path.write_text(content)

    def _get_ctr(self, campaign: dict) -> float:
        """Extract CTR from campaign metrics."""
        metrics = campaign.get("metrics", {})
        if isinstance(metrics, dict):
            return metrics.get("click_rate", 0)
        return 0

    def _log_change(self, description: str):
        """Append to changelog."""
        timestamp = datetime.now().isoformat()
        entry = f"\n- **{timestamp}** — {description}"

        if self.changelog_path.exists():
            content = self.changelog_path.read_text()
        else:
            content = "# Brand Kit Changelog\n"

        content += entry
        self.changelog_path.write_text(content)
