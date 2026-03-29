"""
Dashboard & Scheduler Configuration
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Loads settings from environment variables / .env file.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# Load .env from project root config/
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ENV_PATH = PROJECT_ROOT / "config" / ".env"
if ENV_PATH.exists():
    load_dotenv(ENV_PATH)


# ── API Keys ───────────────────────────────────────────

KLAVIYO_API_KEY = os.getenv("KLAVIYO_API_KEY", "")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")

# ── Email ──────────────────────────────────────────────

FROM_EMAIL = os.getenv("FROM_EMAIL", "hello@yourbrand.com")
FROM_LABEL = os.getenv("FROM_LABEL", "Dr. Jane Smith")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "")

# ── Scheduler ──────────────────────────────────────────

SCHEDULER_ENABLED = os.getenv("SCHEDULER_ENABLED", "true").lower() == "true"
SCHEDULER_DRAFT_ONLY = os.getenv("SCHEDULER_DRAFT_ONLY", "true").lower() == "true"
SCHEDULER_BATCH_TIME = os.getenv("SCHEDULER_BATCH_TIME", "09:00")
SCHEDULER_CADENCE_CAP = int(os.getenv("SCHEDULER_CADENCE_CAP", "7"))
SCHEDULER_TIMEZONE = os.getenv("SCHEDULER_TIMEZONE", "America/New_York")

# ── Dashboard ──────────────────────────────────────────

DASHBOARD_PORT = int(os.getenv("DASHBOARD_PORT", "8000"))
DASHBOARD_HOST = os.getenv("DASHBOARD_HOST", "0.0.0.0")
SECRET_KEY = os.getenv("SECRET_KEY", "change-me")

# ── SMTP ───────────────────────────────────────────────

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")

# ── Paths ──────────────────────────────────────────────

BRAND_KIT_DIR = PROJECT_ROOT / "brand_kit"
SKILLS_DIR = PROJECT_ROOT / "skills"
TEMPLATES_DIR = PROJECT_ROOT / "templates"
OUTPUTS_DIR = PROJECT_ROOT / "outputs"
DRAFTS_DIR = OUTPUTS_DIR / "drafts"
TOOLS_DIR = PROJECT_ROOT / "tools"
