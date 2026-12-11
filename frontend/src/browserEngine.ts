import type {
  AutopilotScheduleRequest,
  AutopilotSlot,
  CharacterCreateRequest,
  CharacterRecord,
  CoachActionCard,
  CoachMessage,
  DigitalProductRecord,
  DigitalProductRequest,
  DimensionScore,
  FacelessChannelEntry,
  HealthResponse,
  OutlierEntry,
  PromptGenerateRequest,
  PromptGenerateResponse,
  SceneDescriptor,
  StoreAnalysisResponse,
  TrendResponse,
  VideoCreateRequest,
  VideoProject,
  VisualStyle,
  WordTiming,
  YppAuditReport,
  YppAuditRequest,
} from "./types";

const KEYS = {
  videos: "yepp_studio_v1_videos",
  characters: "yepp_studio_v1_characters",
  audits: "yepp_studio_v1_audits",
  coach: "yepp_studio_v1_coach",
  autopilot: "yepp_studio_v1_autopilot",
  products: "yepp_studio_v1_products",
};

const STYLE_PALETTES: Record<VisualStyle, string[]> = {
  paper_billions: ["#f59e0b", "#10b981", "#0f766e", "#fffbeb"],
  cinematic_noir: ["#38bdf8", "#0f172a", "#f43f5e", "#e2e8f0"],
  watercolor_storybook: ["#fb7185", "#34d399", "#fbbf24", "#fef3c7"],
  slate_blueprint: ["#38bdf8", "#020617", "#22d3ee", "#94a3b8"],
  anime_cel: ["#a855f7", "#ec4899", "#38bdf8", "#fdf4ff"],
  whiteboard_sketch: ["#0f172a", "#2563eb", "#dc2626", "#f8fafc"],
  "3d_diorama": ["#10b981", "#6366f1", "#f59e0b", "#ecfeff"],
};

const CTA_REGEXES = [
  /\bsubscribe\b/gi,
  /\bhit the bell\b/gi,
  /\bnotification bell\b/gi,
  /\bsmash that like\b/gi,
  /\blike and subscribe\b/gi,
  /\bfollow for more\b/gi,
  /\bdon'?t forget to like\b/gi,
];

function nowIso(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function hashNum(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function readStore<T>(key: string, seedFn?: () => T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as T[];
    }
  } catch {
    // ignore storage errors
  }
  const initial = seedFn ? seedFn() : [];
  if (initial.length > 0) writeStore(key, initial);
  return initial;
}

function writeStore<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

function assertZeroCta(text: string): { passed: boolean; violations: string[] } {
  const violations: string[] = [];
  for (const re of CTA_REGEXES) {
    const matches = text.match(re);
    if (matches) {
      for (const m of matches) {
        if (!violations.includes(m)) violations.push(m);
      }
    }
  }
  return { passed: violations.length === 0, violations };
}

