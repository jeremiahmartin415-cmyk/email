"""
Rotation & Cadence Rules
~~~~~~~~~~~~~~~~~~~~~~~~~
Enforces email rotation rules to prevent subscriber fatigue.
"""

from datetime import datetime, timedelta


class RotationRules:
    """Applies rotation rules to angle/product/format selection."""

    def filter_by_cooldown(
        self, angles: list[dict], recent_sends: list[dict]
    ) -> list[dict]:
        """Remove angles that are still in their cooldown period."""
        now = datetime.now()
        available = []

        for angle in angles:
            cooldown_days = angle.get("cooldown_days", 7)
            angle_name = angle.get("name", "")

            # Check if this angle was used within its cooldown window
            last_used = None
            for send in reversed(recent_sends):
                if send.get("angle") == angle_name:
                    created = send.get("created_at", "")
                    if created:
                        try:
                            last_used = datetime.fromisoformat(created)
                        except ValueError:
                            pass
                    break

            if last_used is None or (now - last_used).days >= cooldown_days:
                available.append(angle)

        return available

    def pick_product(
        self, products: list[dict], recent_sends: list[dict]
    ) -> dict:
        """Pick a product, avoiding the same one 3x in a row."""
        if not products:
            return {"id": 0, "name": "Unknown", "slug": "unknown"}

        # Get last 2 products used
        recent_products = [
            s.get("product") for s in recent_sends[-2:] if s.get("product")
        ]

        for product in products:
            name = product.get("name", "")
            # If this product was used in both of the last 2 sends, skip it
            if recent_products.count(name) >= 2:
                continue
            return product

        # All products used recently — return the first one
        return products[0]

    def pick_format(self, recent_sends: list[dict]) -> str:
        """Alternate between plain_text and design format."""
        if not recent_sends:
            return "plain_text"

        last_format = recent_sends[-1].get("format", "plain_text")
        return "design" if last_format == "plain_text" else "plain_text"

    def should_send_educational(self, recent_sends: list[dict]) -> bool:
        """Every 4th email should be educational (no hard sell)."""
        # Count consecutive non-educational emails
        consecutive = 0
        for send in reversed(recent_sends):
            angle = send.get("angle", "")
            if angle in ("education_value", "authority_expert"):
                break
            consecutive += 1

        return consecutive >= 3

    def check_weekly_cap(
        self, recent_sends: list[dict], cap: int = 7
    ) -> bool:
        """Check if the weekly campaign cap has been reached."""
        week_ago = datetime.now() - timedelta(days=7)
        this_week = [
            s
            for s in recent_sends
            if s.get("created_at")
            and datetime.fromisoformat(s["created_at"]) > week_ago
        ]
        return len(this_week) < cap
