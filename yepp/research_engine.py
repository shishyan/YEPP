"""Research & Discovery Intelligence: Faceless Finder, Outlier Finder, Trend Finder."""

from __future__ import annotations

import hashlib
from typing import Any

from .schemas import FacelessChannelEntry, OutlierEntry, TrendResponse

NICHES = [
    ("Money & Finance", 14.50),
    ("AI & Tech Workflows", 12.20),
    ("Ancient History", 5.80),
    ("Stoic Philosophy", 7.40),
    ("Space & Deep Science", 6.90),
    ("Sleep & Meditation", 4.10),
    ("Psychology & Mind", 8.60),
    ("Business Case Studies", 13.80),
    ("Whiteboard Explainers", 9.20),
    ("Health & Longevity", 10.40),
    ("True Crime & Mystery", 7.10),
    ("Animated Podcasts", 8.90),
]

SEED_ARCHETYPES = [
    ("PaperWealthDaily", "Paper Wealth Daily", "Money & Finance", "Paper-Cut 2D", 420000, 3.0, 11.4, 2950000, True, True, 94.0, "Why $100k feels broke in 2026"),
    ("LedgerAnatomy", "Ledger Anatomy", "Money & Finance", "Slate Blueprint", 185000, 2.0, 14.2, 1180000, True, False, 91.5, "The hidden tax trap inside index funds"),
    ("PromptFoundry", "Prompt Foundry", "AI & Tech Workflows", "Multi-Scene HD", 310000, 3.0, 9.8, 2400000, True, True, 92.0, "How solo builders replace 5 SaaS tools with MCP"),
    ("AgenticStack", "Agentic Stack", "AI & Tech Workflows", "Slate Blueprint", 96000, 2.0, 12.5, 640000, True, False, 95.0, "Running local AI workflows with zero API bills"),
    ("ChronosAtlas", "Chronos Atlas", "Ancient History", "Cinematic Noir", 890000, 1.5, 22.0, 5100000, False, True, 89.0, "What actually happened inside Alexandria's final week"),
    ("BronzeAgeFiles", "Bronze Age Files", "Ancient History", "3D Diorama", 240000, 1.0, 18.4, 1320000, False, False, 93.0, "The civilization that vanished without a single weapon"),
    ("MarcusLedger", "Marcus Ledger", "Stoic Philosophy", "Cinematic Noir", 540000, 2.0, 10.1, 2100000, True, True, 88.0, "The 4-sentence morning reset Marcus Aurelius used"),
    ("QuietStoa", "Quiet Stoa", "Stoic Philosophy", "Watercolor Storybook", 162000, 2.0, 8.7, 790000, True, False, 90.5, "Why chasing respect guarantees anxiety"),
    ("DeepCosmosLab", "Deep Cosmos Lab", "Space & Deep Science", "3D Diorama", 1120000, 1.5, 16.5, 6400000, False, True, 96.0, "What James Webb found past the red-shift wall"),
    ("VoyagerTelemetry", "Voyager Telemetry", "Space & Deep Science", "Slate Blueprint", 295000, 1.0, 19.2, 1450000, False, False, 94.5, "48 years later: the signal still reaching Earth"),
    ("Stillness432", "Stillness 432", "Sleep & Meditation", "Single Scene Loop", 680000, 2.0, 58.0, 4200000, True, False, 86.0, "Rain over temple granite — 1 hour uninterrupted"),
    ("CognitiveMirror", "Cognitive Mirror", "Psychology & Mind", "Paper-Cut 2D", 470000, 2.5, 11.0, 3150000, True, True, 93.5, "The dopamine loop hijacking high achievers"),
    ("MoatBreakdown", "Moat Breakdown", "Business Case Studies", "Whiteboard Sketch", 380000, 2.0, 13.8, 1980000, True, True, 95.5, "How a 4-person app beat a $2B incumbent"),
    ("SketchBoardHQ", "SketchBoard HQ", "Whiteboard Explainers", "Whiteboard Sketch", 740000, 2.0, 9.4, 3800000, True, True, 94.0, "Game theory explained in 7 minutes"),
    ("CellularClock", "Cellular Clock", "Health & Longevity", "3D Diorama", 215000, 2.0, 12.1, 1120000, True, False, 91.0, "What happens to mitochondria after 16 hours fasting"),
    ("ArchiveZero", "Archive Zero", "True Crime & Mystery", "Cinematic Noir", 610000, 1.0, 24.5, 3400000, False, True, 88.5, "The radar log nobody decoded until 2024"),
    ("TwoMindCast", "TwoMind Cast", "Animated Podcasts", "Animated Podcast", 265000, 3.0, 15.6, 1750000, True, True, 92.5, "Why AI agents changed solopreneur economics overnight"),
]


