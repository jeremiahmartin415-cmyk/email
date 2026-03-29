"""
Strategy Engine — Angle & Product Selection
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Picks the next angle, product, and format based on rotation rules
and recent send history.
"""

import json
import random
from datetime import datetime, timedelta
from pathlib import Path

import yaml

from .. import config
from .rules import RotationRules


class StrategyEngine:
    def __init__(self):
        self.brand_kit_dir = config.BRAND_KIT_DIR
        self.rules = RotationRules()

    def load_angles(self) -> list[dict]:
        path = self.brand_kit_dir / "angles.yaml"
        if path.exists():
            with open(path) as f:
                data = yaml.safe_load(f)
                return data.get("angles", [])
        return []

    def load_evolved_angles(self) -> list[dict]:
        path = self.brand_kit_dir / "angles_evolved.yaml"
        if path.exists():
            with open(path) as f:
                data = yaml.safe_load(f)
                return data.get("evolved_angles", [])
        return []

    def load_products(self) -> list[dict]:
        path = self.brand_kit_dir / "products.yaml"
        if path.exists():
            with open(path) as f:
                data = yaml.safe_load(f)
                return data.get("products", [])
        return []

    def get_recent_sends(self, limit: int = 10) -> list[dict]:
        """Get recent campaign records from the archive."""
        archive_path = config.OUTPUTS_DIR / "campaign_archive.json"
        if archive_path.exists():
            archive = json.loads(archive_path.read_text())
            return archive[-limit:]
        return []

    def get_recommendation(self) -> dict:
        """Get the next recommended angle, product, and format."""
        angles = self.load_angles()
        evolved = self.load_evolved_angles()
        products = self.load_products()
        recent = self.get_recent_sends(limit=10)

        # Filter angles by cooldown
        available_angles = self.rules.filter_by_cooldown(angles, recent)

        # If evolved angles available, mix them in
        if evolved:
            available_angles.extend(evolved)

        # Pick product (avoid same product 3x in a row)
        product = self.rules.pick_product(products, recent)

        # Pick format (alternate plain text / designed)
        format_type = self.rules.pick_format(recent)

        # Score remaining angles
        if available_angles:
            angle = self._score_and_pick(available_angles, product, recent)
        else:
            # All angles on cooldown — pick the one with oldest last use
            angle = angles[0] if angles else {"id": 1, "name": "default"}

        # Default segment
        segment = "engaged-30d"

        return {
            "angle": angle,
            "product": product,
            "format": format_type,
            "segment": segment,
            "rationale": self._build_rationale(angle, product, format_type, recent),
        }

    def get_recommendations(self) -> str:
        """Get a plain-text recommendation summary for chat context."""
        rec = self.get_recommendation()
        return (
            f"Next recommended email:\n"
            f"  Angle: {rec['angle'].get('name', 'N/A')}\n"
            f"  Product: {rec['product'].get('name', 'N/A')}\n"
            f"  Format: {rec['format']}\n"
            f"  Segment: {rec['segment']}\n"
            f"  Rationale: {rec['rationale']}"
        )

    def _score_and_pick(
        self, angles: list[dict], product: dict, recent: list[dict]
    ) -> dict:
        """Score angles and pick the best one."""
        # Simple scoring: prefer angles that haven't been used recently
        recent_angles = [r.get("angle") for r in recent]

        scored = []
        for angle in angles:
            name = angle.get("name") or angle.get("variant", "")
            recency_score = 10  # Higher = better
            for i, ra in enumerate(reversed(recent_angles)):
                if ra == name:
                    recency_score = i
                    break
            scored.append((recency_score, angle))

        scored.sort(key=lambda x: x[0], reverse=True)
        return scored[0][1]

    def _build_rationale(
        self, angle: dict, product: dict, format_type: str, recent: list[dict]
    ) -> str:
        parts = []
        angle_name = angle.get("name") or angle.get("variant", "unknown")
        product_name = product.get("name", "unknown")

        parts.append(f"Selected '{angle_name}' angle for '{product_name}'.")

        if recent:
            last = recent[-1]
            parts.append(f"Last send was '{last.get('angle', 'N/A')}' for '{last.get('product', 'N/A')}'.")

        parts.append(f"Format: {format_type} (alternating per rotation rules).")
        return " ".join(parts)
