"""YEPP! 7-Dimension Existential YPP Readiness & AI Inauthentic-Content Auditor."""

from __future__ import annotations

import re
import statistics
import uuid
from collections import Counter
from typing import Any

from .db import save_json_record, utc_now_iso
from .schemas import AuditVideoItem, DimensionScore, YppAuditReport

CTA_PATTERNS = [
    r"\bsubscribe\b",
    r"\bhit the bell\b",
    r"\bnotification bell\b",
    r"\bsmash that like\b",
    r"\blike and subscribe\b",
    r"\blike, share\b",
    r"\bfollow for more\b",
    r"\bdon'?t forget to like\b",
    r"சப்ஸ்கிரைப்",
    r"லைக் பண்ணுங்க",
    r"பெல் பட்டன்",
]

YMYL_UNHEDGED_PATTERNS = [
    r"\bguaranteed returns\b",
    r"\b100%\s*cure\b",
    r"\bfinancial advisor\b",
    r"\bget rich quick\b",
    r"\bguaranteed profit\b",
]

TAMIL_HARD_SANDHI_ENDINGS = ("க்", "ச்", "த்", "ப்")


def assert_zero_cta(text: str) -> tuple[bool, list[str]]:
    """Return (passed, violations) enforcing the Strict Zero-CTA Invariant."""
    if not text:
        return True, []
    violations: list[str] = []
    for pat in CTA_PATTERNS:
        for m in re.finditer(pat, text, flags=re.IGNORECASE):
            token = m.group(0)
            if token not in violations:
                violations.append(token)
    return len(violations) == 0, violations


def _normalize_title(title: str) -> str:
    t = re.sub(r"\[[^\]]*\]|\([^)]*\)", "", title.lower())
    t = re.sub(r"[^\w\s]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def _status_from_score(score: float) -> str:
    if score >= 7.5:
        return "pass"
    if score >= 5.0:
        return "warn"
    return "fail"


def _fetch_live_ytdlp_catalog(handle_or_url: str) -> list[AuditVideoItem] | None:
    """Zero-quota public catalog extraction via yt-dlp."""
    try:
        import yt_dlp  # type: ignore
    except Exception:
        return None

    clean = handle_or_url.strip()
    if clean.startswith("http://") or clean.startswith("https://"):
        base_url = clean.rstrip("/")
    else:
        handle = clean if clean.startswith("@") else f"@{clean}"
        base_url = f"https://www.youtube.com/{handle}"

    items: list[AuditVideoItem] = []
    seen_ids: set[str] = set()
    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "playlistend": 35,
        "socket_timeout": 8,
    }
    for tab, is_short_tab in [("/videos", False), ("/shorts", True)]:
        try:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(base_url + tab, download=False)
            for entry in (info or {}).get("entries") or []:
                vid = str(entry.get("id") or "")
                if not vid or vid in seen_ids:
                    continue
                seen_ids.add(vid)
                dur = int(entry.get("duration") or (45 if is_short_tab else 360))
                items.append(
                    AuditVideoItem(
                        id=vid,
                        title=str(entry.get("title") or "Untitled"),
                        views=int(entry.get("view_count") or 0),
                        duration_sec=dur,
                        published_at=entry.get("upload_date"),
                        is_short=is_short_tab or dur <= 61,
                        description=str(entry.get("description") or ""),
                    )
                )
        except Exception:
            continue
    return items or None