function formatSrtTs(sec: number): string {
  const ms = Math.round(Math.max(0, sec) * 1000);
  const hrs = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

function buildWordTimings(narration: string, startSec: number, durationSec: number): WordTiming[] {
  const words = narration.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const step = durationSec / words.length;
  return words.map((word, idx) => ({
    word,
    start_sec: Number((startSec + idx * step).toFixed(2)),
    end_sec: Number((startSec + (idx + 1) * step).toFixed(2)),
  }));
}

function synthesizeVideo(req: VideoCreateRequest): VideoProject {
  const chars = readStore<CharacterRecord>(KEYS.characters);
  const char = req.character_id ? chars.find((c) => c.id === req.character_id) ?? null : null;
  const aspect: "16:9" | "9:16" = req.format === "shorts" ? "9:16" : "16:9";
  const palette = char?.palette ?? STYLE_PALETTES[req.style] ?? STYLE_PALETTES.paper_billions;

  let targetSec = Math.max(15, req.duration_minutes * 60);
  let numScenes = Math.min(10, Math.max(4, Math.round(req.duration_minutes * 1.5)));
  if (req.format === "shorts") {
    targetSec = Math.min(58, Math.max(28, targetSec));
    numScenes = 4;
  } else if (req.format === "single_scene") {
    numScenes = 1;
  }

  const customLines = req.custom_script
    ? req.custom_script.split(/\n+/).map((s) => s.trim()).filter(Boolean)
    : [];
  if (customLines.length > 0) numScenes = customLines.length;

  const beats: Array<{ title: string; stamp: string; geom: SceneDescriptor["geometry_kind"] }> = [
    { title: "Hook & Hidden Tension", stamp: "THE HOOK", geom: "chart" },
    { title: "Why Conventional Wisdom Breaks", stamp: "COMMON MYTH", geom: "architecture" },
    { title: "Core Mechanism Revealed", stamp: "THE MECHANISM", geom: "orbit" },
    { title: "Real-World Case Comparison", stamp: "CASE PROOF", geom: "timeline" },
    { title: "Step-by-Step Operating Protocol", stamp: "THE PROTOCOL", geom: "sketch" },
    { title: "Compounding 90-Day Outcome", stamp: "90-DAY SHIFT", geom: "timeline" },
  ];
  const motions: SceneDescriptor["motion_vector"][] =
    req.format === "whiteboard"
      ? ["whiteboard_draw"]
      : req.format === "animated_podcast"
        ? ["podcast_split"]
        : ["push_in", "pan_right", "whip_pan", "pan_left"];

  const perScene = Number((targetSec / Math.max(1, numScenes)).toFixed(2));
  const scenes: SceneDescriptor[] = [];
  const srtBlocks: string[] = [];
  let cursor = 0;

  for (let i = 0; i < numScenes; i++) {
    const b = beats[i % beats.length];
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + perScene).toFixed(2));
    cursor = end;

    let narration =
      customLines[i] ??
      (i === 0
        ? `Most people misread ${req.topic} because they focus on surface outcomes instead of the underlying incentive loop.`
        : i === numScenes - 1
          ? `Once you apply this constraint to ${req.topic}, progress stops relying on willpower and compounds automatically.`
          : `In stage ${i + 1} of ${req.topic}, small structural changes consistently outperform brute-force effort.`);

    if (req.enforce_zero_cta) {
      for (const re of CTA_REGEXES) narration = narration.replace(re, "").trim();
    }

    const geom: SceneDescriptor["geometry_kind"] =
      req.format === "whiteboard" ? "sketch" : req.format === "animated_podcast" ? "dialogue" : b.geom;

    scenes.push({
      index: i + 1,
      title: b.title,
      narration,
      visual_prompt: `${char ? `Character ${char.name} (seed ${char.seed}): ` : ""}${req.style} illustration of ${b.title.toLowerCase()} for '${req.topic}'`,
      motion_vector: motions[i % motions.length],
      palette,
      transient_stamp: i === 0 || i % 2 === 1 ? b.stamp : null,
      stamp_start_sec: i === 0 || i % 2 === 1 ? Number((start + 0.4).toFixed(2)) : null,
      stamp_end_sec: i === 0 || i % 2 === 1 ? Number(Math.min(end, start + 2.4).toFixed(2)) : null,
      duration_sec: perScene,
      start_sec: start,
      end_sec: end,
      geometry_kind: geom,
      word_timings: buildWordTimings(narration, start, perScene),
    });

    srtBlocks.push(`${i + 1}\n${formatSrtTs(start)} --> ${formatSrtTs(end)}\n${narration}\n`);
  }

  const title = `${req.topic} — The Structural Breakdown`;
  const description = `An analytical visual breakdown of ${req.topic}. Built with YEPP! clean storytelling architecture (Zero-CTA compliant).`;
  const ctaCheck = assertZeroCta(`${title}\n${description}\n${scenes.map((s) => s.narration).join("\n")}`);
  const id = uid("vid");
  const w = aspect === "9:16" ? 1080 : 1920;
  const h = aspect === "9:16" ? 1920 : 1080;

  return {
    id,
    title,
    description,
    topic: req.topic,
    format: req.format,
    style: req.style,
    aspect_ratio: aspect,
    duration_sec: Number(cursor.toFixed(2)),
    voice_id: req.voice_id,
    character_id: char?.id ?? null,
    character_name: char?.name ?? null,
    scenes,
    thumbnail_prompt: `50/50 cinematic poster for '${req.topic}': left monumental 3-word gold title, right dramatic ${req.style} subject with warm rim light, zero UI icons.`,
    preflight: {
      zero_cta_passed: ctaCheck.passed,
      zero_cta_violations: ctaCheck.violations,
      synthetic_disclosure_required: true,
      swap_test_uniqueness_score: Number(Math.min(100, 66 + new Set(scenes.map((s) => s.motion_vector)).size * 7 + new Set(scenes.map((s) => s.geometry_kind)).size * 5).toFixed(1)),
      duration_diversity_note: `Dynamic ${cursor.toFixed(1)}s runtime across ${scenes.length} varied scenes (${aspect}).`,
      title_hygiene_ok: title.length <= 95 && !title.includes("#"),
    },
    srt_content: srtBlocks.join("\n"),
    openreel_project: {
      schemaVersion: "1.2.0",
      projectId: id,
      name: title,
      canvas: { width: w, height: h, fps: 30 },
      tracks: [
        {
          id: "track-visuals",
          type: "video",
          clips: scenes.map((s) => ({
            id: `clip-${s.index}`,
            start: s.start_sec,
            duration: s.duration_sec,
            prompt: s.visual_prompt,
            motion: s.motion_vector,
            stamp: s.transient_stamp,
          })),
        },
        {
          id: "track-captions",
          type: "captions",
          clips: scenes.map((s) => ({
            id: `cap-${s.index}`,
            start: s.start_sec,
            duration: s.duration_sec,
            text: s.narration,
          })),
        },
      ],
    },
    colab_l4_script: `#!/usr/bin/env python3\n# Colab L4 Cloud Render Script for ${id} (${title})\nprint("Dispatching YEPP! cloud render for ${id} at ${w}x${h} @ 30fps")\n`,
    created_at: nowIso(),
  };
}

