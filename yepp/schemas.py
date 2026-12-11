"""Locked Pydantic v2 request/response contracts for all 8 YEPP! modules."""

from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


VideoFormat = Literal[
    "multi_scene",
    "shorts",
    "whiteboard",
    "animated_podcast",
    "ai_avatar",
    "single_scene",
]

VisualStyle = Literal[
    "paper_billions",
    "cinematic_noir",
    "watercolor_storybook",
    "slate_blueprint",
    "anime_cel",
    "whiteboard_sketch",
    "3d_diorama",
]


# --- 1. Characters & Video Studio ---

class CharacterCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    role: str = Field(default="Narrator / Host", max_length=120)
    visual_dna: str = Field(..., min_length=3, max_length=500)
    palette: list[str] = Field(default_factory=lambda: ["#10b981", "#f59e0b", "#0f172a"])
    style: VisualStyle = "paper_billions"
    voice_id: str = "am_michael"


class CharacterRecord(CharacterCreateRequest):
    id: str
    seed: int
    created_at: str


class WordTiming(BaseModel):
    word: str
    start_sec: float
    end_sec: float


class SceneDescriptor(BaseModel):
    index: int
    title: str
    narration: str
    visual_prompt: str
    motion_vector: Literal["push_in", "pan_left", "pan_right", "whip_pan", "whiteboard_draw", "podcast_split"]
    palette: list[str]
    transient_stamp: Optional[str] = None
    stamp_start_sec: Optional[float] = None
    stamp_end_sec: Optional[float] = None
    duration_sec: float
    start_sec: float
    end_sec: float
    geometry_kind: Literal["chart", "orbit", "architecture", "timeline", "dialogue", "sketch"]
    word_timings: list[WordTiming] = Field(default_factory=list)


class PreFlightChecklist(BaseModel):
    zero_cta_passed: bool
    zero_cta_violations: list[str] = Field(default_factory=list)
    synthetic_disclosure_required: bool = True
    swap_test_uniqueness_score: float
    duration_diversity_note: str
    title_hygiene_ok: bool


class VideoCreateRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=300)
    format: VideoFormat = "multi_scene"
    style: VisualStyle = "paper_billions"
    duration_minutes: float = Field(default=3.0, ge=0.25, le=60.0)
    voice_id: str = "am_michael"
    character_id: Optional[str] = None
    custom_script: Optional[str] = None
    enforce_zero_cta: bool = True


class VideoProject(BaseModel):
    id: str
    title: str
    title_variants: list[str] = Field(default_factory=list)
    description: str
    topic: str
    format: VideoFormat
    style: VisualStyle
    aspect_ratio: Literal["16:9", "9:16"]
    duration_sec: float
    voice_id: str
    character_id: Optional[str] = None
    character_name: Optional[str] = None
    scenes: list[SceneDescriptor]
    thumbnail_prompt: str
    preflight: PreFlightChecklist
    srt_content: str
    openreel_project: dict[str, Any]
    colab_l4_script: str
    created_at: str


# --- 2. YEPP! 7-Dimension Auditor ---

class AuditVideoItem(BaseModel):
    id: str
    title: str
    views: int = 0
    duration_sec: int = 180
    published_at: Optional[str] = None
    is_short: bool = False
    description: str = ""
    contains_synthetic_media: Optional[bool] = None


class YppAuditRequest(BaseModel):
    handle_or_url: str = Field(..., min_length=1)
    videos: Optional[list[AuditVideoItem]] = None
    use_live_ytdlp: bool = True


class DimensionScore(BaseModel):
    key: str
    name: str
    score: float
    max_score: float = 10.0
    status: Literal["pass", "warn", "fail"]
    finding: str
    recommendation: str


class YppAuditReport(BaseModel):
    id: str
    channel_handle: str
    source: Literal["live_ytdlp", "custom_catalog", "benchmark_preset"]
    overall_score: float
    risk_tier: Literal["Low Risk (YPP-Ready Clean)", "Moderate Risk (Cleanup Advised)", "High Risk (Inauthentic / Repetitious Content Flag)"]
    total_videos_analyzed: int
    long_form_count: int
    shorts_count: int
    median_views: int
    avg_views: int
    dimensions: list[DimensionScore]
    top_winners: list[AuditVideoItem]
    recent_uploads: list[AuditVideoItem] = Field(default_factory=list)
    whats_working: list[str]
    needs_attention: list[str]
    remediation_checklist: list[str]
    created_at: str


# --- 3. Research & Discovery Intelligence ---