def _benchmark_preset_catalog(handle_or_url: str) -> list[AuditVideoItem]:
    """Deterministic representative catalog when offline or handle is unresolvable."""
    tag = handle_or_url.strip().lstrip("@") or "DemoChannel"
    return [
        AuditVideoItem(id=f"{tag}_v1", title=f"Why 90% of {tag} Systems Fail Before Month 3", views=48200, duration_sec=612, published_at="20261201", is_short=False, contains_synthetic_media=True),
        AuditVideoItem(id=f"{tag}_v2", title=f"The Hidden Architecture Behind {tag} Growth", views=19400, duration_sec=540, published_at="20261128", is_short=False, contains_synthetic_media=True),
        AuditVideoItem(id=f"{tag}_v3", title=f"3 Mental Models That Rewire Daily Focus", views=12100, duration_sec=495, published_at="20261124", is_short=False, contains_synthetic_media=True),
        AuditVideoItem(id=f"{tag}_v4", title=f"How Compounding Decisions Beat Raw Speed", views=8700, duration_sec=710, published_at="20261120", is_short=False, contains_synthetic_media=True),
        AuditVideoItem(id=f"{tag}_s1", title=f"{tag} Dawn Habit #1", views=9400, duration_sec=38, published_at="20261202", is_short=True, contains_synthetic_media=True),
        AuditVideoItem(id=f"{tag}_s2", title=f"Micro-Shift for Deep Work", views=4100, duration_sec=44, published_at="20261129", is_short=True, contains_synthetic_media=True),
        AuditVideoItem(id=f"{tag}_s3", title=f"Why Most Trackers Break After Week 2", views=2300, duration_sec=52, published_at="20261125", is_short=True, contains_synthetic_media=True),
        AuditVideoItem(id=f"{tag}_s4", title=f"Silent Focus Protocol Explained", views=6800, duration_sec=33, published_at="20261121", is_short=True, contains_synthetic_media=True),
    ]


