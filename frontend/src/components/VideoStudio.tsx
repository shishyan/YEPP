import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Film,
  Image as ImageIcon,
  Languages,
  Layers,
  Loader2,
  Megaphone,
  Palette,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  api,
  downloadTextFile,
  VIDEO_FORMAT_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  VOICE_OPTIONS,
} from "../api";
import type { CharacterRecord, VideoFormat, VideoProject, VisualStyle } from "../types";
import { CanvasVideoPlayer } from "./CanvasVideoPlayer";
import { PageHeroCard } from "./PageHeroCard";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface VideoStudioProps {
  remixTopic?: string | null;
  onRemixConsumed?: () => void;
  focusVideoId?: string | null;
  onFocusVideoConsumed?: () => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

const THUMB_STOP_WORDS = new Set([
  "THE",
  "A",
  "AN",
  "IN",
  "ON",
  "AT",
  "TO",
  "FOR",
  "OF",
  "AND",
  "OR",
  "WITH",
  "HOW",
  "WHY",
  "WHAT",
  "WHEN",
  "YOUR",
  "THIS",
  "THAT",
  "INTO",
]);

function extractPosterHeadline(title: string): string[] {
  const cleaned = title
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const strong = cleaned.filter((w) => !THUMB_STOP_WORDS.has(w.toUpperCase()));
  const source = strong.length >= 3 ? strong : cleaned;
  const top3 = source.slice(0, 3).map((w) => w.toUpperCase());
  if (top3.length === 0) return ["DEEP", "FOCUS", "SYSTEM"];
  return top3;
}

function drawThumbnailPoster(canvas: HTMLCanvasElement, video: VideoProject) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = 1280;
  const H = 720;
  ctx.clearRect(0, 0, W, H);

  // 1. Left Half: Dark crimson / midnight indigo dramatic panel
  const leftGrad = ctx.createLinearGradient(0, 0, 680, H);
  leftGrad.addColorStop(0, "#1e1b4b");
  leftGrad.addColorStop(0.55, "#450a0a");
  leftGrad.addColorStop(1, "#090d1a");
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle theatrical crimson velvet rays on left
  const velvetGlow = ctx.createRadialGradient(260, H * 0.52, 20, 260, H * 0.52, 460);
  velvetGlow.addColorStop(0, "rgba(220, 38, 38, 0.28)");
  velvetGlow.addColorStop(0.6, "rgba(127, 29, 29, 0.12)");
  velvetGlow.addColorStop(1, "rgba(2, 6, 23, 0)");
  ctx.fillStyle = velvetGlow;
  ctx.fillRect(0, 0, 740, H);

  // 2. Right Half: Stylized geometric backdrop + warm rim glow matching activeVideo.style
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(600, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  ctx.lineTo(540, H);
  ctx.closePath();
  ctx.clip();

  const styleBgMap: Record<VisualStyle, [string, string, string]> = {
    paper_billions: ["#064e3b", "#0f766e", "#f59e0b"],
    cinematic_noir: ["#020617", "#1e1b4b", "#f59e0b"],
    watercolor_storybook: ["#0c4a6e", "#0369a1", "#fb7185"],
    slate_blueprint: ["#020617", "#0f172a", "#10b981"],
    anime_cel: ["#1e3a8a", "#9f1239", "#fde047"],
    whiteboard_sketch: ["#1e293b", "#0f172a", "#38bdf8"],
    "3d_diorama": ["#3b0764", "#1e1b4b", "#a855f7"],
  };
  const [rTop, rBot, rAccent] = styleBgMap[video.style] ?? styleBgMap.paper_billions;

  const rightGrad = ctx.createLinearGradient(600, 0, W, H);
  rightGrad.addColorStop(0, rTop);
  rightGrad.addColorStop(1, rBot);
  ctx.fillStyle = rightGrad;
  ctx.fillRect(540, 0, 740, H);

  // Warm rim glow behind hero subject
  const rimGlow = ctx.createRadialGradient(935, 340, 30, 935, 340, 340);
  rimGlow.addColorStop(0, "rgba(251, 191, 36, 0.55)");
  rimGlow.addColorStop(0.45, "rgba(245, 158, 11, 0.22)");
  rimGlow.addColorStop(1, "rgba(2, 6, 23, 0)");
  ctx.fillStyle = rimGlow;
  ctx.fillRect(540, 0, 740, H);

  // Stylized geometric hero subject per visual style (kept clear of lower-right badge zone)
  const heroX = 940;
  const heroY = 335;

  if (video.style === "paper_billions") {
    // Layered paper-cut sun + rising mountains + golden monolith
    ctx.fillStyle = "rgba(253, 224, 71, 0.85)";
    ctx.beginPath();
    ctx.arc(heroX + 80, 195, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.moveTo(580, 620);
    ctx.lineTo(840, 290);
    ctx.lineTo(1110, 620);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.moveTo(740, 620);
    ctx.lineTo(1010, 240);
    ctx.lineTo(1260, 560);
    ctx.lineTo(1260, 620);
    ctx.closePath();
    ctx.fill();
  } else if (video.style === "slate_blueprint") {
    ctx.strokeStyle = "rgba(16, 185, 129, 0.2)";
    ctx.lineWidth = 1.5;
    for (let gx = 580; gx < W; gx += 44) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 0; gy < H; gy += 44) {
      ctx.beginPath();
      ctx.moveTo(560, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    // Isometric wireframe prism
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(heroX, heroY - 165);
    ctx.lineTo(heroX + 155, heroY - 75);
    ctx.lineTo(heroX + 155, heroY + 95);
    ctx.lineTo(heroX, heroY + 185);
    ctx.lineTo(heroX - 155, heroY + 95);
    ctx.lineTo(heroX - 155, heroY - 75);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(heroX - 155, heroY - 75);
    ctx.lineTo(heroX, heroY + 15);
    ctx.lineTo(heroX + 155, heroY - 75);
    ctx.moveTo(heroX, heroY + 15);
    ctx.lineTo(heroX, heroY + 185);
    ctx.stroke();
  } else if (video.style === "anime_cel") {
    // Dynamic speed beams + radiant hero star crest
    ctx.strokeStyle = "rgba(253, 224, 71, 0.25)";
    ctx.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(heroX + Math.cos(ang) * 90, heroY + Math.sin(ang) * 90);
      ctx.lineTo(heroX + Math.cos(ang) * 340, heroY + Math.sin(ang) * 340);
      ctx.stroke();
    }
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 150 : 62;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      if (i === 0) ctx.moveTo(heroX + Math.cos(a) * r, heroY + Math.sin(a) * r);
      else ctx.lineTo(heroX + Math.cos(a) * r, heroY + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // Geometric hero emblem + orbital rings with golden rim light
    ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(heroX, heroY, 165, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rAccent;
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.arc(heroX, heroY, 215, 0.3, Math.PI * 1.8);
    ctx.stroke();
    ctx.setLineDash([]);

    const coreGrad = ctx.createLinearGradient(heroX - 110, heroY - 120, heroX + 110, heroY + 120);
    coreGrad.addColorStop(0, "#fef08a");
    coreGrad.addColorStop(0.5, rAccent);
    coreGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.moveTo(heroX, heroY - 135);
    ctx.lineTo(heroX + 125, heroY);
    ctx.lineTo(heroX, heroY + 135);
    ctx.lineTo(heroX - 125, heroY);
    ctx.closePath();
    ctx.fill();
  }

  // Rim light split beam at 50/50 boundary
  const seamGrad = ctx.createLinearGradient(540, H, 605, 0);
  seamGrad.addColorStop(0, "rgba(251, 191, 36, 0.15)");
  seamGrad.addColorStop(0.5, "rgba(253, 224, 71, 0.9)");
  seamGrad.addColorStop(1, "rgba(251, 191, 36, 0.15)");
  ctx.strokeStyle = seamGrad;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(540, H);
  ctx.lineTo(600, 0);
  ctx.stroke();

  // Keep lower-right YouTube timestamp safe zone clean & dark
  const safeVignette = ctx.createRadialGradient(W - 90, H - 50, 20, W - 90, H - 50, 220);
  safeVignette.addColorStop(0, "rgba(2, 6, 23, 0.88)");
  safeVignette.addColorStop(1, "rgba(2, 6, 23, 0)");
  ctx.fillStyle = safeVignette;
  ctx.fillRect(W - 320, H - 170, 320, 170);

  ctx.restore();

  // 3. Left Half 2-Tier Theatrical Typography
  // Tier 1: Midnight-indigo pill badge
  const pillText = video.format.replace(/_/g, " ").toUpperCase();
  ctx.font = "800 26px Inter, system-ui, sans-serif";
  const pillTextW = ctx.measureText(pillText).width;
  const pillW = Math.min(480, pillTextW + 52);
  const pillX = 56;
  const pillY = 122;

  ctx.fillStyle = "#0f172a";
  const pillR = 27;
  ctx.beginPath();
  ctx.moveTo(pillX + pillR, pillY);
  ctx.lineTo(pillX + pillW - pillR, pillY);
  ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + pillR);
  ctx.lineTo(pillX + pillW, pillY + 54 - pillR);
  ctx.quadraticCurveTo(pillX + pillW, pillY + 54, pillX + pillW - pillR, pillY + 54);
  ctx.lineTo(pillX + pillR, pillY + 54);
  ctx.quadraticCurveTo(pillX, pillY + 54, pillX, pillY + 54 - pillR);
  ctx.lineTo(pillX, pillY + pillR);
  ctx.quadraticCurveTo(pillX, pillY, pillX + pillR, pillY);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#fbbf24";
  ctx.stroke();

  ctx.fillStyle = "#fde68a";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(pillText, pillX + 26, pillY + 28, pillW - 52);

  // Tier 2: Monumental 3D Solid-Gold 3-Word Headline
  const words = extractPosterHeadline(video.title);
  const startY = words.length === 3 ? 280 : 320;
  const lineStep = 114;

  words.forEach((word, idx) => {
    const y = startY + idx * lineStep;
    const fontSize = word.length > 9 ? 82 : word.length > 6 ? 94 : 106;
    ctx.font = `900 ${fontSize}px Inter, Impact, system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    // Deep 3D extrusion stack
    for (let depth = 10; depth >= 1; depth--) {
      ctx.fillStyle = depth > 6 ? "#2a0808" : "#78350f";
      ctx.fillText(word, 56 + depth * 1.4, y + depth * 1.8, 505);
    }

    // Metallic 3D gold gradient face
    const goldGrad = ctx.createLinearGradient(56, y - fontSize * 0.5, 56, y + fontSize * 0.5);
    goldGrad.addColorStop(0, "#fef9c3");
    goldGrad.addColorStop(0.35, "#fbbf24");
    goldGrad.addColorStop(0.7, "#d97706");
    goldGrad.addColorStop(1, "#fef08a");
    ctx.fillStyle = goldGrad;
    ctx.fillText(word, 56, y, 505);

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.strokeText(word, 56, y, 505);
  });

  // Subtle style tag in lower-left (leaving lower-right completely clear)
  ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
  ctx.font = "600 20px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(
    `${video.style.replace(/_/g, " ").toUpperCase()} · ${Math.round(video.duration_sec)}S`,
    58,
    H - 54
  );
}

function getTitleLengthBadge(len: number): {
  label: string;
  className: string;
} {
  if (len <= 55) {
    return {
      label: "Mobile Optimal",
      className: "border-emerald-200 bg-emerald-50/70 text-emerald-700",
    };
  }
  if (len <= 70) {
    return {
      label: "Desktop OK",
      className: "border-amber-200 bg-amber-50/70 text-amber-700",
    };
  }
  return {
    label: "Truncated",
    className: "border-rose-200 bg-rose-50/70 text-rose-700",
  };
}

interface RetentionPoint {
  sec: number;
  pct: number;
  isSceneStart?: boolean;
}

function buildRetentionCurve(video: VideoProject): {
  points: RetentionPoint[];
  avgRetention: number;
} {
  const totalDur = Math.max(1, video.duration_sec || 1);
  const scenes = video.scenes;
  if (scenes.length === 0) {
    return {
      points: [
        { sec: 0, pct: 100 },
        { sec: totalDur, pct: 64 },
      ],
      avgRetention: 78,
    };
  }

  const pts: RetentionPoint[] = [{ sec: 0, pct: 100, isSceneStart: true }];
  let currentPct = 100;

  scenes.forEach((sc, idx) => {
    const start = Math.max(0, sc.start_sec);
    const end = Math.min(totalDur, sc.end_sec);
    const mid = start + (end - start) * 0.55;

    if (idx === 0) {
      // Natural hook stabilization
      currentPct = 91;
      pts.push({ sec: Math.min(totalDur, start + (end - start) * 0.35), pct: 95 });
      pts.push({ sec: end, pct: currentPct });
    } else {
      // Scene transition pattern-interrupt lift (+3.5% if transient stamp present, +2% otherwise)
      const lift = sc.transient_stamp ? 3.5 : 2.0;
      const lifted = Math.min(96, currentPct + lift);
      pts.push({ sec: start + 0.1, pct: Number(lifted.toFixed(1)), isSceneStart: true });
      const drop = 4.2 + (idx % 2) * 1.4;
      const midVal = Math.max(52, lifted - drop * 0.45);
      currentPct = Math.max(48, lifted - drop);
      pts.push({ sec: mid, pct: Number(midVal.toFixed(1)) });
      pts.push({ sec: end, pct: Number(currentPct.toFixed(1)) });
    }
  });

  const avg =
    pts.reduce((acc, p) => acc + p.pct, 0) / Math.max(1, pts.length);
  return { points: pts, avgRetention: Math.round(avg) };
}

type VideoStepId = "brief" | "stage" | "packaging";

const FORMAT_POLICY_GUIDANCE: Record<
  VideoFormat,
  { badge: string; aspect: "16:9" | "9:16"; policyNote: string }
> = {
  multi_scene: {
    badge: "16:9 Long-Form / B-Roll",
    aspect: "16:9",
    policyNote:
      "Pairs original voice/on-camera segments with scene-varied B-roll every 5–8s to clear July 2025 Swap-Test checks.",
  },
  shorts: {
    badge: "9:16 Shorts ≤180s",
    aspect: "9:16",
    policyNote:
      "Supports up to 3-minute (180s) YouTube Shorts. Open with an immediate 0s visual/vocal hook and dynamic karaoke pacing.",
  },
  whiteboard: {
    badge: "16:9 Visual Essay",
    aspect: "16:9",
    policyNote:
      "Progressive ink strokes & custom diagrams prove high human editorial authorship under YPP originality rules.",
  },
  animated_podcast: {
    badge: "16:9 2-Host Podcast",
    aspect: "16:9",
    policyNote:
      "Split-screen 2-host dialogue & waveforms; ideal for clipping 60s–180s Shorts highlights and marking Paid Promotion sponsors.",
  },
  ai_avatar: {
    badge: "16:9 Presenter Stage",
    aspect: "16:9",
    policyNote:
      "Bind a Character DNA seed for consistent presenter identity; check Altered/Synthetic Content when using realistic AI hosts.",
  },
  single_scene: {
    badge: "16:9 Music Visualizer",
    aspect: "16:9",
    policyNote:
      "Continuous animated particle/waveform motion required — static single-image audio loops risk Inauthentic Content flags.",
  },
};

const AUTO_DUB_SAMPLE_LANGS = [
  "Spanish",
  "Hindi",
  "Portuguese",
  "Tamil",
  "Japanese",
  "German",
  "French",
  "Arabic",
  "Korean",
  "Indonesian",
];

export const VideoStudio: React.FC<VideoStudioProps> = ({
  remixTopic,
  onRemixConsumed,
  focusVideoId,
  onFocusVideoConsumed,
  activeSection,
  onSectionChange,
}) => {
  const [localStep, setLocalStep] = useState<VideoStepId>("brief");
  const activeStep = (activeSection as VideoStepId | undefined) ?? localStep;
  const setActiveStep = (next: VideoStepId) => {
    setLocalStep(next);
    onSectionChange?.(next);
  };
  const [videos, setVideos] = useState<VideoProject[]>([]);
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [activeVideo, setActiveVideo] = useState<VideoProject | null>(null);

  // Video form state
  const [topic, setTopic] = useState("How Compound Focus Beats Raw Talent in the AI Era");
  const [format, setFormat] = useState<VideoFormat>("multi_scene");
  const [style, setStyle] = useState<VisualStyle>("paper_billions");
  const [durationMinutes, setDurationMinutes] = useState<number>(3.0);
  const [voiceId, setVoiceId] = useState("am_michael");
  const [characterId, setCharacterId] = useState<string>("");
  const [customScript, setCustomScript] = useState("");
  const [showCustomScript, setShowCustomScript] = useState(false);
  const [enforceZeroCta, setEnforceZeroCta] = useState(true);

  const [loadingList, setLoadingList] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [seekToSec, setSeekToSec] = useState<number | null>(null);
  const [selectedTitleOverride, setSelectedTitleOverride] = useState<string | null>(null);
  const thumbCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Step 3: 2026 Policy, Paid Promo & 27-Language Auto-Dubbing readiness state
  const [autoDubbingEnabled, setAutoDubbingEnabled] = useState(true);
  const [dubChecks, setDubChecks] = useState({
    cleanStem: true,
    noHardsubs: true,
    authorizedVoice: true,
    pacingHeadroom: true,
  });
  const [hasPaidSponsor, setHasPaidSponsor] = useState(false);
  const [paidPromoChecked, setPaidPromoChecked] = useState(true);
  const [exportInspectTab, setExportInspectTab] = useState<"openreel" | "srt" | "colab">("colab");

  // Character Vault drawer state
  const [vaultOpen, setVaultOpen] = useState(false);
  const [charName, setCharName] = useState("");
  const [charRole, setCharRole] = useState("Lead Strategist & Narrator");
  const [charDna, setCharDna] = useState("");
  const [charStyle, setCharStyle] = useState<VisualStyle>("paper_billions");
  const [charVoice, setCharVoice] = useState("am_michael");
  const [charPalette, setCharPalette] = useState("#10b981, #f59e0b, #0f172a");
  const [creatingChar, setCreatingChar] = useState(false);

  const loadAll = async () => {
    setLoadingList(true);
    try {
      const [vList, cList] = await Promise.all([api.listVideos(), api.listCharacters()]);
      setVideos(vList);
      setCharacters(cList);
      if (vList.length > 0 && !activeVideo) {
        setActiveVideo(vList[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load studio projects.");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (remixTopic) {
      setTopic(remixTopic);
      setActiveStep("brief");
      onRemixConsumed?.();
    }
  }, [remixTopic, onRemixConsumed]);

  useEffect(() => {
    if (focusVideoId) {
      const found = videos.find((v) => v.id === focusVideoId);
      if (found) {
        setActiveVideo(found);
        setActiveStep("stage");
        onFocusVideoConsumed?.();
      } else {
        api
          .listVideos()
          .then((list) => {
            setVideos(list);
            const match = list.find((v) => v.id === focusVideoId);
            if (match) {
              setActiveVideo(match);
              setActiveStep("stage");
            }
          })
          .finally(() => onFocusVideoConsumed?.());
      }
    }
  }, [focusVideoId, videos, onFocusVideoConsumed]);

  const handleFormatChange = (nextFormat: VideoFormat) => {
    setFormat(nextFormat);
    if (nextFormat === "shorts" && durationMinutes > 3.0) {
      setDurationMinutes(1.5);
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const effectiveDuration =
        format === "shorts" ? Math.min(3.0, Math.max(0.5, durationMinutes)) : durationMinutes;
      const created = await api.createVideo({
        topic: topic.trim(),
        format,
        style,
        duration_minutes: effectiveDuration,
        voice_id: voiceId,
        character_id: characterId || null,
        custom_script: showCustomScript && customScript.trim() ? customScript.trim() : null,
        enforce_zero_cta: enforceZeroCta,
      });
      setVideos((prev) => [created, ...prev]);
      setActiveVideo(created);
      setActiveStep("stage");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to synthesize video project.");
    } finally {
      setCreating(false);
    }
  };

  const handleSelectProject = (video: VideoProject) => {
    setActiveVideo(video);
    setActiveStep("stage");
  };

  const handleDeleteVideo = async (id: string) => {
    try {
      await api.deleteVideo(id);
      const next = videos.filter((v) => v.id !== id);
      setVideos(next);
      if (activeVideo?.id === id) {
        setActiveVideo(next[0] ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project.");
    }
  };

  const handleCreateCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!charName.trim() || !charDna.trim()) return;
    setCreatingChar(true);
    setError(null);
    try {
      const palette = charPalette
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      const created = await api.createCharacter({
        name: charName.trim(),
        role: charRole.trim() || "Narrator / Host",
        visual_dna: charDna.trim(),
        palette: palette.length > 0 ? palette : ["#10b981", "#f59e0b", "#0f172a"],
        style: charStyle,
        voice_id: charVoice,
      });
      setCharacters((prev) => [created, ...prev]);
      setCharacterId(created.id);
      setCharName("");
      setCharDna("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save character.");
    } finally {
      setCreatingChar(false);
    }
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  // Reset seek trigger shortly after dispatch so repeated clicks on the same scene seek cleanly
  useEffect(() => {
    if (seekToSec === null) return;
    const t = setTimeout(() => setSeekToSec(null), 50);
    return () => clearTimeout(t);
  }, [seekToSec]);

  const effectiveActiveVideo = useMemo(() => {
    if (!activeVideo) return null;
    const nextTitle = selectedTitleOverride ?? activeVideo.title;
    return nextTitle === activeVideo.title
      ? activeVideo
      : { ...activeVideo, title: nextTitle };
  }, [activeVideo, selectedTitleOverride]);

  const titleVariants = useMemo(() => {
    if (!activeVideo) return [];
    const raw =
      activeVideo.title_variants && activeVideo.title_variants.length > 0
        ? activeVideo.title_variants
        : [activeVideo.title];
    return raw.slice(0, 3);
  }, [activeVideo]);

  useEffect(() => {
    setPlayheadSec(0);
    setSelectedTitleOverride(null);
  }, [activeVideo?.id]);

  useEffect(() => {
    if (activeStep === "packaging" && effectiveActiveVideo && thumbCanvasRef.current) {
      drawThumbnailPoster(thumbCanvasRef.current, effectiveActiveVideo);
    }
  }, [effectiveActiveVideo, activeStep]);

  const retentionData = useMemo(() => {
    if (!activeVideo) return null;
    return buildRetentionCurve(activeVideo);
  }, [activeVideo]);

  const handleJumpToTime = (sec: number) => {
    setSeekToSec(sec);
    setPlayheadSec(sec);
  };

  const handleDownloadThumbnail = () => {
    const canvas = thumbCanvasRef.current;
    if (!canvas || !activeVideo) return;
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${activeVideo.id}-thumbnail.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDownloadFullExportPack = () => {
    if (!effectiveActiveVideo) return;
    downloadTextFile(
      `${effectiveActiveVideo.id}.openreel.json`,
      JSON.stringify(effectiveActiveVideo.openreel_project, null, 2),
      "application/json"
    );
    setTimeout(() => {
      downloadTextFile(`${effectiveActiveVideo.id}.srt`, effectiveActiveVideo.srt_content);
    }, 150);
    setTimeout(() => {
      downloadTextFile(
        `colab_l4_render_${effectiveActiveVideo.id}.py`,
        effectiveActiveVideo.colab_l4_script
      );
    }, 300);
  };

  const studioSections: FlowSection[] = useMemo(
    () => [
      {
        id: "brief",
        label: "1. Brief, Format & Script",
        badge: `${videos.length} Saved`,
      },
      {
        id: "stage",
        label: "2. Stage Player & Timeline",
        badge: effectiveActiveVideo ? `${effectiveActiveVideo.scenes.length} Scenes` : undefined,
      },
      {
        id: "packaging",
        label: "3. Packaging, Auto-Dubbing & Export",
        badge: "27-Lang Ready",
      },
    ],
    [videos.length, effectiveActiveVideo]
  );

  const dubReadinessCount = Object.values(dubChecks).filter(Boolean).length;
  const activeFormatMeta = FORMAT_POLICY_GUIDANCE[format];
  const activeFormatOption = VIDEO_FORMAT_OPTIONS.find((f) => f.value === format);

  return (
    <div className="space-y-6">
      <PageHeroCard
        accent="teal_coral"
        badge="PRODUCTION SUITE · 6 FORMATS"
        title="Creator & Faceless Video Studio"
        subtitle="Produce On-Camera B-Roll, 3-Min Shorts (<=180s), 2-Host Video Podcasts, Music Visualizers & multi-scene films with live 60fps Canvas preview."
        icon={Film}
        metrics={[
          { label: "Saved Projects", value: String(videos.length) },
          { label: "Characters", value: String(characters.length) },
        ]}
        rightSlot={
          <button
            type="button"
            onClick={() => setVaultOpen(true)}
            className="studio-btn-secondary border-teal-200 bg-teal-50/80 text-teal-700 hover:bg-teal-100/80"
          >
            <Users className="h-4 w-4" />
            Character Vault ({characters.length})
          </button>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-600 hover:text-rose-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 3-Step Section Flow Navigation */}
      <SectionFlowBar
        sections={studioSections}
        activeId={activeStep}
        onChange={(id) => setActiveStep(id as VideoStepId)}
        rightSlot={
          effectiveActiveVideo ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="hidden text-slate-500 sm:inline">Active:</span>
              <span className="max-w-[220px] truncate rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1 font-semibold text-teal-800">
                {effectiveActiveVideo.title}
              </span>
            </div>
          ) : undefined
        }
      />

      <TriColorKpiStrip
        items={[
          {
            label: "Saved Studio Projects",
            value: String(videos.length),
            sub: effectiveActiveVideo ? `${effectiveActiveVideo.scenes.length} Scenes Active` : "Ready to Render",
            color: "teal",
            pct: Math.min(100, Math.max(25, videos.length * 16)),
          },
          {
            label: "Character DNA Vault",
            value: `${characters.length} Cast`,
            sub: "Consistent Presenter Identity",
            color: "indigo",
            pct: Math.min(100, Math.max(30, characters.length * 25)),
          },
          {
            label: "27-Lang Auto-Dubbing",
            value: `${dubReadinessCount}/4 Guards`,
            sub: enforceZeroCta ? "Zero-CTA Guard Enabled" : "Review Disclosure",
            color: "amber",
            pct: Math.round((dubReadinessCount / 4) * 100),
          },
        ]}
      />

      {/* STEP 1: BRIEF, FORMAT & SCRIPT */}
      {activeStep === "brief" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: New Video Blueprint */}
          <form onSubmit={handleCreateVideo} className="studio-card space-y-4 p-5 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-teal-600" />
                New Video Blueprint
              </h2>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-slate-300/65 bg-white/[0.14] px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {activeFormatMeta.badge}
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Zero-CTA Guard
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Topic or Hook
              </label>
              <textarea
                rows={2}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Why Micro-SaaS Workflows Replace 10-Person Agencies in 2026"
                className="studio-input resize-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Creator Format (All 2025–2027 Channels)
                </label>
                <select
                  value={format}
                  onChange={(e) => handleFormatChange(e.target.value as VideoFormat)}
                  className="studio-input"
                >
                  {VIDEO_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Visual Style</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value as VisualStyle)}
                  className="studio-input"
                >
                  {VISUAL_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Format Policy & Aspect Callout */}
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-teal-900">
                <span>
                  {activeFormatOption?.label} · {activeFormatMeta.aspect}
                </span>
                <span className="font-mono text-[11px] text-teal-700">
                  {activeFormatOption?.hint}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                {activeFormatMeta.policyNote}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700">
                    Duration ({durationMinutes.toFixed(1)} min · {Math.round(durationMinutes * 60)}s)
                  </label>
                  {format === "shorts" && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      Shorts ≤180s
                    </span>
                  )}
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={format === "shorts" ? 3.0 : 15}
                  step={0.5}
                  value={format === "shorts" ? Math.min(3.0, durationMinutes) : durationMinutes}
                  onChange={(e) => setDurationMinutes(parseFloat(e.target.value))}
                  className="mt-1.5 h-2 w-full cursor-pointer accent-teal-600"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(format === "shorts" ? [0.5, 1.0, 2.0, 3.0] : [1.5, 3.0, 6.0, 10.0]).map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDurationMinutes(preset)}
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                          durationMinutes === preset
                            ? "border-teal-500 bg-teal-50 text-teal-800"
                            : "border-slate-300/70 bg-white/[0.16] text-slate-700 hover:border-slate-400"
                        }`}
                      >
                        {preset < 1 ? `${preset * 60}s` : `${preset}m`}
                      </button>
                    )
                  )}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Voice Profile</label>
                <select
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                  className="studio-input"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Character DNA Anchor (Optional)
              </label>
              <select
                value={characterId}
                onChange={(e) => setCharacterId(e.target.value)}
                className="studio-input"
              >
                <option value="">No locked character (Dynamic stage)</option>
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={enforceZeroCta}
                  onChange={(e) => setEnforceZeroCta(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 bg-white accent-teal-600"
                />
                Enforce Zero-CTA YPP Rule
              </label>
              <button
                type="button"
                onClick={() => setShowCustomScript((v) => !v)}
                className="text-xs font-semibold text-amber-700 hover:text-amber-800"
              >
                {showCustomScript ? "Hide custom script" : "+ Custom script"}
              </button>
            </div>

            {showCustomScript && (
              <textarea
                rows={4}
                value={customScript}
                onChange={(e) => setCustomScript(e.target.value)}
                placeholder="Paste your narration paragraphs here (split across scenes automatically)..."
                className="studio-input font-mono text-xs"
              />
            )}

            <button type="submit" disabled={creating} className="studio-btn-primary w-full py-2.5">
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Synthesizing Scenes &amp; Advancing to Stage…
                </>
              ) : (
                <>
                  <Film className="h-4 w-4" />
                  Generate Video Project &amp; Open Stage
                </>
              )}
            </button>
          </form>

          {/* Right: Saved Projects List */}
          <div className="studio-card flex flex-col p-5 xl:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Saved Studio Projects ({videos.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Click any project to open Stage Player &amp; Timeline
                </p>
              </div>
              {loadingList && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
            </div>

            {videos.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/75 bg-white/[0.14] p-8 text-center">
                <Film className="mb-2 h-8 w-8 text-teal-600/50" />
                <p className="text-xs font-medium text-slate-700">No studio projects yet</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Generate your first blueprint on the left to unlock the 60fps Stage Player, NLE Timeline, and Export Pack.
                </p>
              </div>
            ) : (
              <div className="max-h-[540px] flex-1 space-y-2 overflow-y-auto pr-1">
                {videos.map((v) => {
                  const selected = activeVideo?.id === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => handleSelectProject(v)}
                      className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 transition ${
                        selected
                          ? "border-teal-500 bg-teal-50/60 shadow-sm"
                          : "border-slate-300/65 bg-white/[0.14] hover:border-teal-600/50 hover:bg-white/[0.24]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-semibold text-slate-900">{v.title}</p>
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                          <span className="rounded border border-slate-300/65 bg-white/[0.18] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                            {v.aspect_ratio}
                          </span>
                          <span>{v.format.replace(/_/g, " ")}</span>
                          <span>·</span>
                          <span>{v.style.replace(/_/g, " ")}</span>
                          <span>·</span>
                          <span>{Math.round(v.duration_sec)}s</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="hidden rounded-md bg-teal-600/10 px-2 py-0.5 text-[10px] font-semibold text-teal-700 group-hover:inline-flex">
                          Open Stage →
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteVideo(v.id);
                          }}
                          className="rounded p-1 text-slate-400 opacity-70 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                          title="Delete project"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: STAGE PLAYER & TIMELINE */}
      {activeStep === "stage" && (
        <div className="space-y-5">
          {effectiveActiveVideo ? (
            <>
              <CanvasVideoPlayer
                project={effectiveActiveVideo}
                seekToSec={seekToSec}
                onTimeUpdate={setPlayheadSec}
              />

              {/* Interactive 3-Track OpenReel Timeline + Predicted Retention % Curve */}
              {(() => {
                const totalDur = Math.max(1, effectiveActiveVideo.duration_sec || 1);
                const playheadPct = Math.max(0, Math.min(100, (playheadSec / totalDur) * 100));
                const svgW = 800;
                const svgH = 92;
                const padX = 8;
                const padY = 10;
                const plotW = svgW - padX * 2;
                const plotH = svgH - padY * 2;
                const pts = retentionData?.points ?? [];
                const mapX = (sec: number) =>
                  padX + Math.max(0, Math.min(1, sec / totalDur)) * plotW;
                const mapY = (pct: number) =>
                  padY + (1 - Math.max(0, Math.min(100, pct)) / 100) * plotH;
                const linePath = pts
                  .map(
                    (p, i) =>
                      `${i === 0 ? "M" : "L"} ${mapX(p.sec).toFixed(1)} ${mapY(p.pct).toFixed(1)}`
                  )
                  .join(" ");
                const areaPath =
                  pts.length > 0
                    ? `${linePath} L ${mapX(pts[pts.length - 1].sec).toFixed(1)} ${(padY + plotH).toFixed(1)} L ${mapX(pts[0].sec).toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
                    : "";

                return (
                  <div className="studio-card space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-teal-600" />
                        <h3 className="text-sm font-semibold text-slate-900">
                          Interactive 3-Track NLE Timeline &amp; Predicted Retention Curve
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 font-semibold text-emerald-700">
                          <Activity className="h-3 w-3" />
                          Predicted Avg Retention: {retentionData?.avgRetention ?? 78}%
                        </span>
                        <span className="font-mono text-[11px] text-slate-600">
                          {playheadSec.toFixed(1)}s / {totalDur.toFixed(1)}s
                        </span>
                      </div>
                    </div>

                    {/* Predicted Viewer Retention % Curve (SVG) */}
                    <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-2.5">
                      <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-slate-600">
                        <span>
                          Predicted Viewer Retention % (Hook Hold + Scene Pattern-Interrupt Lifts)
                        </span>
                        <span className="font-semibold text-teal-700">
                          Click any timeline clip below to seek
                        </span>
                      </div>
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="h-24 w-full overflow-visible"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <linearGradient id="retentionAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>

                        <rect x="0" y="0" width={svgW} height={svgH} fill="rgba(255,255,255,0.16)" rx="6" />

                        {/* Horizontal percentage reference lines */}
                        {[100, 75, 50].map((lvl) => {
                          const y = mapY(lvl);
                          return (
                            <g key={lvl}>
                              <line
                                x1={padX}
                                y1={y}
                                x2={svgW - padX}
                                y2={y}
                                stroke="#e2e8f0"
                                strokeDasharray="4 4"
                                strokeWidth="1"
                              />
                              <text x={padX + 2} y={y - 2} fill="#475569" fontSize="9">
                                {lvl}%
                              </text>
                            </g>
                          );
                        })}

                        {/* Scene boundary ticks */}
                        {effectiveActiveVideo.scenes.map((sc) => (
                          <line
                            key={`ret-sc-${sc.index}`}
                            x1={mapX(sc.start_sec)}
                            y1={padY}
                            x2={mapX(sc.start_sec)}
                            y2={padY + plotH}
                            stroke="#e2e8f0"
                            strokeDasharray="2 3"
                            strokeWidth="1"
                          />
                        ))}

                        {areaPath && <path d={areaPath} fill="url(#retentionAreaGrad)" />}
                        {linePath && (
                          <path
                            d={linePath}
                            fill="none"
                            stroke="#0d9488"
                            strokeWidth="2.2"
                            strokeLinejoin="round"
                          />
                        )}

                        {pts
                          .filter((p) => p.isSceneStart)
                          .map((p, idx) => (
                            <circle
                              key={`ret-dot-${idx}`}
                              cx={mapX(p.sec)}
                              cy={mapY(p.pct)}
                              r="3.2"
                              fill="#f59e0b"
                              stroke="#ffffff"
                              strokeWidth="1.2"
                            />
                          ))}

                        {/* Live Playhead */}
                        <line
                          x1={mapX(playheadSec)}
                          y1={padY - 2}
                          x2={mapX(playheadSec)}
                          y2={padY + plotH + 2}
                          stroke="#d97706"
                          strokeWidth="2"
                        />
                      </svg>
                    </div>

                    {/* 3-Track Interactive NLE Timeline */}
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-[#f8fafc] p-3">
                      {/* Track 1: Visuals & Motion */}
                      <div className="flex items-center gap-2">
                        <span className="w-28 shrink-0 text-[11px] font-semibold text-slate-800">
                          Visuals &amp; Motion
                        </span>
                        <div className="relative h-9 flex-1 overflow-hidden rounded-lg border border-slate-300/70 bg-white/[0.16]">
                          {effectiveActiveVideo.scenes.map((scene) => {
                            const left = (scene.start_sec / totalDur) * 100;
                            const width = Math.max(
                              2,
                              ((scene.end_sec - scene.start_sec) / totalDur) * 100
                            );
                            const isActive =
                              playheadSec >= scene.start_sec && playheadSec < scene.end_sec;
                            return (
                              <button
                                key={`vis-${scene.index}`}
                                type="button"
                                onClick={() => handleJumpToTime(scene.start_sec)}
                                style={{ left: `${left}%`, width: `${width}%` }}
                                title={`Jump to Scene ${scene.index + 1}: ${scene.title} (${scene.start_sec.toFixed(1)}s)`}
                                className={`absolute top-0.5 bottom-0.5 flex flex-col justify-center overflow-hidden rounded border px-1.5 text-left transition ${
                                  isActive
                                    ? "border-teal-500 bg-teal-50 text-teal-900 shadow-sm"
                                    : "border-slate-300/65 bg-white/[0.16] text-slate-800 hover:border-teal-600/55 hover:bg-teal-50/40"
                                }`}
                              >
                                <span className="truncate text-[10px] font-semibold">
                                  S{scene.index + 1} · {scene.title}
                                </span>
                                <span className="truncate text-[9px] text-slate-500">
                                  {scene.motion_vector}
                                </span>
                              </button>
                            );
                          })}
                          <div
                            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-500"
                            style={{ left: `${playheadPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Track 2: Transient Stamps */}
                      <div className="flex items-center gap-2">
                        <span className="w-28 shrink-0 text-[11px] font-semibold text-amber-700">
                          Transient Stamps
                        </span>
                        <div className="relative h-7 flex-1 overflow-hidden rounded-lg border border-slate-300/70 bg-white/[0.16]">
                          {effectiveActiveVideo.scenes
                            .filter((s) => Boolean(s.transient_stamp))
                            .map((scene) => {
                              const sStart = scene.stamp_start_sec ?? scene.start_sec + 0.25;
                              const sEnd =
                                scene.stamp_end_sec ?? Math.min(scene.end_sec, sStart + 2.0);
                              const left = (sStart / totalDur) * 100;
                              const width = Math.max(3, ((sEnd - sStart) / totalDur) * 100);
                              return (
                                <button
                                  key={`stamp-${scene.index}`}
                                  type="button"
                                  onClick={() => handleJumpToTime(scene.start_sec)}
                                  style={{ left: `${left}%`, width: `${width}%` }}
                                  title={`Stamp "${scene.transient_stamp}" @ ${sStart.toFixed(1)}s`}
                                  className="absolute top-1 bottom-1 truncate rounded border border-amber-300 bg-amber-50/80 px-1.5 text-left text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                                >
                                  {scene.transient_stamp}
                                </button>
                              );
                            })}
                          <div
                            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-500"
                            style={{ left: `${playheadPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Track 3: Karaoke Captions */}
                      <div className="flex items-center gap-2">
                        <span className="w-28 shrink-0 text-[11px] font-semibold text-sky-700">
                          Karaoke Captions
                        </span>
                        <div className="relative h-7 flex-1 overflow-hidden rounded-lg border border-slate-300/70 bg-white/[0.16]">
                          {effectiveActiveVideo.scenes.map((scene) => {
                            const left = (scene.start_sec / totalDur) * 100;
                            const width = Math.max(
                              2,
                              ((scene.end_sec - scene.start_sec) / totalDur) * 100
                            );
                            const wordCount =
                              scene.word_timings?.length ||
                              scene.narration.trim().split(/\s+/).filter(Boolean).length;
                            return (
                              <button
                                key={`cap-${scene.index}`}
                                type="button"
                                onClick={() => handleJumpToTime(scene.start_sec)}
                                style={{ left: `${left}%`, width: `${width}%` }}
                                title={`Seek captions to Scene ${scene.index + 1} (${wordCount} words)`}
                                className="absolute top-1 bottom-1 truncate rounded border border-sky-200 bg-sky-50/80 px-1.5 text-left text-[10px] font-medium text-sky-800 hover:bg-sky-100"
                              >
                                {wordCount}w · {scene.narration}
                              </button>
                            );
                          })}
                          <div
                            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-500"
                            style={{ left: `${playheadPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Scene-by-Scene Breakdown Cards */}
              <div className="studio-card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Scene-by-Scene Breakdown ({effectiveActiveVideo.scenes.length} Scenes)
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Click any scene card to jump playhead
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {effectiveActiveVideo.scenes.map((scene) => {
                    const isPlayingScene =
                      playheadSec >= scene.start_sec && playheadSec < scene.end_sec;
                    return (
                      <button
                        key={scene.index}
                        type="button"
                        onClick={() => handleJumpToTime(scene.start_sec)}
                        className={`rounded-xl border p-3 text-left transition ${
                          isPlayingScene
                            ? "border-teal-500 bg-teal-50/50 shadow-sm"
                            : "border-slate-300/65 bg-white/[0.14] hover:border-teal-600/50 hover:bg-white/[0.24]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                            <Play className="h-3 w-3" />
                            Scene {scene.index + 1} · {scene.title}
                          </span>
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-700">
                            {scene.start_sec.toFixed(1)}s–{scene.end_sec.toFixed(1)}s
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                          {scene.narration}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                            {scene.motion_vector}
                          </span>
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                            {scene.geometry_kind}
                          </span>
                          {scene.transient_stamp && (
                            <span className="rounded border border-amber-200 bg-amber-50/70 px-2 py-0.5 font-semibold text-amber-700">
                              Stamp: {scene.transient_stamp}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="studio-card flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
              <Film className="mb-3 h-10 w-10 text-teal-600/60" />
              <h3 className="text-base font-semibold text-slate-900">
                No Active Video Project Selected
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-600">
                Create a new blueprint or pick a saved project in Step 1 to launch the 60fps Canvas Player and 3-Track NLE Timeline.
              </p>
              <button
                type="button"
                onClick={() => setActiveStep("brief")}
                className="studio-btn-secondary mt-4 px-4 py-2 text-xs"
              >
                Go to 1. Brief, Format &amp; Script
              </button>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: PACKAGING, AUTO-DUBBING & EXPORT */}
      {activeStep === "packaging" && (
        <div className="space-y-5">
          {effectiveActiveVideo ? (
            <>
              {/* YouTube Studio Test & Compare Title Switcher + Live 16:9 Thumbnail Poster Generator */}
              <div className="studio-card space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-amber-600" />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        YouTube Studio &ldquo;Test &amp; Compare&rdquo; Title Switcher &amp; 16:9 Poster Generator
                      </h3>
                      <p className="text-[11px] text-slate-600">
                        YouTube&apos;s native Test &amp; Compare optimizes for{" "}
                        <span className="font-semibold text-teal-700">Watch-Time Share</span>, not empty clickbait CTR!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadThumbnail}
                    className="studio-btn-amber px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Thumbnail (.png)
                  </button>
                </div>

                <div className="space-y-2.5 studio-subcard p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                        Active Test Variant (Updates Live Poster Headline)
                      </span>
                      <p className="mt-0.5 text-xs font-bold text-slate-900">
                        {effectiveActiveVideo.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(() => {
                        const len = effectiveActiveVideo.title.length;
                        const badge = getTitleLengthBadge(len);
                        return (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                          >
                            {len} chars · {badge.label}
                          </span>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => copyText("title", effectiveActiveVideo.title)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-400 hover:text-teal-700"
                      >
                        {copiedKey === "title" ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy Title
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                    {titleVariants.map((variant, idx) => {
                      const isSelected = effectiveActiveVideo.title === variant;
                      const len = variant.length;
                      const badge = getTitleLengthBadge(len);
                      const label = String.fromCharCode(65 + idx);
                      return (
                        <button
                          key={`${effectiveActiveVideo.id}-title-var-${idx}`}
                          type="button"
                          onClick={() => setSelectedTitleOverride(variant)}
                          className={`flex flex-col justify-between gap-2 rounded-lg border p-2.5 text-left transition ${
                            isSelected
                              ? "border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80"
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                isSelected
                                  ? "bg-teal-600 text-white"
                                  : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              {label}
                            </span>
                            <span className="line-clamp-2 text-xs font-semibold leading-snug text-slate-900">
                              {variant}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-1 pt-0.5">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                            >
                              {len} chars · {badge.label}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-bold text-teal-700">Active</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 lg:col-span-7">
                    <canvas
                      ref={thumbCanvasRef}
                      width={1280}
                      height={720}
                      className="aspect-video w-full rounded-lg shadow-md"
                    />
                  </div>

                  <div className="flex flex-col justify-between space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 lg:col-span-5">
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                          <Palette className="h-3.5 w-3.5 text-amber-600" />
                          Movie-Poster Prompt (nano-pro)
                        </h4>
                        <button
                          type="button"
                          onClick={() => copyText("thumb", effectiveActiveVideo.thumbnail_prompt)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800"
                        >
                          {copiedKey === "thumb" ? (
                            <>
                              <Check className="h-3 w-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy Prompt
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1.5 rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-slate-700">
                        {effectiveActiveVideo.thumbnail_prompt}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800">
                          YouTube Description (Zero-CTA)
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText("desc", effectiveActiveVideo.description)}
                          className="text-[11px] font-medium text-teal-700 hover:text-teal-800"
                        >
                          {copiedKey === "desc" ? "Copied!" : "Copy description"}
                        </button>
                      </div>
                      <p className="mt-1 line-clamp-4 rounded-lg border border-slate-300/65 bg-white/[0.16] p-2.5 text-xs text-slate-700">
                        {effectiveActiveVideo.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2026 Policy & 27-Language Auto-Dubbing Pre-Flight Card */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="studio-card space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <ShieldCheck className="h-4 w-4 text-teal-600" />
                      2026 YPP Policy &amp; Disclosure Pre-Flight
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        effectiveActiveVideo.preflight.zero_cta_passed
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                          : "border-amber-200 bg-amber-50/70 text-amber-700"
                      }`}
                    >
                      Swap-Test Score: {effectiveActiveVideo.preflight.swap_test_uniqueness_score}/10
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg border border-slate-300/65 bg-white/[0.16] px-3 py-2">
                      <span className="text-slate-700">Zero-CTA Purity</span>
                      {effectiveActiveVideo.preflight.zero_cta_passed ? (
                        <span className="flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Passed
                        </span>
                      ) : (
                        <span className="font-semibold text-rose-700">
                          {effectiveActiveVideo.preflight.zero_cta_violations.length} violation(s)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-slate-300/65 bg-white/[0.16] px-3 py-2">
                      <span className="text-slate-700">Title Hygiene</span>
                      <span
                        className={`font-semibold ${
                          effectiveActiveVideo.preflight.title_hygiene_ok
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {effectiveActiveVideo.preflight.title_hygiene_ok
                          ? "Clean & Search-Ready"
                          : "Review Title"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-slate-300/65 bg-white/[0.16] px-3 py-2">
                      <span className="text-slate-700">Synthetic / Altered Media Disclosure</span>
                      <span className="font-semibold text-amber-700">
                        {effectiveActiveVideo.preflight.synthetic_disclosure_required
                          ? "Check Altered Content box"
                          : "Not required"}
                      </span>
                    </div>

                    {/* Paid Promotion / Sponsorship Disclosure Reminder */}
                    <div className="rounded-lg border border-slate-300/65 bg-white/[0.16] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-medium text-slate-800">
                          <Megaphone className="h-3.5 w-3.5 text-amber-600" />
                          Paid Promotion / Brand Sponsor
                        </span>
                        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={hasPaidSponsor}
                            onChange={(e) => setHasPaidSponsor(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-teal-600"
                          />
                          Includes sponsor
                        </label>
                      </div>
                      {hasPaidSponsor ? (
                        <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                          <input
                            type="checkbox"
                            checked={paidPromoChecked}
                            onChange={(e) => setPaidPromoChecked(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-amber-600"
                          />
                          YouTube Studio &ldquo;My video contains paid promotion&rdquo; box verified
                        </label>
                      ) : (
                        <p className="mt-1 text-[11px] text-slate-500">
                          Reminder: Enable Paid Promotion &amp; Synthetic Media checkboxes in YouTube Studio whenever sponsored or photorealistic AI scenes are used.
                        </p>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600">
                      {effectiveActiveVideo.preflight.duration_diversity_note}
                    </p>
                  </div>
                </div>

                {/* 27-Language Expressive AI Auto-Dubbing Readiness */}
                <div className="studio-card space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Languages className="h-4 w-4 text-teal-600" />
                      27-Language Expressive AI Auto-Dubbing
                    </h3>
                    <button
                      type="button"
                      onClick={() => setAutoDubbingEnabled((v) => !v)}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold transition ${
                        autoDubbingEnabled
                          ? "border-teal-500 bg-teal-50 text-teal-800"
                          : "border-slate-300/70 bg-white/[0.16] text-slate-600"
                      }`}
                    >
                      {autoDubbingEnabled
                        ? `Enabled (${dubReadinessCount}/4 Ready)`
                        : "Auto-Dub Off"}
                    </button>
                  </div>

                  <p className="text-xs text-slate-600">
                    YouTube&apos;s Expressive AI Auto-Dubbing translates vocal tone and emotion across{" "}
                    <span className="font-semibold text-slate-900">27 languages</span>. Verify stem separation and caption hygiene before upload:
                  </p>

                  <div className="space-y-1.5 text-xs">
                    {[
                      {
                        key: "cleanStem" as const,
                        label: "Clean isolated vocal stem (BGM ducked ≤ -24 dB for dubbing)",
                      },
                      {
                        key: "noHardsubs" as const,
                        label: "Zero baked-in full-paragraph subtitles (transient stamps only)",
                      },
                      {
                        key: "authorizedVoice" as const,
                        label: "Original human or authorized voice (passes Reused Content check)",
                      },
                      {
                        key: "pacingHeadroom" as const,
                        label: "0.84x–1.0x pacing headroom for translated phrasing expansion",
                      },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-300/65 bg-white/[0.14] px-3 py-2 hover:bg-white/[0.24]"
                      >
                        <span className="text-slate-700">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={dubChecks[item.key]}
                          onChange={(e) =>
                            setDubChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                          }
                          className="h-4 w-4 shrink-0 rounded accent-teal-600"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    {AUTO_DUB_SAMPLE_LANGS.map((lang) => (
                      <span
                        key={lang}
                        className="rounded-md border border-slate-300/65 bg-white/[0.16] px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                      >
                        {lang}
                      </span>
                    ))}
                    <span className="rounded-md border border-teal-200 bg-teal-50/70 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                      +17 more
                    </span>
                  </div>
                </div>
              </div>

              {/* 1-Click Export Pack: OpenReel v1.2.0 JSON, .srt Captions & Colab L4 Render Script */}
              <div className="studio-card space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Download className="h-4 w-4 text-teal-600" />
                      1-Click Export Pack (OpenReel v1.2.0 + .srt + Colab L4 Cloud Render)
                    </h3>
                    <p className="text-xs text-slate-600">
                      Download production-ready project files for OpenReel Video, YouTube multi-language captions, and Google Colab L4 GPU rendering.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadFullExportPack}
                    className="studio-btn-primary px-4 py-2 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download All 3 Export Files
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {/* OpenReel v1.2.0 JSON */}
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-300/65 bg-white/[0.16] p-3.5">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <FileJson className="h-4 w-4 text-teal-600" />
                          OpenReel v1.2.0 JSON
                        </span>
                        <span className="rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-700">
                          .openreel.json
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Multi-track timeline with visual clips, transient stamps, and word timings.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `${effectiveActiveVideo.id}.openreel.json`,
                            JSON.stringify(effectiveActiveVideo.openreel_project, null, 2),
                            "application/json"
                          )
                        }
                        className="studio-btn-secondary flex-1 py-1.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            "openreel",
                            JSON.stringify(effectiveActiveVideo.openreel_project, null, 2)
                          )
                        }
                        className="studio-btn-secondary px-2.5 py-1.5 text-xs"
                        title="Copy JSON"
                      >
                        {copiedKey === "openreel" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* .srt Captions */}
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-300/65 bg-white/[0.16] p-3.5">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <FileText className="h-4 w-4 text-amber-600" />
                          .srt Captions
                        </span>
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700">
                          .srt
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Time-coded SubRip captions ready for YouTube Studio &amp; 27-language dubbing.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `${effectiveActiveVideo.id}.srt`,
                            effectiveActiveVideo.srt_content
                          )
                        }
                        className="studio-btn-secondary flex-1 py-1.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText("srt", effectiveActiveVideo.srt_content)}
                        className="studio-btn-secondary px-2.5 py-1.5 text-xs"
                        title="Copy SRT"
                      >
                        {copiedKey === "srt" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Colab L4 Cloud Render Script */}
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-300/65 bg-white/[0.16] p-3.5">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <FileCode2 className="h-4 w-4 text-sky-600" />
                          Colab L4 Render Script
                        </span>
                        <span className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700">
                          .py
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Offload 1080p NVENC rendering &amp; Whisper sync to Colab L4 GPU (zero local heat).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `colab_l4_render_${effectiveActiveVideo.id}.py`,
                            effectiveActiveVideo.colab_l4_script
                          )
                        }
                        className="studio-btn-secondary flex-1 py-1.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText("colab", effectiveActiveVideo.colab_l4_script)}
                        className="studio-btn-secondary px-2.5 py-1.5 text-xs"
                        title="Copy Colab Script"
                      >
                        {copiedKey === "colab" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Compact Export Source Inspector */}
                <div className="studio-subcard p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      Export Payload Inspector
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-300/70 bg-white/[0.16] p-0.5">
                      {(
                        [
                          { id: "colab", label: "Colab L4 Script" },
                          { id: "srt", label: ".srt Captions" },
                          { id: "openreel", label: "OpenReel v1.2.0" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setExportInspectTab(tab.id)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                            exportInspectTab === tab.id
                              ? "border-teal-600/60 bg-teal-500/[0.12] text-teal-900"
                              : "border-transparent text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre className="max-h-44 overflow-auto rounded-lg border border-slate-300/65 bg-white/[0.18] p-3 font-mono text-[11px] text-slate-800">
                    {exportInspectTab === "colab"
                      ? effectiveActiveVideo.colab_l4_script
                      : exportInspectTab === "srt"
                      ? effectiveActiveVideo.srt_content
                      : JSON.stringify(effectiveActiveVideo.openreel_project, null, 2)}
                  </pre>
                </div>
              </div>
            </>
          ) : (
            <div className="studio-card flex min-h-[380px] flex-col items-center justify-center p-8 text-center">
              <Sparkles className="mb-3 h-10 w-10 text-teal-600/60" />
              <h3 className="text-base font-semibold text-slate-900">
                Select or Generate a Video First
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-600">
                Packaging, Test &amp; Compare titles, 27-Language Auto-Dubbing checks, and the 1-Click Export Pack unlock once a project is selected.
              </p>
              <button
                type="button"
                onClick={() => setActiveStep("brief")}
                className="studio-btn-secondary mt-4 px-4 py-2 text-xs"
              >
                Go to 1. Brief, Format &amp; Script
              </button>
            </div>
          )}
        </div>
      )}

      {/* Section Navigation Footer */}
      <SectionNavFooter
        sections={studioSections}
        activeId={activeStep}
        onChange={(id) => setActiveStep(id as VideoStepId)}
      />

      {/* Character Vault Drawer */}
      {vaultOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-teal-600" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Character DNA Vault</h2>
                  <p className="text-xs text-slate-600">
                    Lock recurring presenters with deterministic seeds & palettes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVaultOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <form
                onSubmit={handleCreateCharacter}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700">
                  <Plus className="h-3.5 w-3.5" /> Mint New Character
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={charName}
                    onChange={(e) => setCharName(e.target.value)}
                    placeholder="Character Name"
                    className="studio-input"
                    required
                  />
                  <input
                    type="text"
                    value={charRole}
                    onChange={(e) => setCharRole(e.target.value)}
                    placeholder="Role (e.g., Host)"
                    className="studio-input"
                  />
                </div>
                <textarea
                  rows={2}
                  value={charDna}
                  onChange={(e) => setCharDna(e.target.value)}
                  placeholder="Visual DNA: e.g., Warm minimalist paper-cut mentor in emerald coat, round glasses, clean silhouette"
                  className="studio-input"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={charStyle}
                    onChange={(e) => setCharStyle(e.target.value as VisualStyle)}
                    className="studio-input"
                  >
                    {VISUAL_STYLE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={charVoice}
                    onChange={(e) => setCharVoice(e.target.value)}
                    className="studio-input"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={charPalette}
                  onChange={(e) => setCharPalette(e.target.value)}
                  placeholder="Hex Palette (#10b981, #f59e0b, #0f172a)"
                  className="studio-input font-mono text-xs"
                />
                <button type="submit" disabled={creatingChar} className="studio-btn-primary w-full">
                  {creatingChar ? "Saving Character…" : "Save to Character Vault"}
                </button>
              </form>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Saved Characters ({characters.length})
                </h3>
                {characters.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{ch.name}</p>
                        <p className="text-xs text-teal-700">
                          {ch.role} · seed #{ch.seed}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCharacterId(ch.id);
                          setVoiceId(ch.voice_id);
                          setStyle(ch.style);
                          setVaultOpen(false);
                        }}
                        className="studio-btn-secondary px-2.5 py-1 text-xs"
                      >
                        Bind to Video
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-slate-700">{ch.visual_dna}</p>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      {ch.palette.map((hex, i) => (
                        <span
                          key={`${ch.id}-pal-${i}`}
                          className="inline-block h-4 w-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                      <span className="ml-2 text-[11px] text-slate-600">
                        {ch.style} · {ch.voice_id}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
