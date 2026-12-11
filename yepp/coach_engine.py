"""Conversational AI Coach with intent routing & executable Action Cards."""

from __future__ import annotations

import re
import uuid
from typing import Any

from .autopilot_engine import schedule_autopilot
from .db import list_json_records, save_json_record, utc_now_iso
from .digital_products import create_digital_product
from .research_engine import find_outliers
from .schemas import (
    AutopilotScheduleRequest,
    CharacterCreateRequest,
    CoachActionCard,
    CoachChatRequest,
    CoachMessage,
    DigitalProductRequest,
    VideoCreateRequest,
)
from .video_engine import create_character, create_video_project
from .ypp_auditor import audit_channel_catalog


def execute_action(action_type: str, payload: dict[str, Any]) -> tuple[str, Any]:
    if action_type == "create_video":
        vid = create_video_project(VideoCreateRequest(**payload))
        return f"Created {vid.format} video '{vid.title}' ({vid.duration_sec}s, Zero-CTA={vid.preflight.zero_cta_passed}).", vid.model_dump()
    if action_type == "audit_channel":
        rep = audit_channel_catalog(str(payload.get("handle_or_url", "@DemoChannel")), use_live_ytdlp=bool(payload.get("use_live_ytdlp", True)))
        return f"YEPP! Audit for {rep.channel_handle}: {rep.overall_score}/100 — {rep.risk_tier}.", rep.model_dump()
    if action_type == "find_outliers":
        outs = find_outliers(niche=payload.get("niche"), q=payload.get("q"))
        top = outs[0] if outs else None
        summary = f"Found {len(outs)} outlier videos" + (f" (top: '{top.title}' at {top.outlier_multiplier}x channel median)." if top else ".")
        return summary, [o.model_dump() for o in outs[:8]]
    if action_type == "create_character":
        ch = create_character(CharacterCreateRequest(**payload))
        return f"Saved character '{ch.name}' (seed {ch.seed}) in Character Vault.", ch.model_dump()
    if action_type == "create_product":
        prd = create_digital_product(DigitalProductRequest(**payload))
        return f"Generated {prd.product_type} '{prd.title}' ({prd.primary_filename}).", prd.model_dump()
    if action_type == "schedule_autopilot":
        slots = schedule_autopilot(AutopilotScheduleRequest(**payload))
        return f"Scheduled {len(slots)} YPP-safe Autopilot slot(s) (<=2/day cap enforced).", [s.model_dump() for s in slots]
    raise ValueError(f"Unsupported action_type: {action_type}")