def audit_channel_catalog(
    handle_or_url: str,
    videos: list[AuditVideoItem] | None = None,
    use_live_ytdlp: bool = True,
    persist: bool = True,
) -> YppAuditReport:
    """Evaluate a channel across the 7 YEPP! Existential YPP dimensions."""
    source = "custom_catalog"
    catalog = videos
    if catalog is None:
        if use_live_ytdlp:
            live = _fetch_live_ytdlp_catalog(handle_or_url)
            if live:
                catalog = live
                source = "live_ytdlp"
        if catalog is None:
            catalog = _benchmark_preset_catalog(handle_or_url)
            source = "benchmark_preset"

    total = len(catalog)
    long_forms = [v for v in catalog if not v.is_short]
    shorts = [v for v in catalog if v.is_short]
    views_list = [v.views for v in catalog] or [0]
    median_views = int(statistics.median(views_list))
    avg_views = int(sum(views_list) / len(views_list))

    # 1. Upload Velocity & Anti-Farm
    date_counts = Counter(v.published_at for v in catalog if v.published_at)
    max_same_day = max(date_counts.values()) if date_counts else 1
    vel_score = 10.0
    if max_same_day > 10:
        vel_score = 2.0
    elif max_same_day > 3:
        vel_score = 6.0
    elif max_same_day > 2:
        vel_score = 8.0
    vel_dim = DimensionScore(
        key="upload_velocity",
        name="Upload Velocity & Anti-Farm",
        score=vel_score,
        status=_status_from_score(vel_score),
        finding=f"Peak single-day cluster: {max_same_day} upload(s) across {total} inspected videos.",
        recommendation="Cap public releases at <= 2 videos/day with staggered review buffers to prevent spam-farm triggers.",
    )

    # 2. Template & Duration Diversity ("Swap Test")
    short_durs = Counter(v.duration_sec for v in shorts)
    rigid_short_share = (max(short_durs.values()) / len(shorts)) if shorts else 0.0
    prefix_counts = Counter(v.title[:18].lower() for v in catalog)
    max_prefix_share = (max(prefix_counts.values()) / total) if total else 0.0
    div_score = 10.0
    if shorts and max(short_durs.values()) >= 8 and rigid_short_share >= 0.25:
        div_score -= 4.5
    elif shorts and rigid_short_share >= 0.5 and len(shorts) >= 4:
        div_score -= 2.5
    if max_prefix_share > 0.55 and total >= 4:
        div_score -= 3.5
    div_score = max(0.0, round(div_score, 1))
    div_dim = DimensionScore(
        key="template_diversity",
        name='Template & Duration Diversity ("Swap Test")',
        score=div_score,
        status=_status_from_score(div_score),
        finding=f"Top title prefix share: {max_prefix_share:.0%}; peak identical Short duration share: {rigid_short_share:.0%}.",
        recommendation="Use dynamic phrase-boundary durations (27s–57s Shorts) and distinct topic-led title hooks.",
    )

    # 3. Zero Duplicates & Self-Reuse
    norm_titles = [_normalize_title(v.title) for v in catalog]
    dup_titles = sum(c - 1 for c in Counter(norm_titles).values() if c > 1)
    compilation_count = sum(1 for v in long_forms if v.duration_sec >= 2400)
    comp_ratio = (compilation_count / len(long_forms)) if long_forms else 0.0
    dup_score = 10.0 - min(6.0, dup_titles * 2.0) - (3.0 if comp_ratio > 0.2 else 0.0)
    dup_score = max(0.0, round(dup_score, 1))
    dup_dim = DimensionScore(
        key="zero_duplicates",
        name="Zero Duplicates & Self-Reuse",
        score=dup_score,
        status=_status_from_score(dup_score),
        finding=f"Normalized title collisions: {dup_titles}; >=40m compilation ratio: {comp_ratio:.0%}.",
        recommendation="Keep only the latest remaster Public; differentiate legitimate editions clearly and delete clones.",
    )

    # 4. Title, Tamil Sandhi & Hashtag Hygiene
    hygiene_issues = 0
    for v in catalog:
        t = v.title.strip()
        words = t.split()
        if len(t) >= 98 and words and len(words[-1]) <= 2:
            hygiene_issues += 1
        if t.endswith(TAMIL_HARD_SANDHI_ENDINGS):
            hygiene_issues += 1
        if re.search(r"#(viral|trending|fyp)\b", f"{t} {v.description}", re.I):
            hygiene_issues += 1
        if t.count("#") > 3 or v.description.count("#") > 12:
            hygiene_issues += 1
    hyg_score = max(0.0, round(10.0 - min(8.0, hygiene_issues * 1.5), 1))
    hyg_dim = DimensionScore(
        key="title_hygiene",
        name="Title, Sandhi & Hashtag Hygiene",
        score=hyg_score,
        status=_status_from_score(hyg_score),
        finding=f"Detected {hygiene_issues} title truncation, Tamil sandhi cutoff, or hashtag spam issue(s).",
        recommendation="Avoid 100-char mid-word cuts, #viral/#fyp spam tags, and >5 hashtags per description.",
    )

    # 5. Synthetic Media Disclosure Compliance
    disclosed = [v for v in catalog if v.contains_synthetic_media is True]
    explicit_false = [v for v in catalog if v.contains_synthetic_media is False]
    if disclosed and len(disclosed) == total:
        syn_score = 10.0
        syn_finding = f"All {total} checked videos carry synthetic-media disclosure metadata."
    elif explicit_false and len(explicit_false) == total:
        syn_score = 6.0
        syn_finding = "No synthetic-media flags detected; ensure realistic AI visuals/voices are disclosed in Studio."
    else:
        syn_score = 7.5
        syn_finding = f"{len(disclosed)}/{total} items explicitly marked synthetic; Studio OAuth check advised for remaining."
    syn_dim = DimensionScore(
        key="synthetic_disclosure",
        name="Synthetic Media Disclosure",
        score=syn_score,
        status=_status_from_score(syn_score),
        finding=syn_finding,
        recommendation="Enable 'Altered or synthetic content' in YouTube Studio whenever realistic AI scenes or voices appear.",
    )

    # 6. Catalog Reach & Dead-Short Drag
    low_reach = sum(1 for v in catalog if v.views < 10)
    dead_shorts = sum(1 for v in shorts if v.views < 100)
    low_ratio = (low_reach / total) if total else 0.0
    dead_short_ratio = (dead_shorts / len(shorts)) if shorts else 0.0
    reach_score = 10.0
    if low_ratio > 0.35:
        reach_score -= 4.0
    elif low_ratio > 0.15:
        reach_score -= 2.0
    if dead_short_ratio > 0.5 and len(shorts) >= 4:
        reach_score -= 2.5
    reach_score = max(0.0, round(reach_score, 1))
    reach_dim = DimensionScore(
        key="catalog_reach",
        name="Catalog Reach & Dead-Short Drag",
        score=reach_score,
        status=_status_from_score(reach_score),
        finding=f"Median views: {median_views:,}; <10-view throttling share: {low_ratio:.0%}.",
        recommendation="Prune or unlist chronically stalled Shorts (<100 views >14d) and invest in outlier topic hooks.",
    )

    # 7. Policy, YMYL & Zero-CTA Purity
    cta_hits = 0
    ymyl_hits = 0
    for v in catalog:
        combined = f"{v.title} {v.description}"
        ok, _ = assert_zero_cta(combined)
        if not ok:
            cta_hits += 1
        if any(re.search(p, combined, re.I) for p in YMYL_UNHEDGED_PATTERNS):
            ymyl_hits += 1
    pol_score = max(0.0, round(10.0 - min(6.0, cta_hits * 2.0) - min(4.0, ymyl_hits * 2.0), 1))
    pol_dim = DimensionScore(
        key="policy_zero_cta",
        name="Policy, YMYL & Zero-CTA Purity",
        score=pol_score,
        status=_status_from_score(pol_score),
        finding=f"Zero-CTA violations: {cta_hits}; unhedged YMYL triggers: {ymyl_hits}.",
        recommendation="Strip all subscribe/like/bell begging and hedge financial/health claims with educational framing.",
    )

    dimensions = [vel_dim, div_dim, dup_dim, hyg_dim, syn_dim, reach_dim, pol_dim]
    overall = round((sum(d.score for d in dimensions) / 70.0) * 100.0, 1)

    if overall >= 75.0:
        tier = "Low Risk (YPP-Ready Clean)"
    elif overall >= 52.0:
        tier = "Moderate Risk (Cleanup Advised)"
    else:
        tier = "High Risk (Inauthentic / Repetitious Content Flag)"

    top_winners = sorted(catalog, key=lambda v: v.views, reverse=True)[:3]
    whats_working = [d.finding for d in dimensions if d.status == "pass"] or [
        f"Top performing video reached {top_winners[0].views:,} views." if top_winners else "Catalog baseline established."
    ]
    needs_attention = [f"{d.name}: {d.finding}" for d in dimensions if d.status != "pass"]
    remediation = [d.recommendation for d in dimensions if d.status != "pass"] or [
        "Maintain <= 2 posts/day cadence, Zero-CTA scripts, and explicit synthetic media disclosure."
    ]

    report = YppAuditReport(
        id=f"aud_{uuid.uuid4().hex[:10]}",
        channel_handle=handle_or_url if handle_or_url.startswith("@") else f"@{handle_or_url.lstrip('@')}",
        source=source,  # type: ignore[arg-type]
        overall_score=overall,
        risk_tier=tier,  # type: ignore[arg-type]
        total_videos_analyzed=total,
        long_form_count=len(long_forms),
        shorts_count=len(shorts),
        median_views=median_views,
        avg_views=avg_views,
        dimensions=dimensions,
        top_winners=top_winners,
        recent_uploads=catalog[:16],
        whats_working=whats_working,
        needs_attention=needs_attention,
        remediation_checklist=remediation,
        created_at=utc_now_iso(),
    )

    if persist:
        save_json_record(
            "audits",
            report.id,
            report.model_dump(),
            report.created_at,
            extra_cols={"channel_handle": report.channel_handle},
        )
    return report