def _build_channel_catalog() -> list[FacelessChannelEntry]:
    entries: list[FacelessChannelEntry] = []
    # Expand across 60 realistic channels using deterministic variations of the 17 base archetypes
    for idx in range(60):
        base = SEED_ARCHETYPES[idx % len(SEED_ARCHETYPES)]
        handle_base, name_base, niche, fmt, subs, upw, dur, mviews, has_dp, has_ig, ypp_score, hook = base
        tier_mult = 1.0 if idx < len(SEED_ARCHETYPES) else (0.45 + ((idx * 17) % 90) / 100.0)
        suffix = "" if idx < len(SEED_ARCHETYPES) else f" {idx // len(SEED_ARCHETYPES) + 1}"
        rpm = next(r for n, r in NICHES if n == niche)
        sub_val = int(subs * tier_mult)
        mv_val = int(mviews * tier_mult)
        est_rev = int((mv_val / 1000.0) * rpm)
        entries.append(
            FacelessChannelEntry(
                id=f"fc_{idx + 1:03d}",
                handle=f"@{handle_base}{suffix.replace(' ', '')}",
                name=f"{name_base}{suffix}",
                niche=niche,
                format_type=fmt,
                subscribers=sub_val,
                uploads_per_week=round(upw, 1),
                avg_duration_min=round(dur, 1),
                monthly_views=mv_val,
                niche_rpm_usd=rpm,
                est_monthly_revenue_usd=est_rev,
                has_digital_product_funnel=has_dp,
                has_instagram_repurpose=has_ig,
                ypp_safety_score=round(min(99.0, max(72.0, ypp_score - (idx % 5))), 1),
                sample_hook=hook,
            )
        )
    return entries


_CATALOG_CACHE = _build_channel_catalog()


def search_faceless_channels(
    niche: str | None = None,
    min_subs: int = 0,
    format_type: str | None = None,
    q: str | None = None,
) -> list[FacelessChannelEntry]:
    res = _CATALOG_CACHE
    if niche and niche.lower() != "all":
        res = [c for c in res if niche.lower() in c.niche.lower()]
    if min_subs > 0:
        res = [c for c in res if c.subscribers >= min_subs]
    if format_type and format_type.lower() != "all":
        res = [c for c in res if format_type.lower() in c.format_type.lower()]
    if q:
        ql = q.lower()
        res = [c for c in res if ql in c.name.lower() or ql in c.handle.lower() or ql in c.niche.lower() or ql in c.sample_hook.lower()]
    return sorted(res, key=lambda c: c.monthly_views, reverse=True)


def find_outliers(niche: str | None = None, q: str | None = None) -> list[OutlierEntry]:
    base = search_faceless_channels(niche=niche, q=q)[:18]
    outliers: list[OutlierEntry] = []
    for idx, ch in enumerate(base):
        median_v = max(4000, int(ch.monthly_views / max(4, ch.uploads_per_week * 4)))
        mult = round(3.4 + ((idx * 13) % 78) / 10.0, 1)
        views = int(median_v * mult)
        vph = max(120, int(views / 72))
        outliers.append(
            OutlierEntry(
                id=f"out_{ch.id}",
                title=ch.sample_hook,
                channel_handle=ch.handle,
                niche=ch.niche,
                views=views,
                channel_median_views=median_v,
                outlier_multiplier=mult,
                vph_estimate=vph,
                duration_sec=int(ch.avg_duration_min * 60),
                hook_anatomy="Contrarian premise + specific numerical tension in first 6 seconds + zero CTA outro.",
                remix_topic=f"Why {ch.sample_hook.lower()} (2026 structural case study)",
            )
        )
    return sorted(outliers, key=lambda o: o.outlier_multiplier, reverse=True)


def analyze_trend(query: str) -> TrendResponse:
    q = query.strip() or "AI faceless channels"
    seed = int(hashlib.md5(q.lower().encode()).hexdigest()[:6], 16)
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    base = 35 + (seed % 25)
    series = []
    for i, m in enumerate(months):
        val = min(100, max(12, int(base + i * 3.8 + ((seed >> (i % 8)) % 14) - 5)))
        series.append({"month": m, "interest": val})

    momentum = series[-1]["interest"]
    yoy = max(18, int(((series[-1]["interest"] - series[0]["interest"]) / max(1, series[0]["interest"])) * 100))
    sat = "Low" if momentum < 65 else ("Medium" if momentum < 85 else "High")
    rpm = round(6.5 + (seed % 90) / 10.0, 2)
    verdict = (
        f"Strong breakout curve (+{yoy}% YoY) with {sat.lower()} creator saturation — ideal for original multi-scene explainers."
        if sat != "High"
        else f"High demand ({momentum}/100) but crowded; differentiate via narrow sub-angles and unique visual style."
    )

    return TrendResponse(
        query=q,
        current_momentum=momentum,
        yoy_growth_pct=yoy,
        saturation_level=sat,  # type: ignore[arg-type]
        est_rpm_usd=rpm,
        verdict=verdict,
        monthly_series=series,
        rising_queries=[
            f"{q} workflow 2026",
            f"how {q} works step by step",
            f"{q} case study mistakes",
            f"{q} vs traditional tools",
        ],
        video_ideas=[
            {"title": f"Why 80% Misunderstand {q} (Visual Breakdown)", "angle": "Contrarian Myth-Buster", "format": "multi_scene"},
            {"title": f"{q} Explained on One Whiteboard in 5 Minutes", "angle": "First-Principles Diagram", "format": "whiteboard"},
            {"title": f"The 60-Second Rule Inside {q}", "angle": "High-Retention Short", "format": "shorts"},
            {"title": f"Two Builders Debate {q} Economics", "angle": "Animated Podcast", "format": "animated_podcast"},
            {"title": f"The Silent Cost Hidden Behind {q}", "angle": "Documentary Case Study", "format": "paper_billions"},
        ],
    )
