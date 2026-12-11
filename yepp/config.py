"""Runtime configuration and constants for YEPP!."""

from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("YEPP_DATA_DIR", BASE_DIR / "data"))
DB_PATH = Path(os.environ.get("YEPP_DB_PATH", DATA_DIR / "yepp.db"))
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"

DEFAULT_HOST = os.environ.get("YEPP_HOST", "127.0.0.1")
DEFAULT_PORT = int(os.environ.get("YEPP_PORT", "8787"))

# Strict YPP anti-farm invariants
MAX_AUTOPILOT_POSTS_PER_DAY = 2
DEFAULT_REVIEW_BUFFER_HOURS = 24

VIDEO_FORMATS = [
    "multi_scene",
    "shorts",
    "whiteboard",
    "animated_podcast",
    "ai_avatar",
    "single_scene",
]

VISUAL_STYLES = [
    "paper_billions",
    "cinematic_noir",
    "watercolor_storybook",
    "slate_blueprint",
    "anime_cel",
    "whiteboard_sketch",
    "3d_diorama",
]

VOICE_PROFILES = [
    {"id": "am_michael", "label": "Michael (Warm Strategic Narrator)", "accent": "US", "gender": "male"},
    {"id": "am_adam", "label": "Adam (Technical & Direct)", "accent": "US", "gender": "male"},
    {"id": "am_fenrir", "label": "Fenrir (Deep Cinematic Storyteller)", "accent": "US", "gender": "male"},
    {"id": "bf_emma", "label": "Emma (Crisp Documentary)", "accent": "UK", "gender": "female"},
    {"id": "af_bella", "label": "Bella (Conversational Coach)", "accent": "US", "gender": "female"},
    {"id": "ta_shishyan", "label": "ShishyanTM (Tamil Classical 0.84x)", "accent": "IN", "gender": "male"},
]
