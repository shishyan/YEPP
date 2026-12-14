import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  History,
  Loader2,
  PieChart,
  Radar,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { api, downloadTextFile } from "../api";
import type { AuditVideoItem, DimensionScore, YppAuditReport } from "../types";
import { PageHeroCard } from "./PageHeroCard";
import { FlowSection, SectionNavFooter } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

type AuditSectionId = "scorecard" | "charts" | "breakdown";

interface YeppAuditorProps {
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

const PRESET_HANDLES = [
  "@guru-kula-desam",
  "@TamilDailyLife",
  "@karmicgenie",
  "@influenzian",
];

const RISKY_SAMPLE_CSV = `AI Wealth Secret #viral #fyp | 42 | 35
AI Wealth Secret #viral #fyp | 19 | 35
AI Wealth Secret #viral | 64 | 35
AI Wealth Secret Mindset | 85 | 35
Don't Forget to Subscribe & Like! | 310 | 42
Daily Habit Reset Part 1 க் | 55 | 35
Deep Compounding Blueprint (Long) | 4200 | 540`;

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}

function getScoreColor(score: number): string {
  if (score >= 75) return "#10b981";
  if (score >= 52) return "#d97706";
  return "#e11d48";
}

function getRiskStyle(riskTier: string, overallScore: number) {
  const tier = riskTier.toLowerCase();
  if (tier.includes("low") || overallScore >= 75) {
    return {
      badge: "border-emerald-300 bg-emerald-50/70 text-emerald-700",
      bar: "bg-emerald-500",
      icon: ShieldCheck,
    };
  }
  if (tier.includes("moderate") || overallScore >= 52) {
    return {
      badge: "border-amber-300 bg-amber-50/70 text-amber-700",
      bar: "bg-amber-500",
      icon: AlertTriangle,
    };
  }
  return {
    badge: "border-rose-300 bg-rose-50/70 text-rose-700",
    bar: "bg-rose-500",
    icon: ShieldAlert,
  };
}

function shortDimensionLabel(dim: DimensionScore): string {
  const map: Record<string, string> = {
    upload_velocity: "Velocity",
    template_diversity: "Swap Diversity",
    zero_duplicates: "Zero Duplicates",
    title_hygiene: "Title Hygiene",
    synthetic_disclosure: "AI & Promo",
    catalog_reach: "Catalog Reach",
    policy_zero_cta: "Zero-CTA Purity",
  };
  return map[dim.key] ?? dim.name.split(" ").slice(0, 2).join(" ");
}

function parseCustomAuditLines(raw: string): AuditVideoItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: AuditVideoItem[] = [];
  lines.forEach((line, idx) => {
    const lower = line.toLowerCase();
    if (
      idx === 0 &&
      lower.includes("title") &&
      (lower.includes("view") || lower.includes("duration"))
    ) {
      return;
    }

    let parts: string[] = [];
    if (line.includes("|")) {
      parts = line.split("|").map((p) => p.trim());
    } else if (line.includes("\t")) {
      parts = line.split("\t").map((p) => p.trim());
    } else {
      const commaParts = line.split(",").map((p) => p.trim());
      if (commaParts.length >= 3) {
        const maybeDur = Number(commaParts[commaParts.length - 1]);
        const maybeViews = Number(commaParts[commaParts.length - 2]);
        if (!Number.isNaN(maybeDur) && !Number.isNaN(maybeViews)) {
          parts = [
            commaParts.slice(0, -2).join(", "),
            commaParts[commaParts.length - 2],
            commaParts[commaParts.length - 1],
          ];
        }
      }
      if (parts.length === 0) {
        parts = [line];
      }
    }

    const title = parts[0]?.trim();
    if (!title) return;

    const parsedViews = Number((parts[1] ?? "0").replace(/[^0-9.-]/g, ""));
    const views = Number.isFinite(parsedViews) ? Math.max(0, Math.round(parsedViews)) : 0;

    const parsedDur = Number((parts[2] ?? "45").replace(/[^0-9.-]/g, ""));
    const duration_sec =
      Number.isFinite(parsedDur) && parsedDur > 0 ? Math.round(parsedDur) : 45;

    const dateStr = new Date(Date.now() - idx * 86_400_000)
      .toISOString()
      .slice(0, 10)
      .replace(/-/g, "");

    items.push({
      id: `custom_${idx + 1}`,
      title,
      views,
      duration_sec,
      published_at: dateStr,
      is_short: duration_sec <= 180,
      description: "",
      contains_synthetic_media: false,
    });
  });

  return items;
}

function buildMarkdownScorecard(report: YppAuditReport): string {
  const lines: string[] = [
    `# YEPP! TubeShield 2025–2027 Audit Scorecard — ${report.channel_handle}`,
    "",
    `- **Overall Score:** ${report.overall_score.toFixed(1)} / 100 (${Math.round(report.overall_score)}%)`,
    `- **Risk Tier:** ${report.risk_tier}`,
    `- **Source:** ${report.source.replace(/_/g, " ")}`,
    `- **Videos Analyzed:** ${report.total_videos_analyzed} (${report.long_form_count} Long-Form >180s, ${report.shorts_count} Shorts <=180s)`,
    `- **Median Views:** ${report.median_views.toLocaleString()}`,
    `- **Average Views:** ${report.avg_views.toLocaleString()}`,
    `- **Policy Framework:** July 2025 Inauthentic Content vs. Reused Content · Synthetic & Paid-Promotion Disclosure · 2027 8,000h / 20M Shorts Readiness`,
    `- **Generated:** ${report.created_at}`,
    "",
    "## 7-Dimension TubeShield Scorecard",
    "",
    "| Dimension | Score | Status | Finding | Recommendation |",
    "| :--- | :---: | :---: | :--- | :--- |",
  ];

  for (const d of report.dimensions) {
    lines.push(
      `| ${d.name} | ${d.score.toFixed(1)} / ${d.max_score.toFixed(0)} | ${d.status.toUpperCase()} | ${d.finding.replace(/\|/g, "\\|")} | ${d.recommendation.replace(/\|/g, "\\|")} |`
    );
  }

  lines.push("", "## The Good — What's Working", "");
  if (report.whats_working.length === 0) {
    lines.push("- None flagged.");
  } else {
    for (const item of report.whats_working) lines.push(`- ${item}`);
  }

  lines.push("", "## The Bad — Needs Attention", "");
  if (report.needs_attention.length === 0) {
    lines.push("- No critical issues detected.");
  } else {
    for (const item of report.needs_attention) lines.push(`- ${item}`);
  }

  lines.push("", "## Top Winners", "");
  for (const w of report.top_winners.slice(0, 5)) {
    lines.push(
      `- **${w.title}** — ${w.views.toLocaleString()} views (${w.is_short ? "Short <=180s" : "Long-Form"}, ${formatDuration(w.duration_sec)})`
    );
  }

  lines.push("", "## Remediation Checklist", "");
  for (const task of report.remediation_checklist) {
    lines.push(`- [ ] ${task}`);
  }

  return lines.join("\n");
}

