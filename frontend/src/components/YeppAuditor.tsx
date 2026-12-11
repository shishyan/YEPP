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
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  History,
  Loader2,
  PieChart,
  Radar,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { api, downloadTextFile } from "../api";
import type { AuditVideoItem, DimensionScore, YppAuditReport } from "../types";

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
  if (score >= 52) return "#f59e0b";
  return "#f43f5e";
}

function getRiskStyle(riskTier: string, overallScore: number) {
  const tier = riskTier.toLowerCase();
  if (tier.includes("low") || overallScore >= 75) {
    return {
      badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
      bar: "bg-emerald-500",
      icon: ShieldCheck,
    };
  }
  if (tier.includes("moderate") || overallScore >= 52) {
    return {
      badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
      bar: "bg-amber-500",
      icon: AlertTriangle,
    };
  }
  return {
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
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
    synthetic_disclosure: "AI Disclosure",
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
      is_short: duration_sec <= 60,
      description: "",
      contains_synthetic_media: false,
    });
  });

  return items;
}

function buildMarkdownScorecard(report: YppAuditReport): string {
  const lines: string[] = [
    `# YEPP! TubeShield Audit Scorecard — ${report.channel_handle}`,
    "",
    `- **Overall Score:** ${report.overall_score.toFixed(1)} / 100 (${Math.round(report.overall_score)}%)`,
    `- **Risk Tier:** ${report.risk_tier}`,
    `- **Source:** ${report.source.replace(/_/g, " ")}`,
    `- **Videos Analyzed:** ${report.total_videos_analyzed} (${report.long_form_count} Long-Form, ${report.shorts_count} Shorts)`,
    `- **Median Views:** ${report.median_views.toLocaleString()}`,
    `- **Average Views:** ${report.avg_views.toLocaleString()}`,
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
      `- **${w.title}** — ${w.views.toLocaleString()} views (${w.is_short ? "Short" : "Long-Form"}, ${formatDuration(w.duration_sec)})`
    );
  }

  lines.push("", "## Remediation Checklist", "");
  for (const task of report.remediation_checklist) {
    lines.push(`- [ ] ${task}`);
  }

  return lines.join("\n");
}

