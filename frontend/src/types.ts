export type VideoFormat =
  | "multi_scene"
  | "shorts"
  | "whiteboard"
  | "animated_podcast"
  | "ai_avatar"
  | "single_scene";

export type VisualStyle =
  | "paper_billions"
  | "cinematic_noir"
  | "watercolor_storybook"
  | "slate_blueprint"
  | "anime_cel"
  | "whiteboard_sketch"
  | "3d_diorama";

export interface CharacterRecord {
  id: string;
  name: string;
  role: string;
  visual_dna: string;
  palette: string[];
  style: VisualStyle;
  voice_id: string;
  seed: number;
  created_at: string;
}

export interface WordTiming {
  word: string;
  start_sec: number;
  end_sec: number;
}

export interface SceneDescriptor {
  index: number;
  title: string;
  narration: string;
  visual_prompt: string;
  motion_vector:
    | "push_in"
    | "pan_left"
    | "pan_right"
    | "whip_pan"
    | "whiteboard_draw"
    | "podcast_split";
  palette: string[];
  transient_stamp?: string | null;
  stamp_start_sec?: number | null;
  stamp_end_sec?: number | null;
  duration_sec: number;
  start_sec: number;
  end_sec: number;
  geometry_kind:
    | "chart"
    | "orbit"
    | "architecture"
    | "timeline"
    | "dialogue"
    | "sketch";
  word_timings: WordTiming[];
}

export interface PreFlightChecklist {
  zero_cta_passed: boolean;
  zero_cta_violations: string[];
  synthetic_disclosure_required: boolean;
  swap_test_uniqueness_score: number;
  duration_diversity_note: string;
  title_hygiene_ok: boolean;
}

export interface VideoProject {
  id: string;
  title: string;
  title_variants?: string[];
  description: string;
  topic: string;
  format: VideoFormat;
  style: VisualStyle;
  aspect_ratio: "16:9" | "9:16";
  duration_sec: number;
  voice_id: string;
  character_id?: string | null;
  character_name?: string | null;
  scenes: SceneDescriptor[];
  thumbnail_prompt: string;
  preflight: PreFlightChecklist;
  srt_content: string;
  openreel_project: Record<string, unknown>;
  colab_l4_script: string;
  created_at: string;
}

export interface AuditVideoItem {
  id: string;
  title: string;
  views: number;
  duration_sec: number;
  published_at?: string | null;
  is_short: boolean;
  description: string;
  contains_synthetic_media?: boolean | null;
}

export interface DimensionScore {
  key: string;
  name: string;
  score: number;
  max_score: number;
  status: "pass" | "warn" | "fail";
  finding: string;
  recommendation: string;
}

export interface YppAuditReport {
  id: string;
  channel_handle: string;
  source: "live_ytdlp" | "custom_catalog" | "benchmark_preset";
  overall_score: number;
  risk_tier: string;
  total_videos_analyzed: number;
  long_form_count: number;
  shorts_count: number;
  median_views: number;
  avg_views: number;
  dimensions: DimensionScore[];
  top_winners: AuditVideoItem[];
  recent_uploads?: AuditVideoItem[];
  whats_working: string[];
  needs_attention: string[];
  remediation_checklist: string[];
  created_at: string;
}

export interface FacelessChannelEntry {
  id: string;
  handle: string;
  name: string;
  niche: string;
  format_type: string;
  subscribers: number;
  uploads_per_week: number;
  avg_duration_min: number;
  monthly_views: number;
  niche_rpm_usd: number;
  est_monthly_revenue_usd: number;
  has_digital_product_funnel: boolean;
  has_instagram_repurpose: boolean;
  ypp_safety_score: number;
  sample_hook: string;
}

export interface OutlierEntry {
  id: string;
  title: string;
  channel_handle: string;
  niche: string;
  views: number;
  channel_median_views: number;
  outlier_multiplier: number;
  vph_estimate: number;
  duration_sec: number;
  hook_anatomy: string;
  remix_topic: string;
}

export interface TrendResponse {
  query: string;
  current_momentum: number;
  yoy_growth_pct: number;
  saturation_level: "Low" | "Medium" | "High";
  est_rpm_usd: number;
  verdict: string;
  monthly_series: Array<{ month: string; interest: number }>;
  rising_queries: string[];
  video_ideas: Array<{ title: string; angle: string; format: string }>;
}

