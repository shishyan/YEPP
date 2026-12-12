import type {
  AuditVideoItem,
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
  videos: "yepp_studio_v3_videos",
  characters: "yepp_studio_v3_characters",
  audits: "yepp_studio_v3_audits",
  coach: "yepp_studio_v3_coach",
  autopilot: "yepp_studio_v3_autopilot",
  products: "yepp_studio_v3_products",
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
  /சப்ஸ்கிரைப்/gi,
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

export function assertZeroCta(text: string): { passed: boolean; violations: string[] } {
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

  const cleanTopic = req.topic.trim().replace(/[.?!]+$/, "");
  const shortTopic = cleanTopic.length <= 42 ? cleanTopic : `${cleanTopic.slice(0, 39).trim()}...`;
  const title_variants = [
    `The Hidden Trap Behind ${shortTopic}`.slice(0, 65),
    `How ${shortTopic} Really Works`.slice(0, 65),
    `${shortTopic}: What 90% Miss`.slice(0, 65),
  ];
  const title = title_variants[hashNum(cleanTopic) % title_variants.length];
  const description = `Visual case study on ${cleanTopic}. Built with YEPP! clean storytelling architecture (Zero-CTA compliant).`;
  const ctaCheck = assertZeroCta(`${title}\n${description}\n${scenes.map((s) => s.narration).join("\n")}`);
  const id = uid("vid");
  const w = aspect === "9:16" ? 1080 : 1920;
  const h = aspect === "9:16" ? 1920 : 1080;

  return {
    id,
    title,
    title_variants,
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

function dimStatus(score: number): "pass" | "warn" | "fail" {
  return score >= 7.5 ? "pass" : score >= 5.0 ? "warn" : "fail";
}

function auditCustomVideos(
  handle: string,
  catalog: AuditVideoItem[],
  source: YppAuditReport["source"]
): YppAuditReport {
  const total = Math.max(1, catalog.length);
  const longForms = catalog.filter((v) => !v.is_short);
  const shorts = catalog.filter((v) => v.is_short);
  const sortedViews = [...catalog].map((v) => v.views).sort((a, b) => a - b);
  const medianViews = sortedViews[Math.floor(sortedViews.length / 2)] ?? 0;
  const avgViews = Math.round(sortedViews.reduce((a, b) => a + b, 0) / total);

  // 1. Velocity
  const dateCounts = new Map<string, number>();
  catalog.forEach((v) => {
    if (v.published_at) dateCounts.set(v.published_at, (dateCounts.get(v.published_at) ?? 0) + 1);
  });
  const maxSameDay = dateCounts.size > 0 ? Math.max(...dateCounts.values()) : 1;
  const velScore = maxSameDay > 10 ? 2.0 : maxSameDay > 3 ? 6.0 : maxSameDay > 2 ? 8.0 : 10.0;

  // 2. Diversity (Swap Test)
  const durCounts = new Map<number, number>();
  shorts.forEach((s) => durCounts.set(s.duration_sec, (durCounts.get(s.duration_sec) ?? 0) + 1));
  const maxDurCount = durCounts.size > 0 ? Math.max(...durCounts.values()) : 0;
  const rigidShare = shorts.length > 0 ? maxDurCount / shorts.length : 0;
  const prefixCounts = new Map<string, number>();
  catalog.forEach((v) => {
    const p = v.title.slice(0, 18).toLowerCase();
    prefixCounts.set(p, (prefixCounts.get(p) ?? 0) + 1);
  });
  const maxPrefixShare = Math.max(...prefixCounts.values()) / total;
  let divScore = 10.0;
  if (shorts.length >= 4 && rigidShare >= 0.5) divScore -= 3.5;
  if (total >= 4 && maxPrefixShare > 0.55) divScore -= 3.5;
  divScore = Math.max(0, Number(divScore.toFixed(1)));

  // 3. Duplicates
  const titleCounts = new Map<string, number>();
  catalog.forEach((v) => {
    const norm = v.title.toLowerCase().replace(/[^a-z0-9\u0b80-\u0bff]+/g, " ").trim();
    titleCounts.set(norm, (titleCounts.get(norm) ?? 0) + 1);
  });
  let dupTitles = 0;
  titleCounts.forEach((c) => {
    if (c > 1) dupTitles += c - 1;
  });
  const dupScore = Math.max(0, Number((10.0 - Math.min(7.0, dupTitles * 2.0)).toFixed(1)));

  // 4. Title & Hashtag Hygiene
  let hygIssues = 0;
  catalog.forEach((v) => {
    const t = v.title.trim();
    if (/#(viral|trending|fyp)\b/i.test(`${t} ${v.description}`)) hygIssues += 1;
    if ((t.match(/#/g) ?? []).length > 3 || (v.description.match(/#/g) ?? []).length > 12) hygIssues += 1;
    if (t.endsWith("க்") || t.endsWith("ச்") || t.endsWith("த்") || t.endsWith("ப்")) hygIssues += 1;
  });
  const hygScore = Math.max(0, Number((10.0 - Math.min(8.0, hygIssues * 1.5)).toFixed(1)));

  // 5. Synthetic Disclosure
  const disclosedCount = catalog.filter((v) => v.contains_synthetic_media === true).length;
  const synScore = disclosedCount === total ? 10.0 : disclosedCount > 0 ? 8.0 : 7.5;

  // 6. Reach & Dead-Short Drag
  const deadShorts = shorts.filter((s) => s.views < 100).length;
  const deadRatio = shorts.length > 0 ? deadShorts / shorts.length : 0;
  const lowReach = catalog.filter((v) => v.views < 10).length / total;
  let reachScore = 10.0;
  if (lowReach > 0.35) reachScore -= 4.0;
  else if (lowReach > 0.15) reachScore -= 2.0;
  if (shorts.length >= 4 && deadRatio > 0.45) reachScore -= 2.5;
  reachScore = Math.max(0, Number(reachScore.toFixed(1)));

  // 7. Zero-CTA & YMYL Purity
  let ctaHits = 0;
  catalog.forEach((v) => {
    if (!assertZeroCta(`${v.title} ${v.description}`).passed) ctaHits += 1;
  });
  const polScore = Math.max(0, Number((10.0 - Math.min(7.0, ctaHits * 2.0)).toFixed(1)));

  const dimensions: DimensionScore[] = [
    { key: "upload_velocity", name: "Upload Velocity & Anti-Farm", score: velScore, max_score: 10, status: dimStatus(velScore), finding: `Peak single-day cluster: ${maxSameDay} upload(s) across ${total} videos.`, recommendation: "Cap public releases at <= 2 videos/day with 24h review buffer." },
    { key: "template_diversity", name: 'Template & Duration Diversity ("Swap Test")', score: divScore, max_score: 10, status: dimStatus(divScore), finding: `Top title prefix share: ${Math.round(maxPrefixShare * 100)}%; identical Short duration share: ${Math.round(rigidShare * 100)}%.`, recommendation: "Use dynamic phrase-boundary durations (27s–57s) and varied hooks." },
    { key: "zero_duplicates", name: "Zero Duplicates & Self-Reuse", score: dupScore, max_score: 10, status: dimStatus(dupScore), finding: `Normalized title collisions: ${dupTitles}.`, recommendation: "Keep only latest remasters Public; delete clones and unused Private drafts." },
    { key: "title_hygiene", name: "Title, Sandhi & Hashtag Hygiene", score: hygScore, max_score: 10, status: dimStatus(hygScore), finding: `Detected ${hygIssues} truncation, Tamil sandhi cutoff, or hashtag spam issue(s).`, recommendation: "Eliminate #viral/#fyp tags and stay under 5 clean hashtags." },
    { key: "synthetic_disclosure", name: "Synthetic Media Disclosure", score: synScore, max_score: 10, status: dimStatus(synScore), finding: `${disclosedCount}/${total} items carry synthetic-media disclosure metadata.`, recommendation: "Enable 'Altered or synthetic content' in YouTube Studio for AI scenes." },
    { key: "catalog_reach", name: "Catalog Reach & Dead-Short Drag", score: reachScore, max_score: 10, status: dimStatus(reachScore), finding: `Median views: ${medianViews.toLocaleString()}; dead-Short share: ${Math.round(deadRatio * 100)}%.`, recommendation: "Unlist <100-view Shorts >14d old to restore Shorts shelf impression velocity." },
    { key: "policy_zero_cta", name: "Policy, YMYL & Zero-CTA Purity", score: polScore, max_score: 10, status: dimStatus(polScore), finding: `Zero-CTA violations: ${ctaHits}.`, recommendation: "Keep 100% of titles, descriptions, and scripts free of subscribe/like begging." },
  ];

  const overall = Number(((dimensions.reduce((a, d) => a + d.score, 0) / 70) * 100).toFixed(1));
  const risk_tier =
    overall >= 75
      ? "Low Risk (YPP-Ready Clean)"
      : overall >= 52
        ? "Moderate Risk (Cleanup Advised)"
        : "High Risk (Inauthentic / Repetitious Content Flag)";

  const top_winners = [...catalog].sort((a, b) => b.views - a.views).slice(0, 3);
  return {
    id: uid("aud"),
    channel_handle: handle,
    source,
    overall_score: overall,
    risk_tier,
    total_videos_analyzed: catalog.length,
    long_form_count: longForms.length,
    shorts_count: shorts.length,
    median_views: medianViews,
    avg_views: avgViews,
    dimensions,
    top_winners,
    recent_uploads: catalog.slice(0, 16),
    whats_working: dimensions.filter((d) => d.status === "pass").map((d) => d.finding),
    needs_attention: dimensions.filter((d) => d.status !== "pass").map((d) => `${d.name}: ${d.finding}`),
    remediation_checklist:
      dimensions.filter((d) => d.status !== "pass").map((d) => d.recommendation).length > 0
        ? dimensions.filter((d) => d.status !== "pass").map((d) => d.recommendation)
        : ["Maintain <= 2 posts/day cadence, Zero-CTA scripts, and explicit synthetic media disclosure."],
    created_at: nowIso(),
  };
}

function buildAuditReport(handleOrUrl: string): YppAuditReport {
  const handle = handleOrUrl.trim().startsWith("@")
    ? handleOrUrl.trim()
    : `@${handleOrUrl.trim().replace(/^@+/, "") || "DemoChannel"}`;
  const tag = handle.slice(1);
  const seed = hashNum(handle.toLowerCase());

  const titles = [
    `Why 90% of ${tag} Systems Fail Before Month 3`,
    `The Hidden Architecture Behind ${tag} Growth`,
    `3 Mental Models That Rewire Daily Focus`,
    `How Compounding Decisions Beat Raw Speed`,
    `The Silent Bottleneck Nobody Talks About`,
    `2030 Blueprint: Solo Operator Leverage`,
    `Why Speed Without Direction Multiplies Burnout`,
    `Deep Work Protocol for Knowledge Builders`,
    `${tag} Dawn Habit #1`,
    `Micro-Shift for Deep Focus`,
    `Why Trackers Break After Week 2`,
    `Silent Focus Protocol Explained`,
    `60-Second Contrarian Rule`,
    `One Chart That Changes Everything`,
    `Stop Overcomplicating Workflows`,
    `The 4-Sentence Evening Reset`,
  ];

  const catalog: AuditVideoItem[] = titles.map((title, idx) => {
    const isShort = idx >= 8;
    const baseViews = isShort ? 3800 : 12400;
    const mult = idx === 0 ? 4.2 : idx === 1 ? 2.4 : idx === 8 ? 3.1 : idx === 13 ? 0.02 : 0.7 + ((seed + idx * 19) % 13) / 10;
    const day = String(Math.max(1, 16 - idx)).padStart(2, "0");
    return {
      id: `${tag}_u${idx + 1}`,
      title,
      views: Math.round(baseViews * mult),
      duration_sec: isShort ? 31 + ((idx * 7) % 24) : 460 + ((idx * 43) % 320),
      published_at: `202612${day}`,
      is_short: isShort,
      description: "",
      contains_synthetic_media: idx !== 5,
    };
  });

  return auditCustomVideos(handle, catalog, "benchmark_preset");
}

export const browserEngine = {
  health: (): HealthResponse => ({
    ok: true,
    version: "2.0.0-pages",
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
    const handle = payload.handle_or_url.trim().startsWith("@")
      ? payload.handle_or_url.trim()
      : `@${payload.handle_or_url.trim().replace(/^@+/, "") || "CustomChannel"}`;
    const rep =
      payload.videos && payload.videos.length > 0
        ? auditCustomVideos(handle, payload.videos, "custom_catalog")
        : buildAuditReport(handle);
    writeStore(KEYS.audits, [rep, ...browserEngine.listAudits()]);
    return rep;
  },

  listAudits: (): YppAuditReport[] =>
    readStore<YppAuditReport>(KEYS.audits, () => [
      buildAuditReport("@influenzian"),
      buildAuditReport("@guru-kula-desam"),
      buildAuditReport("@karmicgenie"),
    ]),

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

  getCoachHistory: (): CoachMessage[] =>
    readStore<CoachMessage>(KEYS.coach, () => [
      {
        id: "msg_seed_welcome",
        role: "assistant",
        content:
          "Welcome to **YEPP! Coach**. Ask me to build a Zero-CTA video, audit any `@channel`, discover breakout outliers, or queue a `<=2/day` Autopilot schedule.",
        action_card: {
          action_type: "audit_channel",
          label: "Run 7-Dim Audit on @influenzian",
          summary: "Inspects velocity, Swap-Test diversity, duplicates, and Zero-CTA purity.",
          payload: { handle_or_url: "@influenzian", use_live_ytdlp: false },
          executed: false,
        },
        created_at: nowIso(),
      },
    ]),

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

  listAutopilotSlots: (): AutopilotSlot[] =>
    readStore<AutopilotSlot>(KEYS.autopilot, () => {
      const seedTopics = [
        "The 3-Layer Focus Architecture for Solo AI Builders",
        "Why Automated Channels Fail Without Human Review Gates",
        "Compound Knowledge Systems: Turning Daily Notes into Assets",
        "Zero-Cost GPU Cloud Rendering vs SaaS Credits",
        "The Swap Test: Designing Visually Distinct Scenes",
        "Digital Product Funnels That Out-Earn AdSense 4:1",
      ];
      return seedTopics.map((topic, idx) => {
        const d = new Date(Date.now() + (idx + 1) * 86400000);
        const rev = new Date(d.getTime() - 86400000).toISOString().replace(/\.\d{3}Z$/, "Z");
        return {
          id: `aut_seed_${idx + 1}`,
          channel_handle: "@influenzian",
          topic,
          scheduled_date: d.toISOString().slice(0, 10),
          scheduled_time_utc: idx % 2 === 0 ? "13:30" : "19:30",
          format: idx === 2 ? "whiteboard" : idx === 4 ? "shorts" : "multi_scene",
          style: idx === 2 ? "whiteboard_sketch" : "paper_billions",
          voice_id: "am_michael",
          status: idx === 0 ? "ready_for_review" : "queued",
          review_ready_at: rev,
          video_id: null,
        };
      });
    }),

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
    const next = [...browserEngine.listAutopilotSlots(), ...slots];
    writeStore(KEYS.autopilot, next);
    return next;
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

  listProducts: (): DigitalProductRecord[] =>
    readStore<DigitalProductRecord>(KEYS.products, () => [
      browserEngine._makeProduct({
        product_type: "ebook",
        niche: "AI Productivity & Focus Systems",
        title: "The Solo AI Operator Playbook",
        target_audience: "Solo creators & knowledge workers",
        price_usd: 29,
      }),
      browserEngine._makeProduct({
        product_type: "spreadsheet",
        niche: "YouTube Channel Economics",
        title: "YPP Survival & Outlier Revenue Tracker",
        target_audience: "Faceless channel founders",
        price_usd: 19,
      }),
    ]),

  _makeProduct: (payload: DigitalProductRequest): DigitalProductRecord => {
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
        ? `Task,Category,Target,Status\nOutlier Hook Audit,${payload.niche},3 videos,PASS\nLong-Form Deep Dive,${payload.niche},10 min,PASS\nZero-CTA Verification,${payload.niche},100%,PASS\n`
        : payload.product_type === "ebook"
          ? `# ${payload.title}\n\n**Niche:** ${payload.niche} | **Price:** $${payload.price_usd}\n\n` + sections.map((s) => `## ${s}\nPractical frameworks for ${payload.target_audience}.`).join("\n\n")
          : `<!doctype html><html><body style="font-family:system-ui;max-width:760px;margin:32px auto;padding:24px;background:#0f172a;color:#f8fafc"><h1>${payload.title}</h1><p>${payload.niche} • $${payload.price_usd}</p><ul>${sections.map((s) => `<li>${s}</li>`).join("")}</ul></body></html>`;
    const preview_html =
      payload.product_type === "planner" || payload.product_type === "landing_page"
        ? primary_content
        : `<!doctype html><html><body style="font-family:system-ui;padding:24px;background:#0f172a;color:#e2e8f0"><h2>${payload.title}</h2><pre style="white-space:pre-wrap;background:#020617;padding:16px;border-radius:12px">${primary_content.replace(/</g, "&lt;")}</pre></body></html>`;

    return {
      id: uid("prd"),
      ...payload,
      outline_sections: sections,
      primary_filename: filename,
      primary_content,
      preview_html,
      created_at: nowIso(),
    };
  },

  createProduct: (payload: DigitalProductRequest): DigitalProductRecord => {
    const rec = browserEngine._makeProduct(payload);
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
        "Runs 100% locally in your browser offline or connects automatically to a local Python backend (`python3 -m yepp`) when running.",
      ],
    };
  },

  exportWorkspaceSnapshot: (): string => {
    const data: Record<string, unknown> = {};
    for (const [label, storageKey] of Object.entries(KEYS)) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw !== null) data[label] = JSON.parse(raw);
      } catch {
        // ignore parse errors
      }
    }
    try {
      const arch = localStorage.getItem("yepp_creator_archetype");
      if (arch) data.archetype = arch;
    } catch {
      // ignore
    }
    return JSON.stringify(
      {
        app: "YEPP! Universal YouTube Creator & YPP Growth Studio",
        version: "4.1.0",
        exportedAt: nowIso(),
        data,
      },
      null,
      2
    );
  },

  importWorkspaceSnapshot: (rawJson: string): { importedKeys: number } => {
    const parsed = JSON.parse(rawJson) as { data?: Record<string, unknown> };
    const payload = parsed?.data && typeof parsed.data === "object" ? parsed.data : (parsed as Record<string, unknown>);
    let importedKeys = 0;
    for (const [label, storageKey] of Object.entries(KEYS)) {
      const val = payload ? payload[label] : undefined;
      if (Array.isArray(val)) {
        writeStore(storageKey, val);
        importedKeys += 1;
      }
    }
    if (payload && typeof payload.archetype === "string") {
      try {
        localStorage.setItem("yepp_creator_archetype", payload.archetype);
        importedKeys += 1;
      } catch {
        // ignore
      }
    }
    return { importedKeys };
  },
};
