"""
Angle Synthesizer — Angle Evolution
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Auto-generates evolved angle variants from campaigns that hit
a CTR threshold. Max 8 active evolved angles at a time.
"""

import json
from datetime import datetime
from pathlib import Path

import anthropic
import yaml

from .. import config


class Synthesizer:
    MAX_EVOLVED = 8
    CTR_THRESHOLD = 1.5  # Minimum CTR% to trigger evolution

    def __init__(self):
        self.client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
        self.evolved_path = config.BRAND_KIT_DIR / "angles_evolved.yaml"
        self.changelog_path = config.BRAND_KIT_DIR / "changelog.md"

    def load_evolved(self) -> list[dict]:
        if self.evolved_path.exists():
            with open(self.evolved_path) as f:
                data = yaml.safe_load(f)
                return data.get("evolved_angles", []) or []
        return []

    def save_evolved(self, evolved: list[dict]):
        data = {"evolved_angles": evolved}
        with open(self.evolved_path, "w") as f:
            yaml.dump(data, f, default_flow_style=False)

    async def evolve_from_campaign(
        self, campaign: dict, parent_angle: dict, ctr: float
    ) -> dict | None:
        """Generate an evolved angle variant from a high-performing campaign."""
        if ctr < self.CTR_THRESHOLD:
            return None

        evolved = self.load_evolved()

        # Cap check
        if len(evolved) >= self.MAX_EVOLVED:
            # Remove oldest
            evolved.sort(key=lambda x: x.get("created_at", ""))
            evolved.pop(0)

        prompt = f"""Based on this high-performing email campaign, create a new angle variant.

Original angle: {parent_angle['name']}
Original hook: {parent_angle['hook']}
Campaign CTR: {ctr}%
Campaign product: {campaign.get('product', 'N/A')}

Create a new variant that builds on what made this successful. Return JSON:
{{
  "variant": "angle_name_variant",
  "hook": "The new hook text"
}}"""

        response = self.client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=512,
            messages=[{"role": "user", "content": prompt}],
        )

        try:
            variant_data = json.loads(response.content[0].text)
        except json.JSONDecodeError:
            return None

        new_evolved = {
            "id": f"e{len(evolved) + 1}",
            "parent_angle": parent_angle["id"],
            "variant": variant_data.get("variant", "unknown_variant"),
            "hook": variant_data.get("hook", ""),
            "source_campaign": campaign.get("draft_filename", ""),
            "source_ctr": ctr,
            "created_at": datetime.now().isoformat(),
        }

        evolved.append(new_evolved)
        self.save_evolved(evolved)
        self._log_change(f"Evolved angle '{new_evolved['variant']}' from '{parent_angle['name']}' (CTR: {ctr}%)")

        return new_evolved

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