export const YeppAuditor: React.FC = () => {
  const [handleOrUrl, setHandleOrUrl] = useState("@influenzian");
  const [useLiveYtdlp, setUseLiveYtdlp] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<YppAuditReport | null>(null);
  const [history, setHistory] = useState<YppAuditReport[]>([]);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  // Interactive Chart Hover States
  const [hoveredDimIdx, setHoveredDimIdx] = useState<number | null>(null);
  const [hoveredUploadIdx, setHoveredUploadIdx] = useState<number | null>(null);

  // Custom CSV / Title List Audit Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customHandle, setCustomHandle] = useState("@CustomChannel");
  const [customCsvText, setCustomCsvText] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listAudits()
      .then((list) => {
        setHistory(list);
        if (list.length > 0) setReport(list[0]);
      })
      .catch(() => {});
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
      let fill = "#38bdf8";
      let label = "Normal";

      if (item.views < 100) {
        category = "dead";
        fill = "#f43f5e";
        label = item.is_short ? "Dead-Short Drag (<100)" : "Low Reach (<100)";
      } else if (median > 0 && item.views >= median * 2) {
        category = "outlier";
        fill = "#10b981";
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

  // Chart 3: Long-Form vs Shorts Donut Geometry
  const splitDonut = useMemo(() => {
    if (!report) return null;
    const longCount = Math.max(0, report.long_form_count);
    const shortCount = Math.max(0, report.shorts_count);
    const total = Math.max(0, longCount + shortCount);
    const circumference = 2 * Math.PI * 38; // r=38 -> ~238.76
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-100">
          YEPP! 7-Dimension Compliance &amp; Performance Auditor
        </h1>
        <p className="text-sm text-slate-400">
          Inspect any YouTube @handle against the 7 YPP authenticity &amp; repetitious-content dimensions, median velocity, and remediation priorities.
        </p>
      </div>

      {/* Audit Input Bar + Custom CSV Drawer */}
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

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700/80 bg-[#020617]/70 px-3 py-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={useLiveYtdlp}
              onChange={(e) => setUseLiveYtdlp(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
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
                className="rounded-md border border-slate-800 bg-[#020617]/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
              >
                {h}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              className={`ml-1 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                drawerOpen
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                  : "border-slate-700 bg-[#020617]/80 text-slate-300 hover:border-amber-500/40 hover:text-amber-300"
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Custom CSV / Title List Audit
              {drawerOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {history.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <History className="h-3.5 w-3.5" />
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
                className="rounded-md border border-slate-700 bg-[#020617] px-2 py-1 text-xs text-slate-200"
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

        {/* Collapsible Custom CSV / Title List Audit Drawer */}
        {drawerOpen && (
          <div className="mt-4 space-y-3 rounded-xl border border-amber-500/30 bg-[#020617]/85 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <FileSpreadsheet className="h-4 w-4" />
                  Custom Catalog Audit (Title | Views | DurationSec)
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Paste one upload per line to stress-test TubeShield compliance offline without yt-dlp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCustomCsvText(RISKY_SAMPLE_CSV);
                  setCustomError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Risky Sample
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div className="md:col-span-1">
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Channel Handle Label
                </label>
                <input
                  type="text"
                  value={customHandle}
                  onChange={(e) => setCustomHandle(e.target.value)}
                  placeholder="@CustomChannel"
                  className="studio-input text-xs"
                />
                <p className="mt-2 text-[11px] text-slate-500">
                  Parsed rows:{" "}
                  <span className="font-mono font-semibold text-emerald-400">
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
              <p className="text-xs text-rose-300">{customError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Durations &le; 60s are automatically classified as Shorts.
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

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {report ? (
        <div className="space-y-6">
          {/* Summary KPI Row + Export Bar */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card flex flex-col justify-between gap-4 p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium uppercase tracking-wider text-slate-400">
                    {report.channel_handle} · {report.source.replace(/_/g, " ")}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-slate-100">
                      {report.overall_score.toFixed(1)}
                    </span>
                    <span className="text-sm font-semibold text-slate-400">/ 100</span>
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
                      stroke="#1e293b"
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
                  <span className="absolute text-sm font-bold text-slate-100">
                    {Math.round(report.overall_score)}%
                  </span>
                </div>
              </div>

              {/* 1-Click Export Report */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Download className="h-3.5 w-3.5 text-emerald-400" />
                  1-Click Export Report
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
                  >
                    <FileText className="h-3.5 w-3.5 text-emerald-400" />
                    Export .md
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-amber-500/50 hover:text-amber-300"
                  >
                    <FileJson className="h-3.5 w-3.5 text-amber-400" />
                    Export .json
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Videos Analyzed</p>
                <p className="mt-1 text-2xl font-bold text-slate-100">
                  {report.total_videos_analyzed}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {report.long_form_count} Long · {report.shorts_count} Shorts
                </p>
              </div>
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Median Views</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">
                  {formatNumber(report.median_views)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Baseline per upload</p>
              </div>
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Average Views</p>
                <p className="mt-1 text-2xl font-bold text-amber-400">
                  {formatNumber(report.avg_views)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Mean across sample</p>
              </div>
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Pass Dimensions</p>
                <p className="mt-1 text-2xl font-bold text-slate-100">
                  {report.dimensions.filter((d) => d.status === "pass").length}/
                  {report.dimensions.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">TubeShield 7-pt check</p>
              </div>
            </div>
          </div>

          {/* Visual Analytics Row: Chart 1 (7-Axis Radar) + Chart 3 (Long-Form vs Shorts Donut) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Chart 1: 7-Axis SVG Radar / Spider Polygon Chart */}
            <div className="studio-card p-5 lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <Radar className="h-4 w-4 text-emerald-400" />
                    7-Axis YPP Compliance Radar
                  </h2>
                  <p className="text-xs text-slate-400">
                    Channel profile vs. dashed 7.5/10 YPP-Safe Benchmark polygon.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    Score
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-4 border-t-2 border-dashed border-amber-400" />
                    7.5 Safe Line
                  </span>
                </div>
              </div>

              {radarGeometry && (
                <div className="relative">
                  <svg
                    viewBox={`0 0 ${radarGeometry.width} ${radarGeometry.height}`}
                    className="mx-auto h-72 w-full max-w-[480px]"
                  >
                    {/* Concentric Heptagonal Rings */}
                    {radarGeometry.ringPolygons.map((ring) => (
                      <g key={ring.value}>
                        <polygon
                          points={ring.pointsAttr}
                          fill="none"
                          stroke="#1e293b"
                          strokeWidth="1"
                        />
                        <text
                          x={ring.labelPos.x + 4}
                          y={ring.labelPos.y - 3}
                          fill="#64748b"
                          fontSize="9"
                        >
                          {ring.value}
                        </text>
                      </g>
                    ))}

                    {/* Axis Spokes */}
                    {radarGeometry.axes.map((ax) => (
                      <line
                        key={ax.dim.key}
                        x1={radarGeometry.cx}
                        y1={radarGeometry.cy}
                        x2={ax.outer.x}
                        y2={ax.outer.y}
                        stroke="#1e293b"
                        strokeWidth="1"
                      />
                    ))}

                    {/* 7.5/10 YPP-Safe Benchmark Polygon */}
                    <polygon
                      points={radarGeometry.benchmarkAttr}
                      fill="rgba(245, 158, 11, 0.05)"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />

                    {/* Actual Score Polygon */}
                    <polygon
                      points={radarGeometry.dataPolygonAttr}
                      fill="rgba(16, 185, 129, 0.22)"
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />

                    {/* Vertices + Labels with Hover */}
                    {radarGeometry.axes.map((ax, idx) => {
                      const dotColor =
                        ax.dim.status === "pass"
                          ? "#10b981"
                          : ax.dim.status === "warn"
                          ? "#f59e0b"
                          : "#f43f5e";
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
                            stroke="#020617"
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
                            fill={isHovered ? "#f8fafc" : "#cbd5e1"}
                            fontSize="10.5"
                            fontWeight={isHovered ? "700" : "500"}
                          >
                            {ax.shortLabel}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Interactive Hover Tooltip */}
                  <div className="mt-2 min-h-[44px] rounded-lg border border-slate-800 bg-[#020617]/80 px-3 py-2 text-xs">
                    {hoveredDimIdx !== null && radarGeometry.axes[hoveredDimIdx] ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-100">
                            {radarGeometry.axes[hoveredDimIdx].dim.name}
                          </span>
                          <span className="ml-2 text-slate-400">
                            — {radarGeometry.axes[hoveredDimIdx].dim.finding}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                            radarGeometry.axes[hoveredDimIdx].dim.status === "pass"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : radarGeometry.axes[hoveredDimIdx].dim.status === "warn"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-rose-500/15 text-rose-300"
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

            {/* Chart 3: Long-Form vs. Shorts Split Donut */}
            <div className="studio-card flex flex-col justify-between p-5 lg:col-span-5">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <PieChart className="h-4 w-4 text-sky-400" />
                  Long-Form vs. Shorts Format Split
                </h2>
                <p className="text-xs text-slate-400">
                  Catalog balance between long-form anchors and 9:16 vertical Shorts.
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
                        stroke="#1e293b"
                        strokeWidth="12"
                      />
                      {splitDonut.total > 0 && (
                        <>
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="12"
                            strokeDasharray={`${splitDonut.longLen} ${splitDonut.circumference}`}
                            strokeDashoffset={0}
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            fill="none"
                            stroke="#f59e0b"
                            strokeWidth="12"
                            strokeDasharray={`${splitDonut.shortLen} ${splitDonut.circumference}`}
                            strokeDashoffset={-splitDonut.longLen}
                          />
                        </>
                      )}
                    </svg>
                    <div className="absolute text-center">
                      <p className="text-2xl font-extrabold text-slate-100">
                        {splitDonut.total}
                      </p>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        Uploads
                      </p>
                    </div>
                  </div>

                  <div className="w-full max-w-[200px] space-y-3">
                    <div className="rounded-lg border border-slate-800 bg-[#020617]/75 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-slate-200">
                          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                          Long-Form
                        </span>
                        <span className="font-mono font-bold text-sky-300">
                          {splitDonut.longPct}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {splitDonut.longCount} video{splitDonut.longCount === 1 ? "" : "s"} (&gt;60s)
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#020617]/75 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-slate-200">
                          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                          Vertical Shorts
                        </span>
                        <span className="font-mono font-bold text-amber-300">
                          {splitDonut.shortPct}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {splitDonut.shortCount} short{splitDonut.shortCount === 1 ? "" : "s"} (&le;60s)
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-slate-800/80 bg-[#020617]/70 px-3 py-2 text-[11px] text-slate-400">
                Healthy channels pair steady long-form retention anchors with selective Shorts discovery clips.
              </div>
            </div>
          </div>

          {/* Chart 2: Recent Uploads Performance vs. Median Baseline Bar Chart (SVG) */}
          <div className="studio-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <BarChart3 className="h-4 w-4 text-emerald-400" />
                  Recent Uploads Performance vs. Median Baseline
                </h2>
                <p className="text-xs text-slate-400">
                  Up to 16 recent uploads benchmarked against channel median ({formatNumber(report.median_views)} views).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                  &ge; 2x Median Breakout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
                  Normal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                  &lt;100 Dead-Short Drag
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-4 border-t-2 border-dashed border-amber-400" />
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
                    {/* Y-Axis Grid Lines */}
                    {uploadsBarGeometry.yTicks.map((tk) => (
                      <g key={tk.val + "-" + tk.y}>
                        <line
                          x1={uploadsBarGeometry.padLeft}
                          y1={tk.y}
                          x2={uploadsBarGeometry.width - uploadsBarGeometry.padRight}
                          y2={tk.y}
                          stroke="#1e293b"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={uploadsBarGeometry.padLeft - 8}
                          y={tk.y + 3}
                          textAnchor="end"
                          fill="#64748b"
                          fontSize="10"
                        >
                          {formatNumber(tk.val)}
                        </text>
                      </g>
                    ))}

                    {/* Bars */}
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
                            fill={isHovered ? "rgba(148, 163, 184, 0.08)" : "transparent"}
                            rx="4"
                          />
                          <rect
                            x={bar.x}
                            y={bar.y}
                            width={bar.barW}
                            height={bar.barH}
                            fill={bar.fill}
                            fillOpacity={isHovered ? 1 : 0.85}
                            stroke={isHovered ? "#f8fafc" : "none"}
                            strokeWidth={isHovered ? 1.5 : 0}
                            rx="4"
                          />
                          <text
                            x={bar.x + bar.barW / 2}
                            y={uploadsBarGeometry.height - 14}
                            textAnchor="middle"
                            fill={isHovered ? "#f8fafc" : "#94a3b8"}
                            fontSize="9.5"
                          >
                            #{bar.idx + 1}
                          </text>
                        </g>
                      );
                    })}

                    {/* Dashed Median Baseline Line */}
                    <line
                      x1={uploadsBarGeometry.padLeft}
                      y1={uploadsBarGeometry.medianY}
                      x2={uploadsBarGeometry.width - uploadsBarGeometry.padRight}
                      y2={uploadsBarGeometry.medianY}
                      stroke="#f59e0b"
                      strokeWidth="1.75"
                      strokeDasharray="6 4"
                    />
                    <rect
                      x={uploadsBarGeometry.width - uploadsBarGeometry.padRight - 108}
                      y={Math.max(4, uploadsBarGeometry.medianY - 18)}
                      width="104"
                      height="16"
                      rx="4"
                      fill="#020617"
                      fillOpacity="0.9"
                      stroke="#f59e0b"
                      strokeOpacity="0.5"
                    />
                    <text
                      x={uploadsBarGeometry.width - uploadsBarGeometry.padRight - 56}
                      y={Math.max(15, uploadsBarGeometry.medianY - 7)}
                      textAnchor="middle"
                      fill="#fbbf24"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      Median: {formatNumber(uploadsBarGeometry.median)}
                    </text>
                  </svg>
                </div>

                {/* Interactive Bar Hover Readout */}
                <div className="mt-2 min-h-[44px] rounded-lg border border-slate-800 bg-[#020617]/80 px-3 py-2 text-xs">
                  {hoveredUploadIdx !== null && uploadsBarGeometry.bars[hoveredUploadIdx] ? (
                    (() => {
                      const b = uploadsBarGeometry.bars[hoveredUploadIdx];
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <span className="font-semibold text-slate-100">
                              #{b.idx + 1} {b.item.title}
                            </span>
                            <span className="ml-2 text-slate-400">
                              ({b.item.is_short ? "Short" : "Long-Form"} ·{" "}
                              {formatDuration(b.item.duration_sec)})
                            </span>
                          </div>
                          <div className="flex items-center gap-3 font-mono text-xs">
                            <span className="font-bold text-slate-100">
                              {b.item.views.toLocaleString()} views
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                b.category === "outlier"
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : b.category === "dead"
                                  ? "bg-rose-500/15 text-rose-300"
                                  : "bg-sky-500/15 text-sky-300"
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
              <div className="rounded-lg border border-slate-800 bg-[#020617]/70 p-6 text-center text-xs text-slate-500">
                No upload items available in this audit report.
              </div>
            )}
          </div>

          {/* 7-Dimension Scorecard Bars */}
          <div className="studio-card p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-100">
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
                    ? "bg-emerald-500/15 text-emerald-300"
                    : dim.status === "warn"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-rose-500/15 text-rose-300";
                return (
                  <div
                    key={dim.key}
                    className="rounded-xl border border-slate-800 bg-[#020617]/70 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">{dim.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusPill}`}
                        >
                          {dim.status}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-200">
                        {dim.score.toFixed(1)} / {dim.max_score.toFixed(0)}
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs md:grid-cols-2">
                      <p className="text-slate-300">
                        <span className="font-semibold text-slate-400">Finding: </span>
                        {dim.finding}
                      </p>
                      <p className="text-emerald-300/90">
                        <span className="font-semibold text-emerald-400">Fix: </span>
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
            <div className="studio-card border-emerald-500/20 p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <ThumbsUp className="h-4 w-4" />
                The Good — What&apos;s Working
              </h3>
              <ul className="space-y-2">
                {report.whats_working.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-emerald-500/5 px-3 py-2 text-xs text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="studio-card border-amber-500/20 p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-300">
                <ThumbsDown className="h-4 w-4" />
                The Bad — Needs Attention
              </h3>
              <ul className="space-y-2">
                {report.needs_attention.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-amber-500/5 px-3 py-2 text-xs text-slate-200"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Top 3 Winners + Remediation Checklist */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card p-5 lg:col-span-6">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Award className="h-4 w-4 text-amber-400" />
                Top 3 Winners
              </h3>
              <div className="space-y-2.5">
                {report.top_winners.slice(0, 3).map((w, i) => (
                  <div
                    key={w.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#020617]/70 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-[11px] font-bold text-amber-300">
                          #{i + 1}
                        </span>
                        <p className="truncate text-xs font-semibold text-slate-100">{w.title}</p>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {w.is_short ? "Short" : "Long-Form"} · {Math.round(w.duration_sec)}s
                        {w.contains_synthetic_media ? " · AI Disclosed" : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-400">
                        {formatNumber(w.views)}
                      </p>
                      <p className="text-[10px] text-slate-500">views</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="studio-card p-5 lg:col-span-6">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
                <ClipboardCheck className="h-4 w-4 text-emerald-400" />
                Remediation Checklist
              </h3>
              <div className="space-y-2">
                {report.remediation_checklist.map((task, idx) => {
                  const key = `${report.id}-${idx}`;
                  const done = !!checkedItems[key];
                  return (
                    <label
                      key={key}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition ${
                        done
                          ? "border-emerald-500/30 bg-emerald-500/10 text-slate-400 line-through"
                          : "border-slate-800 bg-[#020617]/70 text-slate-200 hover:border-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="mt-0.5 h-4 w-4 accent-emerald-500"
                      />
                      <span>{task}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="studio-card p-10 text-center text-sm text-slate-400">
          Enter any YouTube @handle above and run your 7-dimension TubeShield YPP audit.
        </div>
      )}
    </div>
  );
};