def _route_intent(msg: str) -> tuple[str, CoachActionCard]:
    low = msg.lower()

    # 1. Audit intent
    m_handle = re.search(r"@([a-zA-Z0-9_.-]+)", msg)
    if "audit" in low or "ypp" in low or "scorecard" in low or (m_handle and "outlier" not in low and "video" not in low):
        handle = f"@{m_handle.group(1)}" if m_handle else "@DemoChannel"
        return (
            f"I prepared a 7-Dimension YEPP! Existential Audit for **{handle}** covering anti-farm velocity, Swap-Test diversity, duplicates, title hygiene, synthetic disclosure, reach, and Zero-CTA purity.",
            CoachActionCard(
                action_type="audit_channel",
                label=f"Run 7-Dim Audit on {handle}",
                summary="Inspects channel catalog and generates remediation checklist.",
                payload={"handle_or_url": handle, "use_live_ytdlp": True},
            ),
        )

    # 2. Outlier / research intent
    if "outlier" in low or "niche" in low or "research" in low or "find " in low:
        topic_clean = re.sub(r".*(?:for|on|in|about)\s+", "", msg, flags=re.I).strip(" .?!") or "Money & Finance"
        return (
            f"I can pull breakout outlier videos matching **{topic_clean}** so you can model hooks that beat their channel median by 3x–10x.",
            CoachActionCard(
                action_type="find_outliers",
                label=f"Find Outliers: {topic_clean}",
                summary="Ranks top breakout videos with multiplier & hook anatomy.",
                payload={"q": topic_clean},
            ),
        )

    # 3. Character intent
    if "character" in low or "mascot" in low or "avatar" in low and "video" not in low:
        name = "Sammy"
        m_name = re.search(r"(?:called|named)\s+([A-Za-z0-9_-]+)", msg, re.I)
        if m_name:
            name = m_name.group(1)
        return (
            f"Ready to lock recurring visual DNA for character **{name}** so every scene keeps consistent framing and palette.",
            CoachActionCard(
                action_type="create_character",
                label=f"Create Character: {name}",
                summary="Stores deterministic visual seed & palette in Character Vault.",
                payload={"name": name, "visual_dna": msg, "style": "paper_billions"},
            ),
        )

    # 4. Digital product intent
    if any(k in low for k in ["ebook", "planner", "spreadsheet", "landing page", "digital product"]):
        ptype = "ebook"
        if "planner" in low:
            ptype = "planner"
        elif "spreadsheet" in low or "csv" in low:
            ptype = "spreadsheet"
        elif "landing" in low or "website" in low:
            ptype = "landing_page"
        return (
            f"I drafted a **{ptype}** blueprint tailored to your request, complete with exportable file output.",
            CoachActionCard(
                action_type="create_product",
                label=f"Build {ptype.replace('_', ' ').title()}",
                summary="Generates full deliverable + interactive HTML preview.",
                payload={"product_type": ptype, "niche": "Creator Systems", "title": msg[:70].strip(), "price_usd": 19.0},
            ),
        )

    # 5. Autopilot intent
    if "autopilot" in low or "schedule" in low:
        return (
            "I prepared a YPP-safe Autopilot schedule capped at <=2 posts/day with 24h pre-publish review buffers.",
            CoachActionCard(
                action_type="schedule_autopilot",
                label="Schedule YPP-Safe Autopilot",
                summary="Queues 3 varied topics with anti-farm guardrails.",
                payload={
                    "channel_handle": "@MyFacelessChannel",
                    "topics": [
                        "Why 90% of Productivity Systems Collapse",
                        "Hidden Compounding Curves in Daily Habits",
                        "How Local AI Workflows Cut SaaS Costs",
                    ],
                    "posts_per_day": 1,
                },
            ),
        )

    # 6. Default: Video Maker intent
    fmt = "multi_scene"
    if "short" in low or "vertical" in low or "9:16" in low:
        fmt = "shorts"
    elif "whiteboard" in low:
        fmt = "whiteboard"
    elif "podcast" in low:
        fmt = "animated_podcast"

    style = "paper_billions"
    if "noir" in low or "cinematic" in low:
        style = "cinematic_noir"
    elif "whiteboard" in low:
        style = "whiteboard_sketch"
    elif "blueprint" in low:
        style = "slate_blueprint"

    dur = 0.75 if fmt == "shorts" else 5.0
    m_min = re.search(r"(\d+)\s*-?\s*min", low)
    if m_min:
        dur = max(0.5, min(60.0, float(m_min.group(1))))

    return (
        f"Here is your YEPP! build plan: a **{fmt.replace('_', ' ')}** video in **{style.replace('_', ' ')}** style (~{dur} min) with Zero-CTA enforcement and Swap-Test scene diversity.",
        CoachActionCard(
            action_type="create_video",
            label="Make It (Generate Video)",
            summary=f"Format: {fmt} • Style: {style} • Zero-CTA enforced",
            payload={"topic": msg.strip(), "format": fmt, "style": style, "duration_minutes": dur, "enforce_zero_cta": True},
        ),
    )


def chat_with_coach(req: CoachChatRequest) -> CoachMessage:
    user_msg = CoachMessage(
        id=f"msg_{uuid.uuid4().hex[:10]}",
        role="user",
        content=req.message,
        created_at=utc_now_iso(),
    )
    save_json_record("chat_messages", user_msg.id, user_msg.model_dump(), user_msg.created_at)

    reply_text, card = _route_intent(req.message)
    if req.execute_immediately:
        summary, _ = execute_action(card.action_type, card.payload)
        card.executed = True
        card.result_summary = summary

    asst_msg = CoachMessage(
        id=f"msg_{uuid.uuid4().hex[:10]}",
        role="assistant",
        content=reply_text,
        action_card=card,
        created_at=utc_now_iso(),
    )
    save_json_record("chat_messages", asst_msg.id, asst_msg.model_dump(), asst_msg.created_at)
    return asst_msg


def list_coach_history() -> list[CoachMessage]:
    return [CoachMessage(**r) for r in list_json_records("chat_messages", limit=80, ascending=True)]
