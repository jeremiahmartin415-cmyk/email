"""
Draft Service — Email Generation Orchestrator
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Coordinates the full email generation pipeline:
angle selection → draft writing → saving → optional upload to Klaviyo.
"""

import json
import os
from datetime import datetime
from pathlib import Path

import anthropic
import yaml

from .. import config
from ..strategy.engine import StrategyEngine


class DraftService:
    def __init__(self):
        self.client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
        self.strategy = StrategyEngine()
        self.drafts_dir = config.DRAFTS_DIR
        self.drafts_dir.mkdir(parents=True, exist_ok=True)

    def load_brand_kit(self) -> dict:
        """Load all brand kit YAML files into a single context dict."""
        brand_kit = {}
        for filename in ["voice", "angles", "products", "assets", "design_profile"]:
            path = config.BRAND_KIT_DIR / f"{filename}.yaml"
            if path.exists():
                with open(path) as f:
                    brand_kit[filename] = yaml.safe_load(f)
        # Load playbook if exists
        playbook_path = config.BRAND_KIT_DIR / "playbook.md"
        if playbook_path.exists():
            brand_kit["playbook"] = playbook_path.read_text()
        # Load evolved angles if exists
        evolved_path = config.BRAND_KIT_DIR / "angles_evolved.yaml"
        if evolved_path.exists():
            with open(evolved_path) as f:
                brand_kit["evolved_angles"] = yaml.safe_load(f)
        return brand_kit

    def load_skill(self, format_type: str) -> str:
        """Load the appropriate skill file for the email format."""
        if format_type == "plain_text":
            path = config.SKILLS_DIR / "plain_text_framework.md"
        else:
            path = config.SKILLS_DIR / "design_email_framework.md"

        if path.exists():
            return path.read_text()
        return ""

    async def generate_draft(
        self,
        format_type: str = "plain_text",
        angle_id: int | None = None,
        product_id: int | None = None,
    ) -> dict:
        """Generate a single email draft."""
        brand_kit = self.load_brand_kit()
        skill = self.load_skill(format_type)

        # Get strategy recommendation if no angle/product specified
        if angle_id is None or product_id is None:
            rec = self.strategy.get_recommendation()
            angle_id = angle_id or rec["angle"]["id"]
            product_id = product_id or rec["product"]["id"]
            format_type = format_type or rec["format"]

        # Find angle and product from brand kit
        angle = next(
            (a for a in brand_kit["angles"]["angles"] if a["id"] == angle_id),
            brand_kit["angles"]["angles"][0],
        )
        product = next(
            (p for p in brand_kit["products"]["products"] if p["id"] == product_id),
            brand_kit["products"]["products"][0],
        )

        # Build the prompt
        system_prompt = self._build_system_prompt(brand_kit, skill, format_type)
        user_prompt = self._build_user_prompt(angle, product, format_type)

        # Call Claude
        response = self.client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )

        draft_content = response.content[0].text

        # Save draft
        ext = "html" if format_type == "design" else "txt"
        date_str = datetime.now().strftime("%Y-%m-%d")
        filename = f"{date_str}-{product['slug']}-{angle['name']}.{ext}"
        draft_path = self.drafts_dir / filename
        draft_path.write_text(draft_content)

        return {
            "filename": filename,
            "path": str(draft_path),
            "format": format_type,
            "angle": angle["name"],
            "product": product["name"],
            "content": draft_content,
        }

    async def run_daily_batch(self) -> dict:
        """Run the full daily batch: analyse → pick → write → upload → schedule."""
        rec = self.strategy.get_recommendation()

        draft = await self.generate_draft(
            format_type=rec["format"],
            angle_id=rec["angle"]["id"],
            product_id=rec["product"]["id"],
        )

        result = {
            "status": "draft_created" if config.SCHEDULER_DRAFT_ONLY else "scheduled",
            "draft": draft,
            "recommendation": rec,
            "timestamp": datetime.now().isoformat(),
        }

        # If not draft-only, upload to Klaviyo and schedule
        if not config.SCHEDULER_DRAFT_ONLY:
            # Import here to avoid circular deps
            from .klaviyo_service import KlaviyoService

            klaviyo = KlaviyoService()
            template = await klaviyo.upload_draft(draft)
            campaign = await klaviyo.create_and_schedule(
                draft, template, rec["segment"]
            )
            result["template_id"] = template["id"]
            result["campaign_id"] = campaign["id"]
            result["status"] = "scheduled"

        return result

    def _build_system_prompt(
        self, brand_kit: dict, skill: str, format_type: str
    ) -> str:
        playbook = brand_kit.get("playbook", "")
        voice = yaml.dump(brand_kit.get("voice", {}))
        products = yaml.dump(brand_kit.get("products", {}))

        return f"""You are an AI email copywriter. Write emails that follow the brand voice
and framework rules exactly.

## Brand Voice
{voice}

## Products (ONLY use facts from here)
{products}

## Email Framework
{skill}

## Playbook (learnings from past performance)
{playbook}

IMPORTANT:
- Never hallucinate product claims. Only use facts from the products section.
- Never invent URLs.
- Follow the framework structure exactly.
- Stay within word count limits.
"""

    def _build_user_prompt(self, angle: dict, product: dict, format_type: str) -> str:
        fmt_label = "plain text" if format_type == "plain_text" else "designed HTML"
        return f"""Write a {fmt_label} email using the following:

**Angle:** {angle['name']}
- Hook: {angle['hook']}
- Enemy: {angle['enemy']}
- Mechanism: {angle['mechanism']}
- Proof: {angle['proof']}

**Product:** {product['name']}
- Price: {product['price']}
- Core Promise: {product['core_promise']}
- URL: {product['url']}

Write the complete email now. Follow the framework exactly."""