const NICHES: Array<[string, number]> = [
  ["Money & Finance", 14.5],
  ["AI & Tech Workflows", 12.2],
  ["Ancient History", 5.8],
  ["Stoic Philosophy", 7.4],
  ["Space & Deep Science", 6.9],
  ["Sleep & Meditation", 4.1],
  ["Psychology & Mind", 8.6],
  ["Business Case Studies", 13.8],
  ["Whiteboard Explainers", 9.2],
  ["Health & Longevity", 10.4],
  ["True Crime & Mystery", 7.1],
  ["Animated Podcasts", 8.9],
];

const ARCHETYPES: Array<[string, string, string, string, number, number, number, number, boolean, boolean, number, string]> = [
  ["PaperWealthDaily", "Paper Wealth Daily", "Money & Finance", "Paper-Cut 2D", 420000, 3.0, 11.4, 2950000, true, true, 94.0, "Why $100k feels broke in 2026"],
  ["LedgerAnatomy", "Ledger Anatomy", "Money & Finance", "Slate Blueprint", 185000, 2.0, 14.2, 1180000, true, false, 91.5, "The hidden tax trap inside index funds"],
  ["PromptFoundry", "Prompt Foundry", "AI & Tech Workflows", "Multi-Scene HD", 310000, 3.0, 9.8, 2400000, true, true, 92.0, "How solo builders replace 5 SaaS tools with MCP"],
  ["AgenticStack", "Agentic Stack", "AI & Tech Workflows", "Slate Blueprint", 96000, 2.0, 12.5, 640000, true, false, 95.0, "Running local AI workflows with zero API bills"],
  ["ChronosAtlas", "Chronos Atlas", "Ancient History", "Cinematic Noir", 890000, 1.5, 22.0, 5100000, false, true, 89.0, "What actually happened inside Alexandria's final week"],
  ["MarcusLedger", "Marcus Ledger", "Stoic Philosophy", "Cinematic Noir", 540000, 2.0, 10.1, 2100000, true, true, 88.0, "The 4-sentence morning reset Marcus Aurelius used"],
  ["DeepCosmosLab", "Deep Cosmos Lab", "Space & Deep Science", "3D Diorama", 1120000, 1.5, 16.5, 6400000, false, true, 96.0, "What James Webb found past the red-shift wall"],
  ["Stillness432", "Stillness 432", "Sleep & Meditation", "Single Scene Loop", 680000, 2.0, 58.0, 4200000, true, false, 86.0, "Rain over temple granite — 1 hour uninterrupted"],
  ["CognitiveMirror", "Cognitive Mirror", "Psychology & Mind", "Paper-Cut 2D", 470000, 2.5, 11.0, 3150000, true, true, 93.5, "The dopamine loop hijacking high achievers"],
  ["MoatBreakdown", "Moat Breakdown", "Business Case Studies", "Whiteboard Sketch", 380000, 2.0, 13.8, 1980000, true, true, 95.5, "How a 4-person app beat a $2B incumbent"],
  ["SketchBoardHQ", "SketchBoard HQ", "Whiteboard Explainers", "Whiteboard Sketch", 740000, 2.0, 9.4, 3800000, true, true, 94.0, "Game theory explained in 7 minutes"],
  ["CellularClock", "Cellular Clock", "Health & Longevity", "3D Diorama", 215000, 2.0, 12.1, 1120000, true, false, 91.0, "What happens to mitochondria after 16 hours fasting"],
  ["ArchiveZero", "Archive Zero", "True Crime & Mystery", "Cinematic Noir", 610000, 1.0, 24.5, 3400000, false, true, 88.5, "The radar log nobody decoded until 2024"],
  ["TwoMindCast", "TwoMind Cast", "Animated Podcasts", "Animated Podcast", 265000, 3.0, 15.6, 1750000, true, true, 92.5, "Why AI agents changed solopreneur economics overnight"],
];