export interface CoachActionCard {
  action_type:
    | "create_video"
    | "audit_channel"
    | "find_outliers"
    | "create_character"
    | "create_product"
    | "schedule_autopilot";
  label: string;
  summary: string;
  payload: Record<string, unknown>;
  executed: boolean;
  result_summary?: string | null;
}

export interface CoachMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  action_card?: CoachActionCard | null;
  created_at: string;
}

export interface AutopilotSlot {
  id: string;
  channel_handle: string;
  topic: string;
  scheduled_date: string;
  scheduled_time_utc: string;
  format: VideoFormat;
  style: VisualStyle;
  voice_id: string;
  status: "queued" | "ready_for_review" | "built";
  review_ready_at: string;
  video_id?: string | null;
}

export type ProductType = "ebook" | "planner" | "spreadsheet" | "landing_page";

export interface DigitalProductRecord {
  id: string;
  product_type: ProductType;
  niche: string;
  title: string;
  target_audience: string;
  price_usd: number;
  outline_sections: string[];
  primary_filename: string;
  primary_content: string;
  preview_html: string;
  created_at: string;
}

export interface StoreAnalysisResponse {
  store: string;
  niche: string;
  est_monthly_visitors: number;
  est_conversion_rate_pct: number;
  avg_order_value_usd: number;
  est_monthly_revenue_usd: number;
  top_funnel_hooks: string[];
  ugc_ad_angles: string[];
  gaps_to_exploit: string[];
}

export type PromptPlatform =
  | "claude"
  | "chatgpt"
  | "gemini"
  | "notebooklm"
  | "google_flow"
  | "antigravity"
  | "make_com";

export interface PromptGenerateResponse {
  platform: PromptPlatform;
  goal: string;
  compiled_prompt: string;
  usage_notes: string[];
}

export type CreatorArchetype =
  | "on_camera_educator"
  | "video_podcast"
  | "vlog_lifestyle"
  | "gaming_live"
  | "music_artist"
  | "tech_shopping"
  | "kids_family"
  | "faceless_explainer";

export interface CreatorArchetypeMeta {
  id: CreatorArchetype;
  label: string;
  shortLabel: string;
  description: string;
  formats: string[];
  monetizationRails: string[];
  primaryPolicyFocus: string;
}

