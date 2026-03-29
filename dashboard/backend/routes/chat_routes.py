"""
Chat Routes — AI Chat Interface
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Talk to the agent via the dashboard. The agent has full context
of the brand kit and recent performance.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import anthropic

from .. import config
from ..services.analytics_service import AnalyticsService
from ..services.draft_service import DraftService
from ..strategy.engine import StrategyEngine

router = APIRouter()

analytics_service = AnalyticsService()
strategy_engine = StrategyEngine()


class ChatRequest(BaseModel):
    message: str


class ChatResponse(BaseModel):
    response: str


def build_system_prompt() -> str:
    """Build the system prompt with brand kit context."""
    draft_service = DraftService()
    brand_kit = draft_service.load_brand_kit()

    import yaml

    voice = yaml.dump(brand_kit.get("voice", {}))
    products = yaml.dump(brand_kit.get("products", {}))
    playbook = brand_kit.get("playbook", "No playbook data yet.")

    return f"""You are an AI email marketing agent assistant. You help the user
manage their email campaigns, write emails, check analytics, and plan strategy.

You have full access to the brand kit and recent performance data.

## Brand Voice
{voice}

## Products
{products}

## Playbook (learnings)
{playbook}

When the user asks you to:
- Write an email: Follow the brand voice and framework rules
- Check analytics: Reference specific campaign names and metrics
- Plan strategy: Use rotation rules and recent performance data
- General questions: Be helpful and reference the brand kit

Always be specific. Reference real data. Don't hallucinate."""


@router.post("", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """Chat with the AI email agent."""
    try:
        client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)

        system_prompt = build_system_prompt()
        performance = await analytics_service.get_summary_text(days=30)
        strategy_recs = strategy_engine.get_recommendations()

        context_messages = [
            {
                "role": "user",
                "content": (
                    f"[CONTEXT — Recent performance]\n{performance}\n\n"
                    f"[CONTEXT — Strategy recommendations]\n{strategy_recs}\n\n"
                    f"[USER MESSAGE]\n{req.message}"
                ),
            }
        ]

        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            system=system_prompt,
            messages=context_messages,
        )

        return ChatResponse(response=response.content[0].text)

    except anthropic.AuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid Anthropic API key")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