const FACELESS_CATALOG: FacelessChannelEntry[] = Array.from({ length: 42 }, (_, idx) => {
  const b = ARCHETYPES[idx % ARCHETYPES.length];
  const tierMult = idx < ARCHETYPES.length ? 1 : 0.45 + ((idx * 17) % 85) / 100;
  const suffix = idx < ARCHETYPES.length ? "" : ` ${Math.floor(idx / ARCHETYPES.length) + 1}`;
  const rpm = NICHES.find(([n]) => n === b[2])?.[1] ?? 8.0;
  const subs = Math.round(b[4] * tierMult);
  const monthlyViews = Math.round(b[7] * tierMult);
  return {
    id: `fc_${String(idx + 1).padStart(3, "0")}`,
    handle: `@${b[0]}${suffix.replace(/\s+/g, "")}`,
    name: `${b[1]}${suffix}`,
    niche: b[2],
    format_type: b[3],
    subscribers: subs,
    uploads_per_week: b[5],
    avg_duration_min: b[6],
    monthly_views: monthlyViews,
    niche_rpm_usd: rpm,
    est_monthly_revenue_usd: Math.round((monthlyViews / 1000) * rpm),
    has_digital_product_funnel: b[8],
    has_instagram_repurpose: b[9],
    ypp_safety_score: Number(Math.min(99, Math.max(74, b[10] - (idx % 4))).toFixed(1)),
    sample_hook: b[11],
  };
});

function buildAuditReport(handleOrUrl: string): YppAuditReport {
  const handle = handleOrUrl.trim().startsWith("@")
    ? handleOrUrl.trim()
    : `@${handleOrUrl.trim().replace(/^@+/, "") || "DemoChannel"}`;
  const tag = handle.slice(1);
  const seed = hashNum(handle.toLowerCase());
  const dims: DimensionScore[] = [
    { key: "upload_velocity", name: "Upload Velocity & Anti-Farm", score: 9.0, max_score: 10, status: "pass", finding: "Peak single-day cadence <= 2 uploads/day across inspected window.", recommendation: "Keep daily public releases capped at <= 2/day." },
    { key: "template_diversity", name: 'Template & Duration Diversity ("Swap Test")', score: 8.5, max_score: 10, status: "pass", finding: "Varied phrase-boundary durations and distinct topic-led title hooks.", recommendation: "Rotate visual motion vectors every scene." },
    { key: "zero_duplicates", name: "Zero Duplicates & Self-Reuse", score: 9.5, max_score: 10, status: "pass", finding: "0 normalized title collisions; clean master catalog.", recommendation: "Continue deleting superseded drafts cleanly." },
    { key: "title_hygiene", name: "Title, Sandhi & Hashtag Hygiene", score: 8.8, max_score: 10, status: "pass", finding: "Zero 100-char mid-word truncations or #viral/#fyp spam tags.", recommendation: "Keep descriptions under 5 targeted hashtags." },
    { key: "synthetic_disclosure", name: "Synthetic Media Disclosure", score: 7.5, max_score: 10, status: "warn", finding: "Browser standalone check: confirm Studio 'Altered or synthetic content' flag is enabled.", recommendation: "Enable synthetic disclosure in YouTube Studio for realistic AI scenes/voices." },
    { key: "catalog_reach", name: "Catalog Reach & Dead-Short Drag", score: Number((7.2 + (seed % 24) / 10).toFixed(1)), max_score: 10, status: "pass", finding: "Healthy median-to-top outlier ratio across recent uploads.", recommendation: "Unlist <100-view legacy Shorts older than 14 days." },
    { key: "policy_zero_cta", name: "Policy, YMYL & Zero-CTA Purity", score: 10.0, max_score: 10, status: "pass", finding: "Zero subscribe/like/bell begging detected; educational framing clean.", recommendation: "Maintain strict Zero-CTA standard." },
  ];
  const overall = Number(((dims.reduce((a, d) => a + d.score, 0) / 70) * 100).toFixed(1));
  return {
    id: uid("aud"),
    channel_handle: handle,
    source: "benchmark_preset",
    overall_score: overall,
    risk_tier: overall >= 75 ? "Low Risk (YPP-Ready Clean)" : "Moderate Risk (Cleanup Advised)",
    total_videos_analyzed: 8,
    long_form_count: 4,
    shorts_count: 4,
    median_views: 11250 + (seed % 8500),
    avg_views: 16800 + (seed % 11000),
    dimensions: dims,
    top_winners: [
      { id: `${tag}_v1`, title: `Why 90% of ${tag} Systems Fail Before Month 3`, views: 48200 + (seed % 19000), duration_sec: 612, published_at: "20261201", is_short: false, description: "", contains_synthetic_media: true },
      { id: `${tag}_v2`, title: `The Hidden Architecture Behind ${tag} Growth`, views: 19400 + (seed % 9000), duration_sec: 540, published_at: "20261128", is_short: false, description: "", contains_synthetic_media: true },
      { id: `${tag}_s1`, title: `${tag} Dawn Protocol`, views: 12900 + (seed % 5000), duration_sec: 38, published_at: "20261202", is_short: true, description: "", contains_synthetic_media: true },
    ],
    whats_working: dims.filter((d) => d.status === "pass").map((d) => d.finding),
    needs_attention: dims.filter((d) => d.status !== "pass").map((d) => `${d.name}: ${d.finding}`),
    remediation_checklist: dims.filter((d) => d.status !== "pass").map((d) => d.recommendation),
    created_at: nowIso(),
  };
}