export const CREATOR_ARCHETYPES: CreatorArchetypeMeta[] = [
  {
    id: "on_camera_educator",
    label: "On-Camera Educator & Essayist",
    shortLabel: "On-Camera",
    description: "Talking-head tutorials, deep essays, and B-roll storytelling with original human voice.",
    formats: ["16:9 Deep Dive", "3-Min Shorts (<=180s)", "Test & Compare Titles"],
    monetizationRails: ["AdSense", "Digital Products", "Memberships", "27-Lang Auto-Dub"],
    primaryPolicyFocus: "Watch-time A/B packaging, B-roll licensing & Synthetic B-roll disclosure",
  },
  {
    id: "video_podcast",
    label: "Video Podcast & Interview Show",
    shortLabel: "Podcasts",
    description: "Multi-cam or animated 2-host conversations clipped into vertical 60s–180s Shorts.",
    formats: ["Long-Form Episodes", "2-Host Split", "3-Min Shorts Clips"],
    monetizationRails: ["AdSense", "Sponsorship Paid Promo", "Memberships", "Hype Boost"],
    primaryPolicyFocus: "Reused Content (transformative edits on guest clips) + Paid Promotion flag",
  },
  {
    id: "vlog_lifestyle",
    label: "Vlog, Lifestyle & Personal Brand",
    shortLabel: "Vlog & Brand",
    description: "Day-in-the-life, travel, fitness & creator communities with Shopping & Jewels.",
    formats: ["16:9 Vlogs", "Vertical Live", "Channel Communities"],
    monetizationRails: ["AdSense", "YouTube Shopping Affiliate", "Live Jewels & Gifts", "Hype"],
    primaryPolicyFocus: "Creator Music licensing, Paid Promo disclosure & Fan Community safety",
  },
  {
    id: "gaming_live",
    label: "Gaming & Live Streamer",
    shortLabel: "Gaming & Live",
    description: "Horizontal gameplay streams, vertical live Shorts feeds & highlight commentary.",
    formats: ["Horizontal Streams", "Vertical Live (Jewels)", "3-Min Highlight Shorts"],
    monetizationRails: ["Vertical Live Jewels & Gifts", "Super Chat", "Memberships", "AdSense"],
    primaryPolicyFocus: "Reused Content (raw silent gameplay fails YPP — add voice/face commentary)",
  },
  {
    id: "music_artist",
    label: "Music, Devotional & Performing Artist",
    shortLabel: "Music & Audio",
    description: "Original songs, lyrical films, live sessions & multi-language devotional channels.",
    formats: ["16:9 Lyrical Film", "Shorts Hooks", "Official Artist Channel"],
    monetizationRails: ["AdSense", "Content ID / Music", "Shopping Merch", "Memberships"],
    primaryPolicyFocus: "Inauthentic Content (avoid static single-image audio loops — animate scenes)",
  },
  {
    id: "tech_shopping",
    label: "Tech Reviews & Shopping Affiliate",
    shortLabel: "Tech & Shopping",
    description: "Product teardowns, software comparisons, and direct YouTube Shopping affiliate tagging.",
    formats: ["16:9 Review", "3-Min Shorts Demo", "Pinned Product Tags"],
    monetizationRails: ["YouTube Shopping Affiliate", "AdSense", "Sponsorships", "Digital Bundles"],
    primaryPolicyFocus: "Paid Promotion checkbox, original hands-on footage & honest YMYL claims",
  },
  {
    id: "kids_family",
    label: "Kids, Family & Animation",
    shortLabel: "Kids & COPPA",
    description: "Educational rhymes, animated moral stories, and family-safe learning series.",
    formats: ["16:9 Story Series", "Character-Locked Animation", "Shorts"],
    monetizationRails: ["AdSense (Non-Personalized)", "Channel Merch", "Parent Guides"],
    primaryPolicyFocus: "COPPA 'Made for Kids' flag (disables personalized ads, comments & Hype)",
  },
  {
    id: "faceless_explainer",
    label: "Faceless & Visual Explainer Studio",
    shortLabel: "Faceless Studio",
    description: "Scripted documentaries, whiteboards, and stylized motion essays without appearing on camera.",
    formats: ["Multi-Scene Essay", "Whiteboard Sketch", "3-Min Vertical"],
    monetizationRails: ["AdSense", "Digital Products", "27-Lang Auto-Dub", "Shopping"],
    primaryPolicyFocus: "July 2025 Inauthentic Content (Swap-Test variance) + Synthetic Disclosure",
  },
];

export type StudioTab =
  | "welcome"
  | "dashboard"
  | "ytlens"
  | "video"
  | "auditor"
  | "research"
  | "coach"
  | "autopilot"
  | "products"
  | "prompts";

export interface HealthResponse {
  ok: boolean;
  version: string;
  mcp_endpoint: string;
  llm_mode: string;
}

export interface CharacterCreateRequest {
  name: string;
  role: string;
  visual_dna: string;
  palette: string[];
  style: VisualStyle;
  voice_id: string;
}

export interface VideoCreateRequest {
  topic: string;
  format: VideoFormat;
  style: VisualStyle;
  duration_minutes: number;
  voice_id: string;
  character_id?: string | null;
  custom_script?: string | null;
  enforce_zero_cta: boolean;
}

export interface YppAuditRequest {
  handle_or_url: string;
  videos?: AuditVideoItem[] | null;
  use_live_ytdlp: boolean;
}

export interface AutopilotScheduleRequest {
  channel_handle: string;
  niche: string;
  topics: string[];
  days_of_week: string[];
  post_time_utc: string;
  posts_per_day: number;
  format: VideoFormat;
  style: VisualStyle;
  voice_id: string;
  thumbnail_style_note: string;
}

export interface DigitalProductRequest {
  product_type: ProductType;
  niche: string;
  title: string;
  target_audience: string;
  price_usd: number;
}

export type PromptGoal =
  | "faceless_video"
  | "digital_product"
  | "thumbnail_poster"
  | "channel_automation"
  | "ugc_ad";

export interface PromptGenerateRequest {
  platform: PromptPlatform;
  goal: PromptGoal;
  topic: string;
  tone: string;
  aspect_ratio: "16:9" | "9:16" | "1:1";
}
