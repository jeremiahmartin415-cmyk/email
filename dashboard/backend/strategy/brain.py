"""
Strategy Brain — Performance Analyser
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Calls the Claude API to analyse recent campaign performance.
Produces a memo.json with top/underperformers and recommendations.
Refreshes every 2 days.
"""

import json
from datetime import datetime
from pathlib import Path

import anthropic

from .. import config


class StrategyBrain:
    def __init__(self):
        self.client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
        self.memo_path = config.OUTPUTS_DIR / "strategy_memo.json"

    def should_refresh(self) -> bool:
        """Check if the memo needs refreshing (every 2 days)."""
        if not self.memo_path.exists():
            return True
        memo = json.loads(self.memo_path.read_text())
        generated = memo.get("generated_at", "")
        if not generated:
            return True
        last = datetime.fromisoformat(generated)
        return (datetime.now() - last).days >= 2

    async def analyse(self, performance_data: dict) -> dict:
        """Analyse campaign performance using Claude."""
        prompt = f"""Analyse this email campaign performance data and provide:
1. Top 3 performing campaigns and why they worked
2. Bottom 3 underperforming campaigns and likely reasons
3. 3-5 specific recommendations for the next week's emails

Performance data:
{json.dumps(performance_data, indent=2)}

Respond in JSON format:
{{
  "top_performers": [
    {{"campaign": "name", "reason": "why it worked"}}
  ],
  "underperformers": [
    {{"campaign": "name", "reason": "likely cause"}}
  ],
  "recommendations": [
    "recommendation 1",
    "recommendation 2"
  ]
}}"""

        response = self.client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=2048,
            messages=[{"role": "user", "content": prompt}],
        )

        try:
            analysis = json.loads(response.content[0].text)
        except json.JSONDecodeError:
            analysis = {
                "top_performers": [],
                "underperformers": [],
                "recommendations": [response.content[0].text],
            }

        memo = {
            "generated_at": datetime.now().isoformat(),
            "analysis": analysis,
        }

        self.memo_path.parent.mkdir(parents=True, exist_ok=True)
        self.memo_path.write_text(json.dumps(memo, indent=2))
        return memo

    def get_memo(self) -> dict | None:
        """Get the current strategy memo."""
        if self.memo_path.exists():
            return json.loads(self.memo_path.read_text())
        return None