export const browserEngine = {
  health: (): HealthResponse => ({
    ok: true,
    version: "1.0.0-pages",
    mcp_endpoint: "/mcp (run local Python server for MCP)",
    llm_mode: "browser-standalone",
  }),

  listVideos: (): VideoProject[] =>
    readStore<VideoProject>(KEYS.videos, () => [
      synthesizeVideo({
        topic: "Why 90% of Faceless Channels Fail YPP Review",
        format: "multi_scene",
        style: "paper_billions",
        duration_minutes: 2.0,
        voice_id: "am_michael",
        enforce_zero_cta: true,
      }),
    ]),

  createVideo: (payload: VideoCreateRequest): VideoProject => {
    const vid = synthesizeVideo(payload);
    const all = browserEngine.listVideos();
    writeStore(KEYS.videos, [vid, ...all]);
    return vid;
  },

  deleteVideo: (id: string): { deleted: boolean } => {
    const next = browserEngine.listVideos().filter((v) => v.id !== id);
    writeStore(KEYS.videos, next);
    return { deleted: true };
  },

  listCharacters: (): CharacterRecord[] =>
    readStore<CharacterRecord>(KEYS.characters, () => [
      {
        id: "chr_seed_rishi",
        name: "Bala-Rishi",
        role: "Strategic Narrator",
        visual_dna: "Warm paper-cut minimalist sage in emerald & gold studio lighting",
        palette: ["#10b981", "#f59e0b", "#0f172a"],
        style: "paper_billions",
        voice_id: "am_michael",
        seed: 74829104,
        created_at: nowIso(),
      },
    ]),

  createCharacter: (payload: CharacterCreateRequest): CharacterRecord => {
    const rec: CharacterRecord = {
      ...payload,
      id: uid("chr"),
      seed: hashNum(`${payload.name}:${payload.visual_dna}`),
      created_at: nowIso(),
    };
    writeStore(KEYS.characters, [rec, ...browserEngine.listCharacters()]);
    return rec;
  },

  runAudit: (payload: YppAuditRequest): YppAuditReport => {
    const rep = buildAuditReport(payload.handle_or_url);
    writeStore(KEYS.audits, [rep, ...browserEngine.listAudits()]);
    return rep;
  },

  listAudits: (): YppAuditReport[] =>
    readStore<YppAuditReport>(KEYS.audits, () => [buildAuditReport("@Influenzian")]),

  findFacelessChannels: (params: { niche?: string; min_subs?: number | string; format?: string; q?: string }): FacelessChannelEntry[] => {
    let res = FACELESS_CATALOG;
    if (params.niche && params.niche.toLowerCase() !== "all") {
      res = res.filter((c) => c.niche.toLowerCase().includes(params.niche!.toLowerCase()));
    }
    const minSubs = Number(params.min_subs || 0);
    if (minSubs > 0) res = res.filter((c) => c.subscribers >= minSubs);
    if (params.format && params.format.toLowerCase() !== "all") {
      res = res.filter((c) => c.format_type.toLowerCase().includes(params.format!.toLowerCase()));
    }
    if (params.q) {
      const ql = params.q.toLowerCase();
      res = res.filter((c) => c.name.toLowerCase().includes(ql) || c.handle.toLowerCase().includes(ql) || c.niche.toLowerCase().includes(ql) || c.sample_hook.toLowerCase().includes(ql));
    }
    return [...res].sort((a, b) => b.monthly_views - a.monthly_views);
  },

  findOutliers: (params: { niche?: string; q?: string }): OutlierEntry[] => {
    return browserEngine
      .findFacelessChannels({ niche: params.niche, q: params.q })
      .slice(0, 18)
      .map((ch, idx) => {
        const median = Math.max(4000, Math.round(ch.monthly_views / Math.max(4, ch.uploads_per_week * 4)));
        const mult = Number((3.4 + ((idx * 13) % 78) / 10).toFixed(1));
        const views = Math.round(median * mult);
        return {
          id: `out_${ch.id}`,
          title: ch.sample_hook,
          channel_handle: ch.handle,
          niche: ch.niche,
          views,
          channel_median_views: median,
          outlier_multiplier: mult,
          vph_estimate: Math.max(120, Math.round(views / 72)),
          duration_sec: Math.round(ch.avg_duration_min * 60),
          hook_anatomy: "Contrarian premise + numerical tension in first 6 seconds + zero CTA outro.",
          remix_topic: `Why ${ch.sample_hook.toLowerCase()} (2026 structural breakdown)`,
        };
      })
      .sort((a, b) => b.outlier_multiplier - a.outlier_multiplier);
  },

  findTrends: (query: string): TrendResponse => {
    const q = query.trim() || "AI faceless channels";
    const seed = hashNum(q.toLowerCase());
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const base = 35 + (seed % 25);
    const series = months.map((month, i) => ({
      month,
      interest: Math.min(100, Math.max(12, Math.round(base + i * 3.8 + ((seed >> (i % 8)) % 14) - 5))),
    }));
    const momentum = series[series.length - 1].interest;
    const yoy = Math.max(18, Math.round(((momentum - series[0].interest) / Math.max(1, series[0].interest)) * 100));
    const sat: "Low" | "Medium" | "High" = momentum < 65 ? "Low" : momentum < 85 ? "Medium" : "High";
    return {
      query: q,
      current_momentum: momentum,
      yoy_growth_pct: yoy,
      saturation_level: sat,
      est_rpm_usd: Number((6.5 + (seed % 90) / 10).toFixed(2)),
      verdict:
        sat !== "High"
          ? `Strong breakout curve (+${yoy}% YoY) with ${sat.toLowerCase()} creator saturation — ideal for original multi-scene explainers.`
          : `High demand (${momentum}/100) but crowded; differentiate via narrow sub-angles and unique visual style.`,
      monthly_series: series,
      rising_queries: [`${q} workflow 2026`, `how ${q} works step by step`, `${q} case study mistakes`, `${q} vs traditional tools`],
      video_ideas: [
        { title: `Why 80% Misunderstand ${q} (Visual Breakdown)`, angle: "Contrarian Myth-Buster", format: "multi_scene" },
        { title: `${q} Explained on One Whiteboard in 5 Minutes`, angle: "First-Principles Diagram", format: "whiteboard" },
        { title: `The 60-Second Rule Inside ${q}`, angle: "High-Retention Short", format: "shorts" },
        { title: `Two Builders Debate ${q} Economics`, angle: "Animated Podcast", format: "animated_podcast" },
      ],
    };
  },

  getCoachHistory: (): CoachMessage[] => readStore<CoachMessage>(KEYS.coach),

  executeCoachAction: (action_type: string, payload: Record<string, unknown>): { ok: boolean; result_summary: string; data: unknown } => {
    if (action_type === "create_video") {
      const vid = browserEngine.createVideo(payload as unknown as VideoCreateRequest);
      return { ok: true, result_summary: `Created ${vid.format} video '${vid.title}' (${vid.duration_sec}s, Zero-CTA=${vid.preflight.zero_cta_passed}).`, data: vid };
    }
    if (action_type === "audit_channel") {
      const rep = browserEngine.runAudit({ handle_or_url: String(payload.handle_or_url ?? "@DemoChannel"), use_live_ytdlp: false });
      return { ok: true, result_summary: `YEPP! Audit for ${rep.channel_handle}: ${rep.overall_score}/100 — ${rep.risk_tier}.`, data: rep };
    }
    if (action_type === "find_outliers") {
      const outs = browserEngine.findOutliers({ q: String(payload.q ?? "") });
      return { ok: true, result_summary: `Found ${outs.length} outlier videos (top: '${outs[0]?.title}' at ${outs[0]?.outlier_multiplier}x).`, data: outs.slice(0, 8) };
    }
    if (action_type === "create_character") {
      const ch = browserEngine.createCharacter(payload as unknown as CharacterCreateRequest);
      return { ok: true, result_summary: `Saved character '${ch.name}' (seed ${ch.seed}) in Character Vault.`, data: ch };
    }
    if (action_type === "create_product") {
      const prd = browserEngine.createProduct(payload as unknown as DigitalProductRequest);
      return { ok: true, result_summary: `Generated ${prd.product_type} '${prd.title}' (${prd.primary_filename}).`, data: prd };
    }
    const slots = browserEngine.scheduleAutopilot(payload as unknown as AutopilotScheduleRequest);
    return { ok: true, result_summary: `Scheduled ${slots.length} YPP-safe Autopilot slot(s) (<=2/day cap enforced).`, data: slots };
  },

  sendCoachChat: (message: string, executeImmediately: boolean): CoachMessage => {
    const history = browserEngine.getCoachHistory();
    const userMsg: CoachMessage = { id: uid("msg"), role: "user", content: message, created_at: nowIso() };
    const low = message.toLowerCase();
    const mHandle = message.match(/@([a-zA-Z0-9_.-]+)/);

    let reply = "";
    let card: CoachActionCard;

    if (low.includes("audit") || low.includes("ypp") || (mHandle && !low.includes("video"))) {
      const handle = mHandle ? `@${mHandle[1]}` : "@DemoChannel";
      reply = `Prepared a 7-Dimension YEPP! Existential Audit for **${handle}**.`;
      card = { action_type: "audit_channel", label: `Run 7-Dim Audit on ${handle}`, summary: "Inspects 7 YPP survival dimensions.", payload: { handle_or_url: handle, use_live_ytdlp: false }, executed: false };
    } else if (low.includes("outlier") || low.includes("research")) {
      reply = "Ready to scan top breakout outlier videos and their hook anatomy.";
      card = { action_type: "find_outliers", label: "Find Outliers", summary: "Ranks 3x–10x breakout videos.", payload: { q: message }, executed: false };
    } else if (low.includes("ebook") || low.includes("planner") || low.includes("spreadsheet")) {
      const ptype = low.includes("planner") ? "planner" : low.includes("spreadsheet") ? "spreadsheet" : "ebook";
      reply = `Drafted a **${ptype}** digital product blueprint ready to export.`;
      card = { action_type: "create_product", label: `Build ${ptype}`, summary: "Generates downloadable product + preview.", payload: { product_type: ptype, niche: "Creator Systems", title: message.slice(0, 70), target_audience: "Solo creators", price_usd: 19 }, executed: false };
    } else {
      const fmt = low.includes("short") ? "shorts" : low.includes("whiteboard") ? "whiteboard" : low.includes("podcast") ? "animated_podcast" : "multi_scene";
      const style = low.includes("noir") ? "cinematic_noir" : low.includes("whiteboard") ? "whiteboard_sketch" : "paper_billions";
      reply = `Here is your YEPP! build plan: a **${fmt.replace("_", " ")}** video in **${style.replace("_", " ")}** style with Zero-CTA enforcement.`;
      card = { action_type: "create_video", label: "Make It (Generate Video)", summary: `Format: ${fmt} • Style: ${style} • Zero-CTA`, payload: { topic: message, format: fmt, style, duration_minutes: fmt === "shorts" ? 0.75 : 4, voice_id: "am_michael", enforce_zero_cta: true }, executed: false };
    }

    if (executeImmediately) {
      const res = browserEngine.executeCoachAction(card.action_type, card.payload);
      card.executed = true;
      card.result_summary = res.result_summary;
    }

    const asstMsg: CoachMessage = { id: uid("msg"), role: "assistant", content: reply, action_card: card, created_at: nowIso() };
    writeStore(KEYS.coach, [...history, userMsg, asstMsg]);
    return asstMsg;
  },

  listAutopilotSlots: (): AutopilotSlot[] => readStore<AutopilotSlot>(KEYS.autopilot),

  scheduleAutopilot: (payload: AutopilotScheduleRequest): AutopilotSlot[] => {
    const capped = Math.min(2, Math.max(1, payload.posts_per_day));
    const slots: AutopilotSlot[] = payload.topics.map((topic, idx) => {
      const d = new Date(Date.now() + (Math.floor(idx / capped) + 1) * 86400000);
      const dateStr = d.toISOString().slice(0, 10);
      const rev = new Date(d.getTime() - 86400000).toISOString().replace(/\.\d{3}Z$/, "Z");
      return {
        id: uid("aut"),
        channel_handle: payload.channel_handle,
        topic: topic.trim(),
        scheduled_date: dateStr,
        scheduled_time_utc: payload.post_time_utc || "13:30",
        format: payload.format,
        style: payload.style,
        voice_id: payload.voice_id,
        status: "queued",
        review_ready_at: rev,
        video_id: null,
      };
    });
    writeStore(KEYS.autopilot, [...browserEngine.listAutopilotSlots(), ...slots]);
    return slots;
  },

  buildAutopilotSlot: (slotId: string): { slot: AutopilotSlot; video: VideoProject } => {
    const slots = browserEngine.listAutopilotSlots();
    const target = slots.find((s) => s.id === slotId);
    if (!target) throw new Error("Slot not found");
    const video = browserEngine.createVideo({
      topic: target.topic,
      format: target.format,
      style: target.style,
      duration_minutes: target.format === "shorts" ? 0.75 : 4,
      voice_id: target.voice_id,
      enforce_zero_cta: true,
    });
    const updated: AutopilotSlot = { ...target, status: "built", video_id: video.id };
    writeStore(KEYS.autopilot, slots.map((s) => (s.id === slotId ? updated : s)));
    return { slot: updated, video };
  },

  listProducts: (): DigitalProductRecord[] => readStore<DigitalProductRecord>(KEYS.products),

  createProduct: (payload: DigitalProductRequest): DigitalProductRecord => {
    const slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "product";
    const sections = ["1. Core Bottleneck", "2. First-Principles System", "3. 7-Day Execution Checklist", "4. Metrics & Safeguards"];
    const filename =
      payload.product_type === "ebook"
        ? `${slug}.md`
        : payload.product_type === "spreadsheet"
          ? `${slug}_tracker.csv`
          : payload.product_type === "planner"
            ? `${slug}_planner.html`
            : `${slug}_storefront.html`;
    const primary_content =
      payload.product_type === "spreadsheet"
        ? `Task,Category,Target,Status\nOutlier Hook Audit,${payload.niche},3 videos,PASS\nLong-Form Deep Dive,${payload.niche},10 min,PASS\n`
        : payload.product_type === "ebook"
          ? `# ${payload.title}\n\n**Niche:** ${payload.niche} | **Price:** $${payload.price_usd}\n\n` + sections.map((s) => `## ${s}\nPractical frameworks for ${payload.target_audience}.`).join("\n\n")
          : `<!doctype html><html><body style="font-family:system-ui;max-width:760px;margin:32px auto;padding:24px;background:#0f172a;color:#f8fafc"><h1>${payload.title}</h1><p>${payload.niche} • $${payload.price_usd}</p><ul>${sections.map((s) => `<li>${s}</li>`).join("")}</ul></body></html>`;
    const preview_html =
      payload.product_type === "planner" || payload.product_type === "landing_page"
        ? primary_content
        : `<!doctype html><html><body style="font-family:system-ui;padding:24px;background:#0f172a;color:#e2e8f0"><h2>${payload.title}</h2><pre style="white-space:pre-wrap;background:#020617;padding:16px;border-radius:12px">${primary_content.replace(/</g, "&lt;")}</pre></body></html>`;

    const rec: DigitalProductRecord = {
      id: uid("prd"),
      ...payload,
      outline_sections: sections,
      primary_filename: filename,
      primary_content,
      preview_html,
      created_at: nowIso(),
    };
    writeStore(KEYS.products, [rec, ...browserEngine.listProducts()]);
    return rec;
  },

  analyzeStore: (store_name_or_url: string, niche: string): StoreAnalysisResponse => {
    const seed = hashNum(store_name_or_url.toLowerCase());
    const visitors = 6500 + (seed % 38000);
    const conv = Number((1.8 + (seed % 26) / 10).toFixed(2));
    const aov = Number((17 + (seed % 32)).toFixed(2));
    return {
      store: store_name_or_url,
      niche,
      est_monthly_visitors: visitors,
      est_conversion_rate_pct: conv,
      avg_order_value_usd: aov,
      est_monthly_revenue_usd: Math.round(visitors * (conv / 100) * aov),
      top_funnel_hooks: [
        `Organic 10-minute faceless explainer linking directly to a $${aov} ${niche} bundle.`,
        "Interactive calculator lead magnet capturing email before upselling.",
      ],
      ugc_ad_angles: [
        "Split-screen 'Before chaos vs After 7-day planner' 28s vertical reel.",
        "AI avatar breakdown showing spreadsheet formulas solving a real leak.",
      ],
      gaps_to_exploit: [
        "Include a companion video walkthrough inside the bundle.",
        "Bundle printable HTML/PDF + CSV exports together.",
      ],
    };
  },

  generatePrompt: (payload: PromptGenerateRequest): PromptGenerateResponse => {
    const compiled =
      payload.platform === "google_flow"
        ? `gflow-headless image t2i --aspect ${payload.aspect_ratio} --model nano-pro --prompt "Cinematic 2.5D frame for '${payload.topic}', warm rim lighting, zero text overlays, ${payload.tone}"`
        : `[${payload.platform.toUpperCase()} — ${payload.goal.toUpperCase()}]\nTopic: ${payload.topic}\nTone: ${payload.tone}\nFormat: ${payload.aspect_ratio}\nRule: Zero subscribe/like/bell CTAs. Vary every scene for YouTube Swap-Test safety.`;
    return {
      platform: payload.platform,
      goal: payload.goal,
      compiled_prompt: compiled,
      usage_notes: [
        "Includes YEPP! Zero-CTA and Swap-Test scene diversity rules.",
        "Connect the local Python backend (`python3 -m yepp`) for live yt-dlp channel extraction & MCP.",
      ],
    };
  },
};