class FacelessChannelEntry(BaseModel):
    id: str
    handle: str
    name: str
    niche: str
    format_type: str
    subscribers: int
    uploads_per_week: float
    avg_duration_min: float
    monthly_views: int
    niche_rpm_usd: float
    est_monthly_revenue_usd: int
    has_digital_product_funnel: bool
    has_instagram_repurpose: bool
    ypp_safety_score: float
    sample_hook: str


class OutlierEntry(BaseModel):
    id: str
    title: str
    channel_handle: str
    niche: str
    views: int
    channel_median_views: int
    outlier_multiplier: float
    vph_estimate: int
    duration_sec: int
    hook_anatomy: str
    remix_topic: str


class TrendResponse(BaseModel):
    query: str
    current_momentum: int
    yoy_growth_pct: int
    saturation_level: Literal["Low", "Medium", "High"]
    est_rpm_usd: float
    verdict: str
    monthly_series: list[dict[str, Any]]
    rising_queries: list[str]
    video_ideas: list[dict[str, str]]


# --- 4. AI Coach ---

class CoachActionCard(BaseModel):
    action_type: Literal["create_video", "audit_channel", "find_outliers", "create_character", "create_product", "schedule_autopilot"]
    label: str
    summary: str
    payload: dict[str, Any]
    executed: bool = False
    result_summary: Optional[str] = None


class CoachChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    execute_immediately: bool = False


class CoachMessage(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    action_card: Optional[CoachActionCard] = None
    created_at: str


# --- 5. Autopilot Scheduler ---

class AutopilotScheduleRequest(BaseModel):
    channel_handle: str = "@MyFacelessChannel"
    niche: str = "Mind & AI Workflows"
    topics: list[str] = Field(..., min_length=1, max_length=30)
    days_of_week: list[str] = Field(default_factory=lambda: ["Mon", "Wed", "Fri"])
    post_time_utc: str = "13:30"
    posts_per_day: int = Field(default=1, ge=1, le=2)
    format: VideoFormat = "multi_scene"
    style: VisualStyle = "paper_billions"
    voice_id: str = "am_michael"
    thumbnail_style_note: str = "50/50 high-contrast bold typography + dramatic rim-lit subject"


class AutopilotSlot(BaseModel):
    id: str
    channel_handle: str
    topic: str
    scheduled_date: str
    scheduled_time_utc: str
    format: VideoFormat
    style: VisualStyle
    voice_id: str
    status: Literal["queued", "ready_for_review", "built"]
    review_ready_at: str
    video_id: Optional[str] = None


# --- 6. Digital Product Suite & Store Analyzer ---

ProductType = Literal["ebook", "planner", "spreadsheet", "landing_page"]


class DigitalProductRequest(BaseModel):
    product_type: ProductType
    niche: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=2, max_length=140)
    target_audience: str = "Solo creators and working professionals"
    price_usd: float = Field(default=19.0, ge=0.0, le=999.0)


class DigitalProductRecord(BaseModel):
    id: str
    product_type: ProductType
    niche: str
    title: str
    target_audience: str
    price_usd: float
    outline_sections: list[str]
    primary_filename: str
    primary_content: str
    preview_html: str
    created_at: str


class StoreAnalysisRequest(BaseModel):
    store_name_or_url: str = Field(..., min_length=2, max_length=200)
    niche: str = "Productivity Planners"


class StoreAnalysisResponse(BaseModel):
    store: str
    niche: str
    est_monthly_visitors: int
    est_conversion_rate_pct: float
    avg_order_value_usd: float
    est_monthly_revenue_usd: int
    top_funnel_hooks: list[str]
    ugc_ad_angles: list[str]
    gaps_to_exploit: list[str]


# --- 7. AI Prompt Generator ---

PromptPlatform = Literal[
    "claude",
    "chatgpt",
    "gemini",
    "notebooklm",
    "google_flow",
    "antigravity",
    "make_com",
]


class PromptGenerateRequest(BaseModel):
    platform: PromptPlatform
    goal: Literal["faceless_video", "digital_product", "thumbnail_poster", "channel_automation", "ugc_ad"]
    topic: str = Field(..., min_length=2, max_length=240)
    tone: str = "Clear, insightful, zero fluff, zero CTA"
    aspect_ratio: Literal["16:9", "9:16", "1:1"] = "16:9"


class PromptGenerateResponse(BaseModel):
    platform: PromptPlatform
    goal: str
    compiled_prompt: str
    usage_notes: list[str]
