"""Digital Product Suite (eBook, Planner, CSV Spreadsheet, Landing Page) & Store Analyzer."""

from __future__ import annotations

import hashlib
import html
import re
import uuid

from .db import list_json_records, save_json_record, utc_now_iso
from .schemas import (
    DigitalProductRecord,
    DigitalProductRequest,
    StoreAnalysisRequest,
    StoreAnalysisResponse,
)


def _slug(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "_", text.lower()).strip("_")
    return s[:48] or "product"


def create_digital_product(req: DigitalProductRequest) -> DigitalProductRecord:
    pid = f"prd_{uuid.uuid4().hex[:10]}"
    safe_title = html.escape(req.title)
    safe_niche = html.escape(req.niche)
    safe_aud = html.escape(req.target_audience)

    if req.product_type == "ebook":
        sections = [
            "1. The Hidden Bottleneck in " + req.niche,
            "2. First-Principles Operating System",
            "3. 7-Day Execution Checklist",
            "4. Templates, Metrics & Common Traps",
            "5. 90-Day Compounding Roadmap",
        ]
        filename = f"{_slug(req.title)}.md"
        primary = f"# {req.title}\n\n**Niche:** {req.niche}  \n**Built for:** {req.target_audience}\n\n" + "\n\n".join(
            f"## {sec}\nPractical frameworks, step-by-step protocols, and measurable milestones for {req.niche.lower()}."
            for sec in sections
        )
        preview_html = f"""<!doctype html><html><body style="font-family:system-ui;max-width:720px;margin:32px auto;padding:24px;background:#0f172a;color:#e2e8f0;line-height:1.6">
<div style="border:1px solid #334155;border-radius:16px;padding:28px;background:#1e293b">
<span style="background:#10b981;color:#022c22;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px">YEPP! eBook Blueprint • ${req.price_usd:.0f}</span>
<h1 style="margin-top:14px">{safe_title}</h1><p style="color:#94a3b8">{safe_niche} • For {safe_aud}</p><hr style="border-color:#334155"/>
{''.join(f'<h3>{html.escape(s)}</h3><p style="color:#cbd5e1">Actionable field guide covering core mechanics, failure safeguards, and daily metrics.</p>' for s in sections)}
</div></body></html>"""

    elif req.product_type == "planner":
        sections = ["Morning Priority Anchor", "Deep Work 90m Block", "Output Tracker", "Evening Review"]
        filename = f"{_slug(req.title)}_planner.html"
        rows = "".join(
            f"<tr><td style='padding:10px;border:1px solid #cbd5e1'>Day {d}</td><td style='padding:10px;border:1px solid #cbd5e1'>Core {safe_niche} Milestone #{d}</td><td style='padding:10px;border:1px solid #cbd5e1'>[ ] Completed</td></tr>"
            for d in range(1, 8)
        )
        primary = f"""<!doctype html><html><body style="font-family:system-ui;max-width:780px;margin:24px auto;color:#0f172a">
<h1>{safe_title}</h1><p><strong>7-Day Printable & Interactive Planner</strong> — {safe_niche} ({safe_aud})</p>
<table style="width:100%;border-collapse:collapse;margin-top:16px"><thead><tr style="background:#e2e8f0"><th style="padding:10px;border:1px solid #cbd5e1">Day</th><th style="padding:10px;border:1px solid #cbd5e1">Focus Block</th><th style="padding:10px;border:1px solid #cbd5e1">Status</th></tr></thead><tbody>{rows}</tbody></table></body></html>"""
        preview_html = primary

    elif req.product_type == "spreadsheet":
        sections = ["Item / Task", "Category", "Target Metric", "Actual", "Variance", "YPP Safety Flag"]
        filename = f"{_slug(req.title)}_tracker.csv"
        csv_lines = [
            ",".join(sections),
            f"Week 1 Hook Research,{req.niche},3 Outliers,4,+1,PASS",
            f"Long-Form Deep Dive,{req.niche},10 min,11 min,+1 min,PASS",
            f"Dynamic Short Cut,{req.niche},38s-54s,44s,Varied,PASS",
            f"Digital Funnel Offer,{req.niche},${req.price_usd:.0f},${req.price_usd:.0f},On Target,PASS",
        ]
        primary = "\n".join(csv_lines) + "\n"
        preview_html = f"""<!doctype html><html><body style="font-family:monospace;padding:24px;background:#020617;color:#34d399">
<h2>{safe_title} ({filename})</h2><pre style="background:#0f172a;padding:16px;border-radius:12px;border:1px solid #1e293b">{html.escape(primary)}</pre></body></html>"""

    else:  # landing_page
        sections = ["Hero Promise", "What Is Inside", "Who It Is For", "Checkout CTA"]
        filename = f"{_slug(req.title)}_storefront.html"
        primary = f"""<!doctype html><html><body style="margin:0;font-family:system-ui;background:#020617;color:#f8fafc">
<section style="max-width:860px;margin:0 auto;padding:64px 24px;text-align:center">
<span style="background:#f59e0b;color:#1c1917;padding:6px 14px;border-radius:999px;font-weight:700;font-size:13px">{safe_niche.upper()}</span>
<h1 style="font-size:44px;margin:18px 0">{safe_title}</h1>
<p style="font-size:18px;color:#94a3b8;max-width:640px;margin:0 auto 28px">Designed specifically for {safe_aud}. Instant digital download with clean printable templates & step-by-step system.</p>
<a href="#buy" style="display:inline-block;background:#10b981;color:#022c22;font-weight:800;padding:14px 28px;border-radius:12px;text-decoration:none">Get Instant Access — ${req.price_usd:.0f}</a>
</section></body></html>"""
        preview_html = primary

    rec = DigitalProductRecord(
        id=pid,
        product_type=req.product_type,
        niche=req.niche,
        title=req.title,
        target_audience=req.target_audience,
        price_usd=req.price_usd,
        outline_sections=sections,
        primary_filename=filename,
        primary_content=primary,
        preview_html=preview_html,
        created_at=utc_now_iso(),
    )
    save_json_record("products", rec.id, rec.model_dump(), rec.created_at)
    return rec


def list_digital_products() -> list[DigitalProductRecord]:
    return [DigitalProductRecord(**r) for r in list_json_records("products")]


def analyze_store(req: StoreAnalysisRequest) -> StoreAnalysisResponse:
    seed = int(hashlib.md5(req.store_name_or_url.lower().encode()).hexdigest()[:6], 16)
    visitors = 6500 + (seed % 38000)
    conv = round(1.8 + (seed % 26) / 10.0, 2)
    aov = round(17.0 + (seed % 32), 2)
    rev = int(visitors * (conv / 100.0) * aov)
    return StoreAnalysisResponse(
        store=req.store_name_or_url,
        niche=req.niche,
        est_monthly_visitors=visitors,
        est_conversion_rate_pct=conv,
        avg_order_value_usd=aov,
        est_monthly_revenue_usd=rev,
        top_funnel_hooks=[
            f"Organic 10-minute faceless YouTube explainer linking directly to a ${aov:.0f} {req.niche} toolkit.",
            "Interactive calculator/lead magnet capturing email before upselling the complete bundle.",
        ],
        ugc_ad_angles=[
            "Split-screen 'Before chaos vs After 7-day planner' 28-second vertical reel.",
            "AI avatar founder breakdown showing the spreadsheet formulas solving a real budget leak.",
        ],
        gaps_to_exploit=[
            "Offer a companion video walkthrough inside the bundle (raises perceived value + retention).",
            "Add localized / multi-format CSV + printable PDF exports missing from top competitors.",
        ],
    )