export const YeppAuditor: React.FC<YeppAuditorProps> = ({
  activeSection: extSection,
  onSectionChange,
}) => {
  const [localSection, setLocalSection] = useState<AuditSectionId>("scorecard");
  const activeSection = (extSection as AuditSectionId | undefined) ?? localSection;
  const setActiveSection = (next: AuditSectionId) => {
    setLocalSection(next);
    onSectionChange?.(next);
  };
  const [handleOrUrl, setHandleOrUrl] = useState("@influenzian");
  const [useLiveYtdlp, setUseLiveYtdlp] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<YppAuditReport | null>(null);
  const [history, setHistory] = useState<YppAuditReport[]>([]);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [openDrillPanel, setOpenDrillPanel] = useState<"policy" | "radar" | null>(null);

  // Interactive Chart Hover States
  const [hoveredDimIdx, setHoveredDimIdx] = useState<number | null>(null);
  const [hoveredUploadIdx, setHoveredUploadIdx] = useState<number | null>(null);

  // Custom CSV / Title List Audit Drawer (inside Section 3)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customHandle, setCustomHandle] = useState("@CustomChannel");
  const [customCsvText, setCustomCsvText] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    let pending: string | null = null;
    try {
      pending = localStorage.getItem("yepp_pending_audit_handle");
      if (pending) localStorage.removeItem("yepp_pending_audit_handle");
    } catch {
      // ignore storage errors
    }

    api
      .listAudits()
      .then((list) => {
        setHistory(list);
        if (pending) {
          void runAudit(pending);
        } else if (list.length > 0) {
          setReport(list[0]);
        }
      })
      .catch(() => {
        if (pending) void runAudit(pending);
      });
  }, []);

  const runAudit = async (target?: string) => {
    const query = (target ?? handleOrUrl).trim();
    if (!query) return;
    setHandleOrUrl(query);
    setRunning(true);
    setError(null);
    try {
      const res = await api.runAudit({
        handle_or_url: query,
        use_live_ytdlp: useLiveYtdlp,
      });
      setReport(res);
      setHistory((prev) => [res, ...prev.filter((r) => r.id !== res.id)]);
      setCheckedItems({});
      setHoveredDimIdx(null);
      setHoveredUploadIdx(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit failed.");
    } finally {
      setRunning(false);
    }
  };

  const parsedCustomVideos = useMemo(
    () => parseCustomAuditLines(customCsvText),
    [customCsvText]
  );

  const runCustomAudit = async () => {
    setCustomError(null);
    if (parsedCustomVideos.length === 0) {
      setCustomError(
        "Paste at least one line in `Title | Views | DurationSec` format (or click Load Risky Sample)."
      );
      return;
    }
    const targetHandle = (customHandle.trim() || handleOrUrl.trim() || "@CustomChannel").trim();
    setRunning(true);
    setError(null);
    try {
      const res = await api.runAudit({
        handle_or_url: targetHandle,
        videos: parsedCustomVideos,
        use_live_ytdlp: false,
      });
      setReport(res);
      setHistory((prev) => [res, ...prev.filter((r) => r.id !== res.id)]);
      setCheckedItems({});
      setHoveredDimIdx(null);
      setHoveredUploadIdx(null);
      setActiveSection("scorecard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Custom audit failed.");
    } finally {
      setRunning(false);
    }
  };

  const handleExportMarkdown = () => {
    if (!report) return;
    const slug = report.channel_handle.replace(/[^a-zA-Z0-9_-]/g, "") || "channel";
    downloadTextFile(
      `yepp_audit_${slug}.md`,
      buildMarkdownScorecard(report),
      "text/markdown;charset=utf-8"
    );
  };

  const handleExportJson = () => {
    if (!report) return;
    const slug = report.channel_handle.replace(/[^a-zA-Z0-9_-]/g, "") || "channel";
    downloadTextFile(
      `yepp_audit_${slug}.json`,
      JSON.stringify(report, null, 2),
      "application/json;charset=utf-8"
    );
  };

  const risk = report ? getRiskStyle(report.risk_tier, report.overall_score) : null;
  const RiskIcon = risk?.icon ?? ShieldCheck;
  const clampedScore = report ? Math.min(100, Math.max(0, report.overall_score)) : 0;

  const auditSections: FlowSection[] = useMemo(
    () => [
      {
        id: "scorecard",
        label: "Scorecard & Reviewer Lens",
        badge: report ? `${Math.round(report.overall_score)}/100` : undefined,
      },
      {
        id: "charts",
        label: "Upload & Reach Charts",
        badge: report ? `${report.total_videos_analyzed}` : undefined,
      },
      {
        id: "breakdown",
        label: "7-Dim Breakdown & Custom CSV",
        badge: report
          ? `${report.dimensions.filter((d) => d.status === "pass").length}/${report.dimensions.length}`
          : undefined,
      },
    ],
    [report]
  );

  const reviewerLens = useMemo(() => {
    if (!report) return null;
    const topWinner = report.top_winners[0];
    const totalSampleViews = Math.max(
      topWinner?.views ?? 0,
      Math.round(report.avg_views * Math.max(1, report.total_videos_analyzed))
    );
    const topWinnerSharePct =
      topWinner && totalSampleViews > 0
        ? Math.min(100, Math.round((topWinner.views / totalSampleViews) * 100))
        : 0;
    const concentrationStatus: "pass" | "warn" =
      topWinnerSharePct >= 60 ? "warn" : "pass";

    const dim2 =
      report.dimensions.find((d) => d.key === "template_diversity") ??
      report.dimensions[1];
    const dim4 =
      report.dimensions.find((d) => d.key === "title_hygiene") ??
      report.dimensions[3];
    const dim5 =
      report.dimensions.find((d) => d.key === "synthetic_disclosure") ??
      report.dimensions[4];
    const dim7 =
      report.dimensions.find((d) => d.key === "policy_zero_cta") ??
      report.dimensions[6];

    const metaDims = [dim4, dim5, dim7].filter(
      (d): d is DimensionScore => Boolean(d)
    );
    const metaStatus: "pass" | "warn" | "fail" = metaDims.some(
      (d) => d.status === "fail"
    )
      ? "fail"
      : metaDims.some((d) => d.status === "warn")
      ? "warn"
      : "pass";

    return {
      topWinner,
      topWinnerSharePct,
      concentrationStatus,
      dim2,
      metaDims,
      metaStatus,
    };
  }, [report]);

  // Chart 1: 7-Axis Radar Geometry
  const radarGeometry = useMemo(() => {
    if (!report || report.dimensions.length === 0) return null;
    const dims = report.dimensions;
    const count = dims.length;
    const width = 440;
    const height = 340;
    const cx = width / 2;
    const cy = height / 2 + 4;
    const radius = 104;
    const rings = [2.5, 5.0, 7.5, 10.0];

    const pointAt = (idx: number, valueRatio: number, rOffset = 0) => {
      const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
      const r = radius * valueRatio + rOffset;
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        angle,
      };
    };

    const ringPolygons = rings.map((ringVal) => {
      const ratio = ringVal / 10;
      const pts = dims.map((_, i) => pointAt(i, ratio));
      return {
        value: ringVal,
        pointsAttr: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
        labelPos: pointAt(0, ratio),
      };
    });

    const benchmarkPts = dims.map((_, i) => pointAt(i, 7.5 / 10));
    const benchmarkAttr = benchmarkPts
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");

    const elitePts = dims.map((_, i) => pointAt(i, 9.0 / 10));
    const eliteAttr = elitePts
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");

    const axes = dims.map((dim, i) => {
      const outer = pointAt(i, 1);
      const labelPt = pointAt(i, 1, 24);
      const norm = dim.max_score > 0 ? Math.min(1, Math.max(0, dim.score / dim.max_score)) : 0;
      const valuePt = pointAt(i, norm);
      const cos = Math.cos(outer.angle);
      const textAnchor: "start" | "middle" | "end" =
        cos > 0.22 ? "start" : cos < -0.22 ? "end" : "middle";

      return {
        dim,
        shortLabel: shortDimensionLabel(dim),
        outer,
        labelPt,
        valuePt,
        textAnchor,
      };
    });

    const dataPolygonAttr = axes
      .map((a) => `${a.valuePt.x.toFixed(1)},${a.valuePt.y.toFixed(1)}`)
      .join(" ");

    return {
      width,
      height,
      cx,
      cy,
      ringPolygons,
      benchmarkAttr,
      eliteAttr,
      axes,
      dataPolygonAttr,
    };
  }, [report]);

  // Chart 2: Recent Uploads vs Median Baseline Bar Chart Geometry
  const uploadsBarGeometry = useMemo(() => {
    if (!report) return null;
    const items = (
      report.recent_uploads && report.recent_uploads.length > 0
        ? report.recent_uploads
        : report.top_winners
    ).slice(0, 16);

    if (items.length === 0) return null;

    const width = 760;
    const height = 250;
    const padLeft = 52;
    const padRight = 20;
    const padTop = 24;
    const padBottom = 38;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const median = Math.max(0, report.median_views);
    const maxViews = Math.max(
      100,
      median * 1.25,
      ...items.map((v) => v.views)
    );

    const step = innerW / items.length;
    const barW = Math.min(34, Math.max(12, step * 0.62));

    const bars = items.map((item, idx) => {
      const x = padLeft + idx * step + (step - barW) / 2;
      const ratio = Math.min(1, Math.max(0, item.views / maxViews));
      const barH = Math.max(4, ratio * innerH);
      const y = padTop + innerH - barH;
      const mult = median > 0 ? item.views / median : 0;

      let category: "dead" | "outlier" | "normal" = "normal";
      let fill = "#4f46e5";
      let label = "Normal";

      if (item.views < 100) {
        category = "dead";
        fill = "#d97706";
        label = item.is_short ? "Dead-Short Drag (<100)" : "Low Reach (<100)";
      } else if (median > 0 && item.views >= median * 2) {
        category = "outlier";
        fill = "#0d9488";
        label = "Breakout Outlier (>=2x)";
      }

      return {
        item,
        idx,
        x,
        y,
        barW,
        barH,
        fill,
        category,
        label,
        mult,
      };
    });

    const medianY =
      padTop + innerH - Math.min(1, Math.max(0, median / maxViews)) * innerH;

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      val: Math.round(maxViews * t),
      y: padTop + innerH - t * innerH,
    }));

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      innerW,
      innerH,
      median,
      medianY,
      yTicks,
      bars,
    };
  }, [report]);

  // Chart 3: Long-Form vs Shorts (<=180s) Donut Geometry
  const splitDonut = useMemo(() => {
    if (!report) return null;
    const longCount = Math.max(0, report.long_form_count);
    const shortCount = Math.max(0, report.shorts_count);
    const total = Math.max(0, longCount + shortCount);
    const circumference = 2 * Math.PI * 38;
    const longRatio = total > 0 ? longCount / total : 0;
    const shortRatio = total > 0 ? shortCount / total : 0;
    const longLen = longRatio * circumference;
    const shortLen = shortRatio * circumference;

    return {
      longCount,
      shortCount,
      total,
      longPct: total > 0 ? Math.round(longRatio * 100) : 0,
      shortPct: total > 0 ? Math.round(shortRatio * 100) : 0,
      circumference,
      longLen,
      shortLen,
    };
  }, [report]);

  const emptyStateCard = (
    <div className="studio-card p-10 text-center">
      <p className="text-sm font-medium text-slate-700">
        Enter any YouTube @handle above and run your 7-dimension TubeShield YPP audit.
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Supports On-Camera Educators, Video Podcasts, Gaming/Live, Tech &amp; Shopping Affiliates, Music, Kids, and Faceless studios.
      </p>
      <button
        type="button"
        onClick={() => {
          setDrawerOpen(true);
          setActiveSection("breakdown");
        }}
        className="studio-btn-secondary mt-4 px-3.5 py-1.5 text-xs"
      >
        <FileSpreadsheet className="h-3.5 w-3.5 text-amber-600" />
        Or Run Offline Custom CSV Audit
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeroCard
        accent="emerald_amber"
        title="Channel YPP Risk Audit"
        subtitle="Enter a YouTube @handle or test a custom CSV title list against Inauthentic and Reused Content rules."
        icon={ShieldCheck}
        metrics={[
          { label: "Active Audit", value: report ? `${report.overall_score.toFixed(0)}/100` : "Ready" },
          { label: "Dimensions", value: "7 Axes" },
        ]}
      />

      {/* Persistent Search / Preset Input Bar */}
      <div className="studio-card p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAudit();
          }}
          className="flex flex-col gap-3 md:flex-row md:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={handleOrUrl}
              onChange={(e) => setHandleOrUrl(e.target.value)}
              placeholder="Enter @handle or https://youtube.com/@channel"
              className="studio-input pl-9"
              required
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300/75 bg-white/[0.16] px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={useLiveYtdlp}
              onChange={(e) => setUseLiveYtdlp(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            Live yt-dlp scan
          </label>

          <button type="submit" disabled={running} className="studio-btn-primary shrink-0">
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auditing Channel…
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Run 7-Dim Audit
              </>
            )}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500">Quick Presets:</span>
            {PRESET_HANDLES.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => void runAudit(h)}
                className="rounded-md border border-slate-300/70 bg-white/[0.14] px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-600/55 hover:bg-teal-500/[0.08] hover:text-teal-800"
              >
                {h}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(true);
                setActiveSection("breakdown");
              }}
              className="studio-btn-dashed ml-1 px-2.5 py-1 text-xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-slate-600" />
              Custom CSV Audit
            </button>
          </div>

          {history.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <History className="h-3.5 w-3.5 text-slate-500" />
              <select
                value={report?.id ?? ""}
                onChange={(e) => {
                  const found = history.find((item) => item.id === e.target.value);
                  if (found) {
                    setReport(found);
                    setHoveredDimIdx(null);
                    setHoveredUploadIdx(null);
                  }
                }}
                className="rounded-md border border-slate-300/75 bg-white/[0.24] px-2 py-1 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                {history.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.channel_handle} ({item.overall_score.toFixed(1)}/100)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50/70 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* SECTION 1: SCORECARD & DRILL-DOWN CHOICES */}
      {activeSection === "scorecard" && (
        <div className="space-y-5">
          {report ? (
            <>
              {/* Summary KPI Row + Score Donut (0-100) */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="studio-card flex items-center justify-between gap-4 p-5 lg:col-span-5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium uppercase tracking-wider text-slate-500">
                      {report.channel_handle} · {report.source.replace(/_/g, " ")}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-slate-900">
                        {report.overall_score.toFixed(1)}
                      </span>
                      <span className="text-sm font-semibold text-slate-500">/ 100</span>
                    </div>
                    {risk && (
                      <span
                        className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${risk.badge}`}
                      >
                        <RiskIcon className="h-3.5 w-3.5" />
                        {report.risk_tier}
                      </span>
                    )}
                  </div>

                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="10"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke={getScoreColor(report.overall_score)}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${(clampedScore / 100) * 263.89} 263.89`}
                      />
                    </svg>
                    <span className="absolute text-sm font-bold text-slate-900">
                      {Math.round(report.overall_score)}%
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <TriColorKpiStrip
                    items={[
                      {
                        label: "Videos Analyzed",
                        value: String(report.total_videos_analyzed),
                        sub: `${report.long_form_count} Long · ${report.shorts_count} Shorts (≤180s)`,
                        color: "indigo",
                        pct: Math.min(100, report.total_videos_analyzed * 2),
                      },
                      {
                        label: "Median Views",
                        value: formatNumber(report.median_views),
                        sub: "Baseline per upload",
                        color: "teal",
                        pct: 84,
                      },
                      {
                        label: "Average Views",
                        value: formatNumber(report.avg_views),
                        sub: "Mean across sample",
                        color: "amber",
                        pct: 78,
                      },
                      {
                        label: "Pass Dimensions",
                        value: `${report.dimensions.filter((d) => d.status === "pass").length}/${report.dimensions.length}`,
                        sub: "TubeShield 7-pt check",
                        color: "sky",
                        pct: Math.round(
                          (report.dimensions.filter((d) => d.status === "pass").length /
                            Math.max(1, report.dimensions.length)) *
                            100
                        ),
                      },
                    ]}
                  />
                </div>
              </div>

              {/* 3 Clean Drill-Down Choices (Expand Details on Demand Instead of Dumping Everything) */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                <button
                  type="button"
                  data-testid="auditor-drill-policy"
                  onClick={() =>
                    setOpenDrillPanel((prev) => (prev === "policy" ? null : "policy"))
                  }
                  className={`studio-card flex flex-col justify-between p-4 text-left ${
                    openDrillPanel === "policy" ? "ring-2 ring-teal-600/45" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                        <Eye className="h-4 w-4 text-teal-700" />
                        Policy Reviewer Checks
                      </span>
                      {openDrillPanel === "policy" ? (
                        <ChevronUp className="h-4 w-4 text-teal-700" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Main theme share, Inauthentic vs. Reused Content, and AI disclosures.
                    </p>
                  </div>
                  <span className="mt-3 text-xs font-bold text-teal-700">
                    {openDrillPanel === "policy" ? "Hide checks" : "Inspect 3 checks"}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="auditor-drill-radar"
                  onClick={() =>
                    setOpenDrillPanel((prev) => (prev === "radar" ? null : "radar"))
                  }
                  className={`studio-card flex flex-col justify-between p-4 text-left ${
                    openDrillPanel === "radar" ? "ring-2 ring-teal-600/45" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                        <Radar className="h-4 w-4 text-indigo-700" />
                        7-Axis Score Radar
                      </span>
                      {openDrillPanel === "radar" ? (
                        <ChevronUp className="h-4 w-4 text-teal-700" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Visual polygon comparing your channel against the 7.5 YPP safe line.
                    </p>
                  </div>
                  <span className="mt-3 text-xs font-bold text-teal-700">
                    {openDrillPanel === "radar" ? "Hide radar chart" : "Show radar chart"}
                  </span>
                </button>

                <div className="studio-card flex flex-col justify-between p-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <BarChart3 className="h-4 w-4 text-amber-600" />
                      Upload Charts &amp; 7-Dim List
                    </span>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Recent 16 uploads vs. median views, format split, and CSV tester.
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection("charts")}
                      className="studio-btn-secondary px-2.5 py-1 text-xs"
                    >
                      Upload Charts
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection("breakdown")}
                      className="studio-btn-secondary px-2.5 py-1 text-xs"
                    >
                      7-Dim Details
                    </button>
                  </div>
                </div>
              </div>

              {/* YouTube Manual Reviewer's Lens (Expanded on Choice) */}
              {openDrillPanel === "policy" && reviewerLens && (
                <div className="studio-card border-teal-600/35 bg-teal-500/[0.06] p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-600/40 bg-teal-500/[0.12] text-teal-800">
                        <Eye className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          YouTube Manual Reviewer&apos;s Lens (2025&ndash;2027 YPP Rules)
                        </h2>
                        <p className="text-xs text-slate-600">
                          Human Trust &amp; Safety signals across On-Camera, Podcasts, Gaming, Shopping, Music &amp; Faceless channels for {report.channel_handle}.
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-dashed border-teal-600/50 bg-white/[0.18] px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                      Human YPP Pre-Check
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                    {/* 1. Main Theme & Watch-Hour Concentration */}
                    <div className="studio-subcard p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          1. Main Theme &amp; Watch-Hour Share
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            reviewerLens.concentrationStatus === "pass"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {reviewerLens.concentrationStatus === "pass" ? "Pass" : "Warn"}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        Top winner accounts for{" "}
                        <span className="font-mono font-bold text-slate-900">
                          {reviewerLens.topWinnerSharePct}%
                        </span>{" "}
                        of sample views &mdash; reviewers verify one viral outlier or third-party clip isn&apos;t carrying total watch hours.
                      </p>
                    </div>

                    {/* 2. July 2025 Inauthentic Content vs Reused Content */}
                    <div className="studio-subcard p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <Scale className="h-3.5 w-3.5 text-teal-600" />
                          2. Inauthentic vs. Reused Content
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            reviewerLens.dim2?.status === "pass"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : reviewerLens.dim2?.status === "fail"
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {reviewerLens.dim2?.status === "pass"
                            ? "Pass"
                            : reviewerLens.dim2?.status === "fail"
                            ? "Fail"
                            : "Warn"}
                        </span>
                      </div>
                      <div className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-700">
                        <p>
                          <span className="font-semibold text-slate-900">
                            July 2025 &ldquo;Inauthentic Content&rdquo;
                          </span>{" "}
                          <span className="text-slate-500">(renamed from Repetitious Content):</span>{" "}
                          {reviewerLens.dim2 ? (
                            <>
                              <span className="font-mono font-semibold text-teal-700">
                                Dim 2 ({reviewerLens.dim2.score.toFixed(1)}/
                                {reviewerLens.dim2.max_score.toFixed(0)}):
                              </span>{" "}
                              {reviewerLens.dim2.finding}
                            </>
                          ) : (
                            "Mass-produced templates, swap-test duplicates & static loops fail review."
                          )}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          <span className="font-semibold text-slate-800">vs. &ldquo;Reused Content&rdquo;:</span>{" "}
                          Third-party clips, raw silent gameplay, or unedited podcast/stream re-clips must add original commentary, critique, or transformative visual narrative.
                        </p>
                        <p className="text-[11px] font-medium text-teal-800">
                          <span className="font-semibold">Original POV Shield:</span> Copycatting another creator&apos;s exact hooks or structure wastes irreplaceable time and fails human originality checks.
                        </p>
                      </div>
                    </div>

                    {/* 3. Synthetic Media & Paid-Promotion Disclosure */}
                    <div className="studio-subcard p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <Tag className="h-3.5 w-3.5 text-amber-600" />
                          3. Synthetic &amp; Paid-Promo Disclosure
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            reviewerLens.metaStatus === "pass"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : reviewerLens.metaStatus === "fail"
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {reviewerLens.metaStatus === "pass"
                            ? "Pass"
                            : reviewerLens.metaStatus === "fail"
                            ? "Fail"
                            : "Warn"}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                        Check Studio&apos;s <span className="font-semibold text-slate-800">Altered / Synthetic Media</span> flag on realistic AI visuals/voices,{" "}
                        <span className="font-semibold text-slate-800">Paid Promotion</span> for sponsorships &amp; Shopping affiliates, and COPPA audience flags.
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {reviewerLens.metaDims.map((d) => (
                          <span
                            key={d.key}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                              d.status === "pass"
                                ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                                : d.status === "fail"
                                ? "border-rose-200 bg-rose-50/70 text-rose-700"
                                : "border-amber-200 bg-amber-50/70 text-amber-700"
                            }`}
                          >
                            {shortDimensionLabel(d)}: {d.score.toFixed(1)}/{d.max_score.toFixed(0)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 2027 8,000h / 20M Shorts Readiness Note */}
                  <div className="mt-3 flex flex-wrap items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950">
                    <div className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <p>
                        <span className="font-bold text-amber-900">
                          2027 Readiness Note (8,000h Watch Hours / 20M Shorts Views):
                        </span>{" "}
                        Prepare channel catalog depth well beyond the legacy 4,000h / 10M Shorts bar. Pair high-retention long-form anchors (&gt;180s) with transformative &le;180s Shorts funnels and diversify into YouTube Shopping Affiliates, Memberships, Live Jewels, or Digital Products.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 7-Axis Compliance Radar SVG Chart (Expanded on Choice) */}
              {openDrillPanel === "radar" && (
                <div className="studio-card p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Radar className="h-4 w-4 text-teal-600" />
                        7-Axis Compliance Radar
                      </h2>
                      <p className="text-xs text-slate-600">
                        Channel score vs. dashed 7.5 Safe Line and 9.0 Top-Creator target polygon.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                        Channel Score
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block w-4 border-t-2 border-dotted border-indigo-600" />
                        9.0 Top-Creator
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block w-4 border-t-2 border-dashed border-amber-600" />
                        7.5 Safe Line
                      </span>
                    </div>
                  </div>

                {radarGeometry && (
                  <div className="relative">
                    <svg
                      viewBox={`0 0 ${radarGeometry.width} ${radarGeometry.height}`}
                      className="mx-auto h-72 w-full max-w-[500px]"
                    >
                      {radarGeometry.ringPolygons.map((ring) => (
                        <g key={ring.value}>
                          <polygon
                            points={ring.pointsAttr}
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="1"
                          />
                          <text
                            x={ring.labelPos.x + 4}
                            y={ring.labelPos.y - 3}
                            fill="#475569"
                            fontSize="9"
                          >
                            {ring.value}
                          </text>
                        </g>
                      ))}

                      {radarGeometry.axes.map((ax) => (
                        <line
                          key={ax.dim.key}
                          x1={radarGeometry.cx}
                          y1={radarGeometry.cy}
                          x2={ax.outer.x}
                          y2={ax.outer.y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                        />
                      ))}

                      <polygon
                        points={radarGeometry.eliteAttr}
                        fill="rgba(79, 70, 229, 0.05)"
                        stroke="#4f46e5"
                        strokeWidth="1.5"
                        strokeDasharray="2 3"
                      />

                      <polygon
                        points={radarGeometry.benchmarkAttr}
                        fill="rgba(217, 119, 6, 0.08)"
                        stroke="#d97706"
                        strokeWidth="1.5"
                        strokeDasharray="5 4"
                      />

                      <polygon
                        points={radarGeometry.dataPolygonAttr}
                        fill="rgba(13, 148, 136, 0.18)"
                        stroke="#0d9488"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />

                      {radarGeometry.axes.map((ax, idx) => {
                        const dotColor =
                          ax.dim.status === "pass"
                            ? "#10b981"
                            : ax.dim.status === "warn"
                            ? "#d97706"
                            : "#e11d48";
                        const isHovered = hoveredDimIdx === idx;
                        return (
                          <g
                            key={ax.dim.key}
                            onMouseEnter={() => setHoveredDimIdx(idx)}
                            onMouseLeave={() => setHoveredDimIdx(null)}
                            className="cursor-pointer"
                          >
                            <circle
                              cx={ax.valuePt.x}
                              cy={ax.valuePt.y}
                              r={isHovered ? 7 : 4.5}
                              fill={dotColor}
                              stroke="#ffffff"
                              strokeWidth="2"
                            />
                            <circle
                              cx={ax.labelPt.x}
                              cy={ax.labelPt.y}
                              r={18}
                              fill="transparent"
                            />
                            <text
                              x={ax.labelPt.x}
                              y={ax.labelPt.y}
                              textAnchor={ax.textAnchor}
                              dominantBaseline="middle"
                              fill={isHovered ? "#0f172a" : "#475569"}
                              fontSize="10.5"
                              fontWeight={isHovered ? "700" : "500"}
                            >
                              {ax.shortLabel}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    <div className="mt-2 min-h-[44px] studio-subcard px-3 py-2 text-xs">
                      {hoveredDimIdx !== null && radarGeometry.axes[hoveredDimIdx] ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-slate-900">
                              {radarGeometry.axes[hoveredDimIdx].dim.name}
                            </span>
                            <span className="ml-2 text-slate-600">
                              — {radarGeometry.axes[hoveredDimIdx].dim.finding}
                            </span>
                          </div>
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                              radarGeometry.axes[hoveredDimIdx].dim.status === "pass"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : radarGeometry.axes[hoveredDimIdx].dim.status === "warn"
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-rose-200 bg-rose-50 text-rose-700"
                            }`}
                          >
                            {radarGeometry.axes[hoveredDimIdx].dim.score.toFixed(1)}/
                            {radarGeometry.axes[hoveredDimIdx].dim.max_score.toFixed(0)} ·{" "}
                            {radarGeometry.axes[hoveredDimIdx].dim.status}
                          </span>
                        </div>
                      ) : (
                        <p className="text-slate-500">
                          Hover any radar vertex or axis label to inspect exact dimension score &amp; status.
                        </p>
                      )}
                    </div>
                  </div>
                )}
                </div>
              )}
            </>
          ) : (
            emptyStateCard
          )}
        </div>
      )}

      {/* SECTION 2: UPLOAD & REACH CHARTS */}
      {activeSection === "charts" && (
        <div className="space-y-5">
          {report ? (
            <>
              {/* Recent Uploads vs. Median Bar Chart (SVG) */}
              <div className="studio-card p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <BarChart3 className="h-4 w-4 text-teal-600" />
                      Recent Uploads Performance vs. Median Baseline
                    </h2>
                    <p className="text-xs text-slate-600">
                      Up to 16 recent uploads benchmarked against channel median ({formatNumber(report.median_views)} views).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#0d9488]" />
                      &ge; 2x Median Breakout
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#4f46e5]" />
                      Normal
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#d97706]" />
                      &lt;100 Low-Reach Drag
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block w-4 border-t-2 border-dashed border-slate-500" />
                      Median Baseline
                    </span>
                  </div>
                </div>

                {uploadsBarGeometry ? (
                  <div>
                    <div className="overflow-x-auto">
                      <svg
                        viewBox={`0 0 ${uploadsBarGeometry.width} ${uploadsBarGeometry.height}`}
                        className="h-60 w-full min-w-[540px]"
                      >
                        {uploadsBarGeometry.yTicks.map((tk) => (
                          <g key={tk.val + "-" + tk.y}>
                            <line
                              x1={uploadsBarGeometry.padLeft}
                              y1={tk.y}
                              x2={uploadsBarGeometry.width - uploadsBarGeometry.padRight}
                              y2={tk.y}
                              stroke="#e2e8f0"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={uploadsBarGeometry.padLeft - 8}
                              y={tk.y + 3}
                              textAnchor="end"
                              fill="#475569"
                              fontSize="10"
                            >
                              {formatNumber(tk.val)}
                            </text>
                          </g>
                        ))}

                        {uploadsBarGeometry.bars.map((bar) => {
                          const isHovered = hoveredUploadIdx === bar.idx;
                          return (
                            <g
                              key={bar.item.id + "-" + bar.idx}
                              onMouseEnter={() => setHoveredUploadIdx(bar.idx)}
                              onMouseLeave={() => setHoveredUploadIdx(null)}
                              className="cursor-pointer"
                            >
                              <rect
                                x={bar.x - 4}
                                y={uploadsBarGeometry.padTop}
                                width={bar.barW + 8}
                                height={uploadsBarGeometry.innerH}
                                fill={isHovered ? "rgba(13, 148, 136, 0.08)" : "transparent"}
                                rx="4"
                              />
                              <rect
                                x={bar.x}
                                y={bar.y}
                                width={bar.barW}
                                height={bar.barH}
                                fill={bar.fill}
                                fillOpacity={isHovered ? 1 : 0.88}
                                stroke={isHovered ? "#0f172a" : "none"}
                                strokeWidth={isHovered ? 1.5 : 0}
                                rx="4"
                              />
                              <text
                                x={bar.x + bar.barW / 2}
                                y={uploadsBarGeometry.height - 14}
                                textAnchor="middle"
                                fill={isHovered ? "#0f172a" : "#475569"}
                                fontWeight={isHovered ? "700" : "500"}
                                fontSize="9.5"
                              >
                                #{bar.idx + 1}
                              </text>
                            </g>
                          );
                        })}

                        <line
                          x1={uploadsBarGeometry.padLeft}
                          y1={uploadsBarGeometry.medianY}
                          x2={uploadsBarGeometry.width - uploadsBarGeometry.padRight}
                          y2={uploadsBarGeometry.medianY}
                          stroke="#d97706"
                          strokeWidth="1.75"
                          strokeDasharray="6 4"
                        />
                        <rect
                          x={uploadsBarGeometry.width - uploadsBarGeometry.padRight - 108}
                          y={Math.max(4, uploadsBarGeometry.medianY - 18)}
                          width="104"
                          height="16"
                          rx="4"
                          fill="rgba(255,255,255,0.68)"
                          stroke="#d97706"
                          strokeOpacity="0.7"
                        />
                        <text
                          x={uploadsBarGeometry.width - uploadsBarGeometry.padRight - 56}
                          y={Math.max(15, uploadsBarGeometry.medianY - 7)}
                          textAnchor="middle"
                          fill="#b45309"
                          fontSize="9.5"
                          fontWeight="600"
                        >
                          Median: {formatNumber(uploadsBarGeometry.median)}
                        </text>
                      </svg>
                    </div>

                    <div className="mt-2 min-h-[44px] studio-subcard px-3 py-2 text-xs">
                      {hoveredUploadIdx !== null && uploadsBarGeometry.bars[hoveredUploadIdx] ? (
                        (() => {
                          const b = uploadsBarGeometry.bars[hoveredUploadIdx];
                          return (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <span className="font-semibold text-slate-900">
                                  #{b.idx + 1} {b.item.title}
                                </span>
                                <span className="ml-2 text-slate-600">
                                  ({b.item.is_short ? "Short <=180s" : "Long-Form"} ·{" "}
                                  {formatDuration(b.item.duration_sec)})
                                </span>
                              </div>
                              <div className="flex items-center gap-3 font-mono text-xs">
                                <span className="font-bold text-slate-900">
                                  {b.item.views.toLocaleString()} views
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                                    b.category === "outlier"
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : b.category === "dead"
                                      ? "border-rose-200 bg-rose-50 text-rose-700"
                                      : "border-sky-200 bg-sky-50 text-sky-700"
                                  }`}
                                >
                                  {uploadsBarGeometry.median > 0
                                    ? `${b.mult.toFixed(2)}x median`
                                    : "—"}{" "}
                                  · {b.label}
                                </span>
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <p className="text-slate-500">
                          Hover any upload bar to inspect title, duration, view count, and median multiplier.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="studio-subcard p-6 text-center text-xs text-slate-500">
                    No upload items available in this audit report.
                  </div>
                )}
              </div>

              {/* Long-Form vs. Shorts (<=180s) Split Donut + Top 3 Winners */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="studio-card flex flex-col justify-between p-5 lg:col-span-6">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <PieChart className="h-4 w-4 text-sky-600" />
                      Long-Form vs. Shorts (&le;180s) Split
                    </h2>
                    <p className="text-xs text-slate-600">
                      Catalog balance between long-form anchors (&gt;180s) and vertical/square Shorts (&le;180s).
                    </p>
                  </div>

                  {splitDonut && (
                    <div className="my-4 flex flex-col items-center gap-5 sm:flex-row sm:justify-around">
                      <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
                        <svg className="h-44 w-44 -rotate-90" viewBox="0 0 100 100">
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="12"
                          />
                          {splitDonut.total > 0 && (
                            <>
                              <circle
                                cx="50"
                                cy="50"
                                r="38"
                                fill="none"
                                stroke="#0284c7"
                                strokeWidth="12"
                                strokeDasharray={`${splitDonut.longLen} ${splitDonut.circumference}`}
                                strokeDashoffset={0}
                              />
                              <circle
                                cx="50"
                                cy="50"
                                r="38"
                                fill="none"
                                stroke="#d97706"
                                strokeWidth="12"
                                strokeDasharray={`${splitDonut.shortLen} ${splitDonut.circumference}`}
                                strokeDashoffset={-splitDonut.longLen}
                              />
                            </>
                          )}
                        </svg>
                        <div className="absolute text-center">
                          <p className="text-2xl font-extrabold text-slate-900">
                            {splitDonut.total}
                          </p>
                          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                            Uploads
                          </p>
                        </div>
                      </div>

                      <div className="w-full max-w-[210px] space-y-3">
                        <div className="studio-subcard p-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 font-medium text-slate-800">
                              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                              Long-Form
                            </span>
                            <span className="font-mono font-bold text-indigo-700">
                              {splitDonut.longPct}%
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600">
                            {splitDonut.longCount} video{splitDonut.longCount === 1 ? "" : "s"} (&gt;180s)
                          </p>
                        </div>

                        <div className="studio-subcard p-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 font-medium text-slate-800">
                              <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                              Shorts (&le;180s)
                            </span>
                            <span className="font-mono font-bold text-amber-700">
                              {splitDonut.shortPct}%
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600">
                            {splitDonut.shortCount} short{splitDonut.shortCount === 1 ? "" : "s"} (&le;180s)
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="studio-subcard px-3 py-2 text-[11px] text-slate-600">
                    Healthy 2025&ndash;2027 channels pair long-form watch-hour anchors with transformative &le;180s Shorts discovery clips.
                  </div>
                </div>

                {/* Top 3 Winners */}
                <div className="studio-card p-5 lg:col-span-6">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Award className="h-4 w-4 text-amber-600" />
                    Top 3 Winners
                  </h3>
                  <div className="space-y-2.5">
                    {report.top_winners.slice(0, 3).map((w, i) => (
                      <div
                        key={w.id}
                        className="studio-subcard flex items-start justify-between gap-3 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-800">
                              #{i + 1}
                            </span>
                            <p className="truncate text-xs font-semibold text-slate-900">{w.title}</p>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600">
                            {w.is_short ? "Short (<=180s)" : "Long-Form"} · {formatDuration(w.duration_sec)}
                            {w.contains_synthetic_media ? " · AI Disclosed" : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-teal-700">
                            {formatNumber(w.views)}
                          </p>
                          <p className="text-[10px] text-slate-500">views</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            emptyStateCard
          )}
        </div>
      )}

      {/* SECTION 3: 7-DIM BREAKDOWN & CUSTOM CSV */}
      {activeSection === "breakdown" && (
        <div className="space-y-5">
          {/* Export & Custom CSV Action Bar */}
          <div className="studio-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen((o) => !o)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    drawerOpen
                      ? "border-teal-600/55 bg-teal-500/[0.08] text-teal-900"
                      : "border-dashed border-slate-400/75 bg-white/[0.12] text-slate-700 hover:border-teal-600/60 hover:bg-teal-500/[0.08] hover:text-teal-900"
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-slate-600" />
                  Custom CSV / Title List Audit Drawer
                  {drawerOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                <span className="text-xs text-slate-500">
                  Stress-test any catalog offline before publishing.
                </span>
              </div>

              {report && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                    <Download className="h-3.5 w-3.5 text-teal-600" />
                    Export Scorecard:
                  </span>
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="studio-btn-secondary px-2.5 py-1 text-xs"
                  >
                    <FileText className="h-3.5 w-3.5 text-teal-600" />
                    Export .md
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="studio-btn-secondary px-2.5 py-1 text-xs"
                  >
                    <FileJson className="h-3.5 w-3.5 text-indigo-600" />
                    Export .json
                  </button>
                </div>
              )}
            </div>

            {/* Collapsible Custom CSV / Title List Audit Drawer */}
            {(drawerOpen || !report) && (
              <div className="mt-4 space-y-3 rounded-xl border border-dashed border-slate-400/70 bg-white/[0.16] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-800">
                      <FileSpreadsheet className="h-4 w-4 text-teal-700" />
                      Custom Catalog Audit (Title | Views | DurationSec)
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Paste one upload per line to stress-test TubeShield compliance offline without yt-dlp.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomCsvText(RISKY_SAMPLE_CSV);
                      setCustomError(null);
                    }}
                    className="studio-btn-dashed px-3 py-1.5 text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Load Risky Sample
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <div className="md:col-span-1">
                    <label className="mb-1 block text-[11px] font-medium text-slate-700">
                      Channel Handle Label
                    </label>
                    <input
                      type="text"
                      value={customHandle}
                      onChange={(e) => setCustomHandle(e.target.value)}
                      placeholder="@CustomChannel"
                      className="studio-input text-xs"
                    />
                    <p className="mt-2 text-[11px] text-slate-600">
                      Parsed rows:{" "}
                      <span className="font-mono font-semibold text-teal-700">
                        {parsedCustomVideos.length}
                      </span>
                    </p>
                  </div>
                  <div className="md:col-span-3">
                    <textarea
                      rows={5}
                      value={customCsvText}
                      onChange={(e) => {
                        setCustomCsvText(e.target.value);
                        if (customError) setCustomError(null);
                      }}
                      placeholder={`My Video Title | 14500 | 540\nQuick 40s Short | 85 | 40`}
                      className="studio-input font-mono text-xs"
                    />
                  </div>
                </div>

                {customError && (
                  <p className="text-xs font-medium text-rose-700">{customError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-600">
                    Durations &le; 180s (3 min) are classified as Shorts under 2025&ndash;2027 YouTube rules.
                  </span>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => void runCustomAudit()}
                    className="studio-btn-amber px-3.5 py-1.5 text-xs"
                  >
                    {running ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    Run Custom Audit
                  </button>
                </div>
              </div>
            )}
          </div>

          {report && (
            <>
              {/* 7-Dimension Detail Cards */}
              <div className="studio-card p-5">
                <h2 className="mb-4 text-sm font-semibold text-slate-900">
                  7-Dimension TubeShield YPP Scorecard
                </h2>
                <div className="space-y-4">
                  {report.dimensions.map((dim) => {
                    const pct = Math.min(100, Math.round((dim.score / dim.max_score) * 100));
                    const barColor =
                      dim.status === "pass"
                        ? "bg-emerald-500"
                        : dim.status === "warn"
                        ? "bg-amber-500"
                        : "bg-rose-500";
                    const statusPill =
                      dim.status === "pass"
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                        : dim.status === "warn"
                        ? "border border-amber-200 bg-amber-50 text-amber-700"
                        : "border border-rose-200 bg-rose-50 text-rose-700";
                    return (
                      <div
                        key={dim.key}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">{dim.name}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusPill}`}
                            >
                              {dim.status}
                            </span>
                          </div>
                          <span className="font-mono text-sm font-bold text-slate-800">
                            {dim.score.toFixed(1)} / {dim.max_score.toFixed(0)}
                          </span>
                        </div>

                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs md:grid-cols-2">
                          <p className="text-slate-700">
                            <span className="font-semibold text-slate-900">Finding: </span>
                            {dim.finding}
                          </p>
                          <p className="text-teal-700">
                            <span className="font-semibold text-teal-800">Fix: </span>
                            {dim.recommendation}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Good vs Bad */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="studio-card border-emerald-200 p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <ThumbsUp className="h-4 w-4" />
                    The Good — What&apos;s Working
                  </h3>
                  <ul className="space-y-2">
                    {report.whats_working.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 rounded-lg border border-emerald-200/70 bg-emerald-50/70 px-3 py-2 text-xs text-slate-800"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="studio-card border-amber-200 p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-700">
                    <ThumbsDown className="h-4 w-4" />
                    The Bad — Needs Attention
                  </h3>
                  <ul className="space-y-2">
                    {report.needs_attention.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 rounded-lg border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs text-slate-800"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Remediation Checklist */}
              <div className="studio-card p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ClipboardCheck className="h-4 w-4 text-teal-600" />
                  Remediation Checklist
                </h3>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {report.remediation_checklist.map((task, idx) => {
                    const key = `${report.id}-${idx}`;
                    const done = !!checkedItems[key];
                    return (
                      <label
                        key={key}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition ${
                          done
                            ? "border-emerald-200 bg-emerald-50/70 text-slate-500 line-through"
                            : "border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() =>
                            setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="mt-0.5 h-4 w-4 accent-teal-600"
                        />
                        <span>{task}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Bottom Flow Navigation */}
      <SectionNavFooter
        sections={auditSections}
        activeId={activeSection}
        onChange={(id) => setActiveSection(id as AuditSectionId)}
      />
    </div>
  );
};
