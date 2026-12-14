import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart2,
  Calculator,
  ChevronDown,
  ChevronUp,
  Compass,
  DollarSign,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Video,
  X,
} from "lucide-react";
import { api } from "../api";
import type { FacelessChannelEntry, OutlierEntry, TrendResponse } from "../types";
import { PageHeroCard } from "./PageHeroCard";
import { FlowSection, SectionFlowBar, SectionNavFooter } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface ResearchHubProps {
  onRemixToVideo: (topic: string) => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

type ResearchSubTab = "channels" | "outliers" | "trends";

const QUICK_NICHE_CHIPS = [
  "All",
  "Money & Finance",
  "AI & Tech Workflows",
  "Tech & Creator Gear",
  "Stoic Philosophy",
  "Space & Deep Science",
  "Whiteboard Explainers",
  "Podcasts & Interviews",
] as const;

const CHANNEL_TYPE_CHIPS = [
  { label: "All Types", value: "" },
  { label: "On-Camera Educator", value: "On-Camera" },
  { label: "Video Podcast", value: "Podcast" },
  { label: "Tech & Shopping", value: "Tech & Shopping" },
  { label: "Whiteboard", value: "Whiteboard" },
  { label: "Documentary", value: "Documentary" },
  { label: "Faceless 2D", value: "Faceless 2D" },
] as const;

// Supplementary benchmarks across On-Camera, Podcasts, Tech & Shopping Affiliates, and Documentary formats
const ALL_CHANNEL_TYPE_BENCHMARKS: FacelessChannelEntry[] = [
  {
    id: "all_oncam_01",
    handle: "@CalibratedSystems",
    name: "Calibrated Systems",
    niche: "AI & Tech Workflows",
    format_type: "On-Camera Educator",
    subscribers: 340000,
    uploads_per_week: 1.5,
    avg_duration_min: 18.4,
    monthly_views: 1950000,
    niche_rpm_usd: 15.2,
    est_monthly_revenue_usd: 29640,
    has_digital_product_funnel: true,
    has_instagram_repurpose: true,
    ypp_safety_score: 97.5,
    sample_hook: "I rebuilt my entire research pipeline on camera in 22 minutes",
  },
  {
    id: "all_oncam_02",
    handle: "@DeepFocusStudio",
    name: "Deep Focus Studio",
    niche: "Money & Finance",
    format_type: "On-Camera Educator",
    subscribers: 510000,
    uploads_per_week: 2.0,
    avg_duration_min: 15.2,
    monthly_views: 2800000,
    niche_rpm_usd: 17.8,
    est_monthly_revenue_usd: 49840,
    has_digital_product_funnel: true,
    has_instagram_repurpose: true,
    ypp_safety_score: 98.0,
    sample_hook: "Why high earners still fail the 5-year liquidity test",
  },
  {
    id: "all_pod_01",
    handle: "@FoundersTablePod",
    name: "Founders Table Podcast",
    niche: "Podcasts & Interviews",
    format_type: "Video Podcast",
    subscribers: 290000,
    uploads_per_week: 2.0,
    avg_duration_min: 54.0,
    monthly_views: 1620000,
    niche_rpm_usd: 13.4,
    est_monthly_revenue_usd: 21708,
    has_digital_product_funnel: true,
    has_instagram_repurpose: true,
    ypp_safety_score: 94.5,
    sample_hook: "Why small niche software beats venture-backed giants in 2026",
  },
  {
    id: "all_pod_02",
    handle: "@SignalAndNoiseShow",
    name: "Signal & Noise Show",
    niche: "Podcasts & Interviews",
    format_type: "Video Podcast",
    subscribers: 145000,
    uploads_per_week: 1.5,
    avg_duration_min: 42.5,
    monthly_views: 890000,
    niche_rpm_usd: 11.9,
    est_monthly_revenue_usd: 10591,
    has_digital_product_funnel: false,
    has_instagram_repurpose: true,
    ypp_safety_score: 93.0,
    sample_hook: "The exact 3-camera setup & Shorts clipping loop we run weekly",
  },
  {
    id: "all_shop_01",
    handle: "@DeskLabReviews",
    name: "DeskLab Reviews",
    niche: "Tech & Creator Gear",
    format_type: "Tech & Shopping Affiliate",
    subscribers: 465000,
    uploads_per_week: 2.5,
    avg_duration_min: 11.8,
    monthly_views: 3100000,
    niche_rpm_usd: 11.6,
    est_monthly_revenue_usd: 35960,
    has_digital_product_funnel: true,
    has_instagram_repurpose: true,
    ypp_safety_score: 96.5,
    sample_hook: "6 months testing 9 creator mics — only 2 passed blind audio",
  },
  {
    id: "all_shop_02",
    handle: "@WorkflowHardware",
    name: "Workflow Hardware",
    niche: "Tech & Creator Gear",
    format_type: "Tech & Shopping Affiliate",
    subscribers: 178000,
    uploads_per_week: 2.0,
    avg_duration_min: 10.4,
    monthly_views: 1120000,
    niche_rpm_usd: 10.8,
    est_monthly_revenue_usd: 12096,
    has_digital_product_funnel: false,
    has_instagram_repurpose: true,
    ypp_safety_score: 95.0,
    sample_hook: "Under-$400 local AI workstation tested on real 4K timelines",
  },
  {
    id: "all_doc_01",
    handle: "@IndustrialArchive",
    name: "Industrial Archive",
    niche: "Space & Deep Science",
    format_type: "Documentary Essay",
    subscribers: 820000,
    uploads_per_week: 1.0,
    avg_duration_min: 26.5,
    monthly_views: 4450000,
    niche_rpm_usd: 9.8,
    est_monthly_revenue_usd: 43610,
    has_digital_product_funnel: false,
    has_instagram_repurpose: true,
    ypp_safety_score: 96.0,
    sample_hook: "How one semiconductor bottleneck reshaped global supply chains",
  },
  {
    id: "all_doc_02",
    handle: "@VeritasTimeline",
    name: "Veritas Timeline",
    niche: "Stoic Philosophy",
    format_type: "Documentary Essay",
    subscribers: 390000,
    uploads_per_week: 1.5,
    avg_duration_min: 19.8,
    monthly_views: 2150000,
    niche_rpm_usd: 8.9,
    est_monthly_revenue_usd: 19135,
    has_digital_product_funnel: true,
    has_instagram_repurpose: false,
    ypp_safety_score: 94.0,
    sample_hook: "Inside the forgotten letters that shaped Stoic decision-making",
  },
];

function matchesFormatFilter(formatType: string, filter: string): boolean {
  const f = filter.trim().toLowerCase();
  if (!f || f === "all") return true;
  const ft = formatType.toLowerCase();
  if (f === "faceless 2d") {
    return (
      ft.includes("paper-cut") ||
      ft.includes("slate") ||
      ft.includes("diorama") ||
      ft.includes("multi-scene") ||
      ft.includes("noir") ||
      ft.includes("single scene") ||
      ft.includes("faceless")
    );
  }
  return ft.includes(f);
}

const TREND_SERIES_COLORS = [
  { stroke: "#0d9488", pill: "border-teal-300 bg-teal-50 text-teal-800", dot: "bg-teal-600", text: "text-teal-700", gradId: "trendAreaGrad0" },
  { stroke: "#4f46e5", pill: "border-indigo-300 bg-indigo-50 text-indigo-800", dot: "bg-indigo-600", text: "text-indigo-700", gradId: "trendAreaGrad1" },
  { stroke: "#d97706", pill: "border-amber-300 bg-amber-50 text-amber-800", dot: "bg-amber-600", text: "text-amber-700", gradId: "trendAreaGrad2" },
] as const;

const TREND_PRESETS: Array<{ label: string; queries: string[] }> = [
  {
    label: "Compare Top 3: AI Workflows vs Stoicism vs Finance",
    queries: ["AI Workflow Automation", "Stoic Philosophy", "Personal Finance"],
  },
  {
    label: "Builders: AI Agents vs Deep Science vs Whiteboard",
    queries: ["AI Agents", "Space & Deep Science", "Whiteboard Explainers"],
  },
  {
    label: "All Formats: Video Podcasts vs Tech Reviews vs Finance",
    queries: ["Video Podcast Setup", "YouTube Shopping Affiliate", "Index Investing"],
  },
];

function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export const ResearchHub: React.FC<ResearchHubProps> = ({
  onRemixToVideo,
  activeSection,
  onSectionChange,
}) => {
  const [localSubTab, setLocalSubTab] = useState<ResearchSubTab>("channels");
  const subTab = (activeSection as ResearchSubTab | undefined) ?? localSubTab;
  const setSubTab = (next: ResearchSubTab) => {
    setLocalSubTab(next);
    onSectionChange?.(next);
  };

  // Channel & Niche Finder
  const [channelQ, setChannelQ] = useState("");
  const [channelNiche, setChannelNiche] = useState("");
  const [channelFormat, setChannelFormat] = useState("");
  const [minSubs, setMinSubs] = useState<string>("0");
  const [channels, setChannels] = useState<FacelessChannelEntry[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [hoveredNicheRow, setHoveredNicheRow] = useState<string | null>(null);

  // Collapsible RPM & Multi-Rail Revenue Estimator (collapsed by default to avoid vertical bloat)
  const [showEstimator, setShowEstimator] = useState(false);
  const [estMonthlyViews, setEstMonthlyViews] = useState(250000);
  const [estRpmUsd, setEstRpmUsd] = useState(9.5);
  const [estProductConvPct, setEstProductConvPct] = useState(0.4);
  const [estProductPrice, setEstProductPrice] = useState(29);
  const [estAffiliateRpmUsd, setEstAffiliateRpmUsd] = useState(3.5);

  // Outlier Finder
  const [outlierQ, setOutlierQ] = useState("");
  const [outlierNiche, setOutlierNiche] = useState("");
  const [outliers, setOutliers] = useState<OutlierEntry[]>([]);
  const [loadingOutliers, setLoadingOutliers] = useState(false);

  // Trend Finder (Multi-Query up to 3 simultaneous series)
  const [trendQuery, setTrendQuery] = useState("AI Workflow Automation");
  const [trendSeries, setTrendSeries] = useState<TrendResponse[]>([]);
  const [hiddenQueries, setHiddenQueries] = useState<Record<string, boolean>>({});
  const [selectedTrendIdx, setSelectedTrendIdx] = useState(0);
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  const loadChannels = async (overrides?: {
    q?: string;
    niche?: string;
    format?: string;
    min_subs?: string;
  }) => {
    setLoadingChannels(true);
    setError(null);
    const qVal = (overrides?.q ?? channelQ).trim();
    const nicheVal = (overrides?.niche ?? channelNiche).trim();
    const formatVal = (overrides?.format ?? channelFormat).trim();
    const minSubsVal = overrides?.min_subs ?? minSubs;
    const minSubsNum = minSubsVal ? Number(minSubsVal) : 0;

    try {
      const apiPromise = api.findFacelessChannels({
        q: qVal,
        niche: nicheVal,
        format: formatVal === "Faceless 2D" ? "" : formatVal,
        min_subs: minSubsNum || undefined,
      });

      const apiRes = await apiPromise;

      // Filter supplementary all-format benchmark channels using the same criteria
      const extraMatches = ALL_CHANNEL_TYPE_BENCHMARKS.filter((ch) => {
        if (nicheVal && nicheVal.toLowerCase() !== "all") {
          if (!ch.niche.toLowerCase().includes(nicheVal.toLowerCase())) return false;
        }
        if (minSubsNum > 0 && ch.subscribers < minSubsNum) return false;
        if (!matchesFormatFilter(ch.format_type, formatVal)) return false;
        if (qVal) {
          const ql = qVal.toLowerCase();
          if (
            !ch.name.toLowerCase().includes(ql) &&
            !ch.handle.toLowerCase().includes(ql) &&
            !ch.niche.toLowerCase().includes(ql) &&
            !ch.format_type.toLowerCase().includes(ql) &&
            !ch.sample_hook.toLowerCase().includes(ql)
          ) {
            return false;
          }
        }
        return true;
      });

      const filteredApi = apiRes.filter((ch) => matchesFormatFilter(ch.format_type, formatVal));
      const seenHandles = new Set(filteredApi.map((c) => c.handle.toLowerCase()));
      const merged = [
        ...filteredApi,
        ...extraMatches.filter((c) => !seenHandles.has(c.handle.toLowerCase())),
      ].sort((a, b) => b.monthly_views - a.monthly_views);

      setChannels(merged);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load channels.");
    } finally {
      setLoadingChannels(false);
    }
  };

  const loadOutliers = async () => {
    setLoadingOutliers(true);
    setError(null);
    try {
      const res = await api.findOutliers({
        q: outlierQ.trim(),
        niche: outlierNiche.trim(),
      });
      setOutliers(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load outliers.");
    } finally {
      setLoadingOutliers(false);
    }
  };

  const loadTrendQueries = async (queries: string[]) => {
    const clean = Array.from(
      new Set(queries.map((q) => q.trim()).filter(Boolean))
    ).slice(0, 3);
    if (clean.length === 0) return;
    setLoadingTrends(true);
    setError(null);
    try {
      const results = await Promise.all(clean.map((q) => api.findTrends(q)));
      setTrendSeries(results);
      setHiddenQueries({});
      setSelectedTrendIdx(0);
      setHoveredMonthIdx(null);
      setTrendQuery(results[0].query);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch trends.");
    } finally {
      setLoadingTrends(false);
    }
  };

  const addTrendToCompare = async (queryOverride?: string) => {
    const q = (queryOverride ?? trendQuery).trim();
    if (!q) return;
    if (
      trendSeries.some(
        (s) => s.query.toLowerCase() === q.toLowerCase()
      )
    ) {
      return;
    }
    if (trendSeries.length >= 3) {
      setError("Up to 3 trend queries can be compared simultaneously. Remove one to add another.");
      return;
    }
    setLoadingTrends(true);
    setError(null);
    try {
      const res = await api.findTrends(q);
      setTrendSeries((prev) => {
        const next = [...prev, res].slice(0, 3);
        setSelectedTrendIdx(next.length - 1);
        return next;
      });
      setHoveredMonthIdx(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add comparison trend.");
    } finally {
      setLoadingTrends(false);
    }
  };

  const removeTrendQuery = (idxToRemove: number) => {
    setTrendSeries((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== idxToRemove);
      setSelectedTrendIdx((cur) => Math.min(cur, next.length - 1));
      return next;
    });
  };

  useEffect(() => {
    void loadChannels();
    void loadOutliers();
    void loadTrendQueries(["AI Workflow Automation"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const estAdRevenue = (estMonthlyViews / 1000) * estRpmUsd;
  const estDigitalProductRevenue =
    estMonthlyViews * (estProductConvPct / 100) * estProductPrice;
  const estAffiliateRevenue = (estMonthlyViews / 1000) * estAffiliateRpmUsd;
  const estTotalMonthly =
    estAdRevenue + estDigitalProductRevenue + estAffiliateRevenue;

  const researchSections: FlowSection[] = useMemo(
    () => [
      {
        id: "channels",
        label: "Channel & Niche Finder",
        badge: channels.length > 0 ? String(channels.length) : undefined,
      },
      {
        id: "outliers",
        label: "Outlier Finder",
        badge: outliers.length > 0 ? String(outliers.length) : undefined,
      },
      {
        id: "trends",
        label: "Trend Finder",
        badge: trendSeries.length > 0 ? `${trendSeries.length}/3` : undefined,
      },
    ],
    [channels.length, outliers.length, trendSeries.length]
  );

  // Channel Niche Aggregation for Horizontal Bar Chart (SVG)
  const nicheAggChart = useMemo(() => {
    if (channels.length === 0) return null;
    const grouped = new Map<
      string,
      { niche: string; count: number; rpmSum: number; totalRev: number }
    >();
    for (const ch of channels) {
      const prev = grouped.get(ch.niche) ?? {
        niche: ch.niche,
        count: 0,
        rpmSum: 0,
        totalRev: 0,
      };
      prev.count += 1;
      prev.rpmSum += ch.niche_rpm_usd;
      prev.totalRev += ch.est_monthly_revenue_usd;
      grouped.set(ch.niche, prev);
    }

    const rows = Array.from(grouped.values())
      .map((g) => ({
        niche: g.niche,
        count: g.count,
        avgRpm: g.rpmSum / g.count,
        totalRev: g.totalRev,
      }))
      .sort((a, b) => b.totalRev - a.totalRev)
      .slice(0, 8);

    const maxRev = Math.max(1000, ...rows.map((r) => r.totalRev));
    const maxRpm = Math.max(5, ...rows.map((r) => r.avgRpm));
    const maxCount = Math.max(1, ...rows.map((r) => r.count));
    const width = 760;
    const labelW = 168;
    const rightPad = 152;
    const barAreaW = width - labelW - rightPad;
    const rowH = 44;
    const padTop = 26;
    const height = padTop + rows.length * rowH + 16;

    return {
      width,
      height,
      labelW,
      barAreaW,
      rowH,
      padTop,
      maxRev,
      maxRpm,
      maxCount,
      rows,
    };
  }, [channels]);

  const maxOutlierMultiplier = useMemo(() => {
    if (outliers.length === 0) return 10;
    return Math.max(10, ...outliers.map((o) => o.outlier_multiplier));
  }, [outliers]);

  // Multi-Query Trend Chart Geometry (up to 3 overlaid lines)
  const multiChartGeometry = useMemo(() => {
    if (trendSeries.length === 0) return null;
    const baseMonths = trendSeries[0]?.monthly_series ?? [];
    if (baseMonths.length === 0) return null;

    const width = 760;
    const height = 260;
    const padX = 44;
    const padY = 28;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const allVals = trendSeries.flatMap((s) =>
      s.monthly_series.map((p) => Number(p.interest) || 0)
    );
    const maxVal = Math.max(100, ...allVals);
    const minVal = Math.min(0, ...allVals);
    const span = Math.max(1, maxVal - minVal);
    const count = baseMonths.length;

    const seriesLines = trendSeries.map((series, sIdx) => {
      const colorCfg = TREND_SERIES_COLORS[sIdx % TREND_SERIES_COLORS.length];
      const pts = series.monthly_series.map((pt, i) => {
        const x =
          count === 1 ? padX + innerW / 2 : padX + (i / (count - 1)) * innerW;
        const val = Number(pt.interest) || 0;
        const y = padY + innerH - ((val - minVal) / span) * innerH;
        return { x, y, month: String(pt.month), interest: val };
      });
      const linePath = pts
        .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(" ");
      const areaPath =
        pts.length > 0
          ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(
              padY + innerH
            ).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
          : "";

      return {
        query: series.query,
        seriesIndex: sIdx,
        colorCfg,
        visible: !hiddenQueries[series.query],
        points: pts,
        linePath,
        areaPath,
      };
    });

    const xColumns = baseMonths.map((pt, i) => {
      const x =
        count === 1 ? padX + innerW / 2 : padX + (i / (count - 1)) * innerW;
      const colW = count > 1 ? innerW / (count - 1) : innerW;
      return {
        idx: i,
        month: String(pt.month),
        x,
        hitX: Math.max(padX - 14, x - colW / 2),
        hitW: colW,
      };
    });

    return {
      width,
      height,
      padX,
      padY,
      innerW,
      innerH,
      maxVal,
      seriesLines,
      xColumns,
    };
  }, [trendSeries, hiddenQueries]);

  const activeTrendDetail = trendSeries[selectedTrendIdx] ?? trendSeries[0] ?? null;

  return (
    <div className="space-y-5">
      <PageHeroCard
        accent="sky_orange"
        badge="MARKET INTELLIGENCE"
        title="Universal Channel, Outlier & Trend Observatory"
        subtitle="Benchmark winning channels across On-Camera Educators, Podcasts, Tech & Shopping Affiliates, Whiteboard, Documentary & Faceless 2D, spot 5x+ outliers, and validate rising trends."
        icon={Compass}
        metrics={[
          { label: "Benchmarks", value: `${channels.length} Channels` },
          { label: "Outliers", value: `${outliers.length} Angles` },
        ]}
      />

      {/* 3-Section Flow Bar */}
      <SectionFlowBar
        sections={researchSections}
        activeId={subTab}
        onChange={(id) => setSubTab(id as ResearchSubTab)}
        rightSlot={
          subTab === "channels" ? (
            <button
              type="button"
              onClick={() => setShowEstimator((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                showEstimator
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-300/70 bg-white/[0.14] text-slate-700 hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-800"
              }`}
            >
              <Calculator className="h-3.5 w-3.5 text-amber-600" />
              {showEstimator ? "Hide Revenue Estimator" : "Show Revenue Estimator"}
              <span className="font-mono text-[11px] font-bold text-teal-700">
                ${Math.round(estTotalMonthly).toLocaleString()}/mo
              </span>
              {showEstimator ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          ) : undefined
        }
      />

      <TriColorKpiStrip
        items={[
          {
            label: "Matched Channels",
            value: String(channels.length),
            sub: "On-Camera, Podcasts, Shopping & Faceless",
            color: "teal",
            pct: Math.min(100, Math.max(25, channels.length * 8)),
          },
          {
            label: "Breakout Outliers",
            value: String(outliers.length),
            sub: `Up to ${maxOutlierMultiplier.toFixed(1)}x Channel Median`,
            color: "indigo",
            pct: Math.min(100, Math.max(25, outliers.length * 10)),
          },
          {
            label: "Trend Lines Tracked",
            value: `${trendSeries.length} / 3`,
            sub: `Est. Niche Model: $${Math.round(estTotalMonthly).toLocaleString()}/mo`,
            color: "amber",
            pct: Math.round((trendSeries.length / 3) * 100),
          },
        ]}
      />

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50/70 px-4 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* SUB-TAB 1: CHANNEL & NICHE FINDER */}
      {subTab === "channels" && (
        <div className="space-y-5">
          {/* Discovery Filters (Clean Full-Width without vertical Estimator bloat) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadChannels();
            }}
            className="studio-card space-y-3 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Compass className="h-4 w-4 text-teal-600" />
                Channel &amp; Niche Discovery Filters
              </h2>
              <button
                type="button"
                onClick={() => setShowEstimator((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  showEstimator
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : "border-slate-300/70 bg-white/[0.14] text-slate-700 hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-800"
                }`}
              >
                <Calculator className="h-3.5 w-3.5 text-amber-600" />
                {showEstimator ? "Hide Revenue Estimator" : "Show Revenue Estimator"}
                {showEstimator ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {/* Channel Type / Format Quick Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Channel Type:</span>
              {CHANNEL_TYPE_CHIPS.map((ct) => {
                const active = channelFormat.trim().toLowerCase() === ct.value.toLowerCase();
                return (
                  <button
                    key={ct.label}
                    type="button"
                    onClick={() => {
                      setChannelFormat(ct.value);
                      void loadChannels({ format: ct.value });
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "border-amber-500 bg-amber-50 text-amber-800"
                        : "border-slate-300/70 bg-white/[0.14] text-slate-700 hover:border-amber-400 hover:text-amber-800"
                    }`}
                  >
                    {ct.label}
                  </button>
                );
              })}
            </div>

            {/* Quick-Filter Niche Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Niche:</span>
              {QUICK_NICHE_CHIPS.map((chip) => {
                const targetNiche = chip === "All" ? "" : chip;
                const active =
                  chip === "All"
                    ? channelNiche.trim() === ""
                    : channelNiche.trim().toLowerCase() === chip.toLowerCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setChannelNiche(targetNiche);
                      void loadChannels({ niche: targetNiche });
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "border-teal-600 bg-teal-50/80 text-teal-800"
                        : "border-slate-300/70 bg-white/[0.14] text-slate-700 hover:border-teal-500/50 hover:text-teal-700"
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                value={channelQ}
                onChange={(e) => setChannelQ(e.target.value)}
                placeholder="Keyword (AI, Podcasts, Gear...)"
                className="studio-input"
              />
              <input
                type="text"
                value={channelNiche}
                onChange={(e) => setChannelNiche(e.target.value)}
                placeholder="Niche filter"
                className="studio-input"
              />
              <input
                type="text"
                value={channelFormat}
                onChange={(e) => setChannelFormat(e.target.value)}
                placeholder="Format (On-Camera, Podcast, Whiteboard...)"
                className="studio-input"
              />
              <select
                value={minSubs}
                onChange={(e) => setMinSubs(e.target.value)}
                className="studio-input"
              >
                <option value="0">Any Subscriber Size</option>
                <option value="10000">10K+ Subscribers</option>
                <option value="50000">50K+ Subscribers</option>
                <option value="100000">100K+ Subscribers</option>
                <option value="500000">500K+ Subscribers</option>
              </select>
              <button type="submit" disabled={loadingChannels} className="studio-btn-primary">
                {loadingChannels ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Filter ({channels.length})
              </button>
            </div>
          </form>

          {/* Collapsible RPM & Multi-Rail Revenue Estimator Drawer */}
          {showEstimator && (
            <div className="studio-card space-y-3 border-amber-200 bg-amber-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <Calculator className="h-4 w-4 text-amber-600" />
                    RPM &amp; Multi-Rail Revenue Estimator
                  </h2>
                  <p className="text-xs text-slate-600">
                    Model AdSense + Digital Products + YouTube Shopping Affiliate / Sponsorship rails across any channel format.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-bold text-teal-700">
                    ${Math.round(estTotalMonthly).toLocaleString()}/mo
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowEstimator(false)}
                    className="rounded-lg border border-slate-300/70 bg-white/[0.18] p-1 text-slate-500 hover:text-slate-800"
                    aria-label="Close Revenue Estimator"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="mb-1 block text-slate-700">
                    Monthly Views ({fmtCompact(estMonthlyViews)})
                  </label>
                  <input
                    type="range"
                    min={10000}
                    max={2000000}
                    step={10000}
                    value={estMonthlyViews}
                    onChange={(e) => setEstMonthlyViews(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-700">
                    AdSense RPM (${estRpmUsd.toFixed(1)})
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={25}
                    step={0.5}
                    value={estRpmUsd}
                    onChange={(e) => setEstRpmUsd(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-700">
                    Product Conv ({estProductConvPct.toFixed(2)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={estProductConvPct}
                    onChange={(e) => setEstProductConvPct(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-700">
                    Product Price (${estProductPrice})
                  </label>
                  <input
                    type="range"
                    min={9}
                    max={149}
                    step={2}
                    value={estProductPrice}
                    onChange={(e) => setEstProductPrice(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-700">
                    Shopping &amp; Sponsor (${estAffiliateRpmUsd.toFixed(1)}/1K)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={0.5}
                    value={estAffiliateRpmUsd}
                    onChange={(e) => setEstAffiliateRpmUsd(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300/70 bg-white/[0.16] px-3 py-2 text-xs font-medium text-slate-700">
                <span>
                  AdSense:{" "}
                  <strong className="font-mono text-slate-900">
                    ${Math.round(estAdRevenue).toLocaleString()}
                  </strong>
                </span>
                <span>
                  Digital Products:{" "}
                  <strong className="font-mono text-slate-900">
                    ${Math.round(estDigitalProductRevenue).toLocaleString()}
                  </strong>
                </span>
                <span>
                  Shopping &amp; Sponsors:{" "}
                  <strong className="font-mono text-teal-700">
                    ${Math.round(estAffiliateRevenue).toLocaleString()}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Niche RPM & Revenue Horizontal Bar Chart (SVG) */}
          {nicheAggChart && (
            <div className="studio-card p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <BarChart2 className="h-4 w-4 text-teal-600" />
                    Niche RPM &amp; Est. Monthly Revenue Breakdown
                  </h2>
                  <p className="text-xs text-slate-600">
                    Aggregated across {channels.length} filtered YouTube channels (click a niche bar to filter).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
                    Total Monthly Revenue
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" />
                    Avg Niche RPM ($/1K)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                    Channel Sample Share
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${nicheAggChart.width} ${nicheAggChart.height}`}
                  className="w-full min-w-[560px]"
                  style={{ height: `${Math.max(170, nicheAggChart.height)}px` }}
                >
                  {nicheAggChart.rows.map((row, idx) => {
                    const yBase = nicheAggChart.padTop + idx * nicheAggChart.rowH;
                    const revW = Math.max(
                      6,
                      (row.totalRev / nicheAggChart.maxRev) * nicheAggChart.barAreaW
                    );
                    const rpmW = Math.max(
                      6,
                      (row.avgRpm / nicheAggChart.maxRpm) * nicheAggChart.barAreaW
                    );
                    const countW = Math.max(
                      6,
                      (row.count / nicheAggChart.maxCount) * nicheAggChart.barAreaW
                    );
                    const isHovered = hoveredNicheRow === row.niche;
                    return (
                      <g
                        key={row.niche}
                        onMouseEnter={() => setHoveredNicheRow(row.niche)}
                        onMouseLeave={() => setHoveredNicheRow(null)}
                        onClick={() => {
                          setChannelNiche(row.niche);
                          void loadChannels({ niche: row.niche });
                        }}
                        className="cursor-pointer"
                      >
                        <rect
                          x={4}
                          y={yBase - 4}
                          width={nicheAggChart.width - 8}
                          height={nicheAggChart.rowH - 4}
                          rx="6"
                          fill={isHovered ? "#f8fafc" : "transparent"}
                        />
                        <text
                          x={nicheAggChart.labelW - 12}
                          y={yBase + 13}
                          textAnchor="end"
                          fill={isHovered ? "#0f172a" : "#475569"}
                          fontSize="11"
                          fontWeight={isHovered ? "700" : "500"}
                        >
                          {row.niche} ({row.count})
                        </text>

                        <rect
                          x={nicheAggChart.labelW}
                          y={yBase + 2}
                          width={nicheAggChart.barAreaW}
                          height={10}
                          rx="3"
                          fill="#e2e8f0"
                        />
                        <rect
                          x={nicheAggChart.labelW}
                          y={yBase + 2}
                          width={revW}
                          height={10}
                          rx="3"
                          fill="#0d9488"
                          fillOpacity={isHovered ? 1 : 0.88}
                        />

                        <rect
                          x={nicheAggChart.labelW}
                          y={yBase + 15}
                          width={nicheAggChart.barAreaW}
                          height={7}
                          rx="3"
                          fill="#e2e8f0"
                        />
                        <rect
                          x={nicheAggChart.labelW}
                          y={yBase + 15}
                          width={rpmW}
                          height={7}
                          rx="3"
                          fill="#d97706"
                          fillOpacity={isHovered ? 1 : 0.85}
                        />

                        <rect
                          x={nicheAggChart.labelW}
                          y={yBase + 24}
                          width={nicheAggChart.barAreaW}
                          height={6}
                          rx="3"
                          fill="#e2e8f0"
                        />
                        <rect
                          x={nicheAggChart.labelW}
                          y={yBase + 24}
                          width={countW}
                          height={6}
                          rx="3"
                          fill="#4f46e5"
                          fillOpacity={isHovered ? 1 : 0.88}
                        />

                        <text
                          x={nicheAggChart.labelW + nicheAggChart.barAreaW + 10}
                          y={yBase + 11}
                          fill="#0f766e"
                          fontSize="10.5"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          ${fmtCompact(row.totalRev)}/mo
                        </text>
                        <text
                          x={nicheAggChart.labelW + nicheAggChart.barAreaW + 10}
                          y={yBase + 22}
                          fill="#b45309"
                          fontSize="9.5"
                          fontFamily="monospace"
                        >
                          ${row.avgRpm.toFixed(2)} RPM
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* Channels List */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {channels.map((ch) => (
              <div key={ch.id} className="studio-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {ch.name}{" "}
                        <span className="font-mono text-xs font-normal text-teal-700">
                          {ch.handle}
                        </span>
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {ch.niche} · {ch.format_type}
                      </p>
                    </div>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      YPP{" "}
                      {ch.ypp_safety_score > 10
                        ? `${ch.ypp_safety_score.toFixed(0)}/100`
                        : `${ch.ypp_safety_score.toFixed(1)}/10`}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg border border-slate-300/60 bg-white/[0.14] p-2.5 text-center">
                    <div>
                      <p className="text-[10px] text-slate-500">Subs</p>
                      <p className="text-xs font-bold text-slate-900">
                        {fmtCompact(ch.subscribers)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Mo Views</p>
                      <p className="text-xs font-bold text-slate-900">
                        {fmtCompact(ch.monthly_views)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">RPM</p>
                      <p className="text-xs font-bold text-amber-700">
                        ${ch.niche_rpm_usd.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Est Rev</p>
                      <p className="text-xs font-bold text-teal-700">
                        ${fmtCompact(ch.est_monthly_revenue_usd)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Sample Hook: </span>
                    &ldquo;{ch.sample_hook}&rdquo;
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[11px]">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded border border-slate-300/65 bg-white/[0.14] px-2 py-0.5 font-medium text-slate-700">
                      {ch.uploads_per_week}/wk · {ch.avg_duration_min.toFixed(1)}m avg
                    </span>
                    {ch.has_digital_product_funnel && (
                      <span className="rounded border border-amber-200 bg-amber-50/70 px-2 py-0.5 font-medium text-amber-700">
                        Digital Funnel
                      </span>
                    )}
                    {ch.has_instagram_repurpose && (
                      <span className="rounded border border-sky-200 bg-sky-50/70 px-2 py-0.5 font-medium text-sky-700">
                        Shorts / IG Repurpose
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEstMonthlyViews(ch.monthly_views);
                        setEstRpmUsd(ch.niche_rpm_usd);
                        setShowEstimator(true);
                      }}
                      className="text-xs font-medium text-slate-600 transition hover:text-teal-700"
                    >
                      Load into Estimator
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemixToVideo(ch.sample_hook)}
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/60 px-2.5 py-1 text-xs font-semibold text-teal-700 transition hover:bg-teal-600 hover:text-white"
                    >
                      <Sparkles className="h-3 w-3" />
                      Remix Hook
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {channels.length === 0 && !loadingChannels && (
            <div className="studio-card p-8 text-center text-xs text-slate-600">
              No channels matched those filters. Clear the Channel Type or Niche chip to view all benchmarks.
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: OUTLIER FINDER */}
      {subTab === "outliers" && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadOutliers();
            }}
            className="studio-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={outlierQ}
              onChange={(e) => setOutlierQ(e.target.value)}
              placeholder="Search viral topics or hook patterns across any format..."
              className="studio-input flex-1"
            />
            <input
              type="text"
              value={outlierNiche}
              onChange={(e) => setOutlierNiche(e.target.value)}
              placeholder="Niche (optional)"
              className="studio-input sm:w-52"
            />
            <button type="submit" disabled={loadingOutliers} className="studio-btn-primary">
              {loadingOutliers ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Flame className="h-4 w-4" />
              )}
              Find Outliers
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {outliers.map((item) => {
              const baselinePct = Math.max(
                6,
                Math.min(100, (1 / maxOutlierMultiplier) * 100)
              );
              const outlierPct = Math.max(
                12,
                Math.min(100, (item.outlier_multiplier / maxOutlierMultiplier) * 100)
              );
              const isMegaOutlier = item.outlier_multiplier >= 7.0;

              return (
                <div key={item.id} className="studio-card flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50/70 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                          <Flame className="h-3.5 w-3.5 text-amber-600" />
                          {item.outlier_multiplier.toFixed(1)}x Outlier
                        </span>
                        <h3 className="mt-2 text-sm font-bold text-slate-900">{item.title}</h3>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {item.channel_handle} · {item.niche} · {Math.round(item.duration_sec / 60)}m{" "}
                          {item.duration_sec % 60}s
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-teal-700">
                          {fmtCompact(item.views)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          vs {fmtCompact(item.channel_median_views)} med
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] font-semibold text-amber-700">
                          {item.vph_estimate.toLocaleString()} VPH
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2 rounded-lg border border-slate-300/60 bg-white/[0.14] p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">Channel Median Baseline (1.0x)</span>
                        <span className="font-mono font-semibold text-slate-800">
                          {fmtCompact(item.channel_median_views)} views
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-slate-400 transition-all duration-500"
                          style={{ width: `${baselinePct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-0.5 text-[11px]">
                        <span
                          className={`font-semibold ${
                            isMegaOutlier ? "text-amber-700" : "text-teal-700"
                          }`}
                        >
                          Breakout Video ({item.outlier_multiplier.toFixed(1)}x)
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            isMegaOutlier ? "text-amber-700" : "text-teal-700"
                          }`}
                        >
                          {fmtCompact(item.views)} views
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isMegaOutlier
                              ? "bg-gradient-to-r from-amber-500 to-amber-400"
                              : "bg-gradient-to-r from-teal-600 to-emerald-500"
                          }`}
                          style={{ width: `${outlierPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 studio-subcard p-3 text-xs">
                      <p className="font-semibold text-teal-800">Hook Anatomy</p>
                      <p className="mt-1 text-slate-700">{item.hook_anatomy}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-300/60 pt-3">
                    <p className="truncate text-[11px] text-slate-600">
                      Angle: <span className="font-medium text-slate-900">{item.remix_topic}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onRemixToVideo(item.remix_topic)}
                      className="studio-btn-secondary shrink-0 px-3 py-1.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                      Remix into Video
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: TREND FINDER */}
      {subTab === "trends" && (
        <div className="space-y-5">
          <div className="studio-card space-y-3 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadTrendQueries([trendQuery]);
              }}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <TrendingUp className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                <input
                  type="text"
                  value={trendQuery}
                  onChange={(e) => setTrendQuery(e.target.value)}
                  placeholder="Analyze or overlay up to 3 trend queries..."
                  className="studio-input pl-9"
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <button type="submit" disabled={loadingTrends} className="studio-btn-primary">
                  {loadingTrends ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Activity className="h-4 w-4" />
                  )}
                  Analyze Trend
                </button>
                <button
                  type="button"
                  disabled={loadingTrends || trendSeries.length >= 3}
                  onClick={() => void addTrendToCompare()}
                  className="studio-btn-secondary"
                  title="Overlay another query on the 12-month chart (max 3)"
                >
                  <Plus className="h-4 w-4 text-amber-600" />
                  Compare ({trendSeries.length}/3)
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Presets:</span>
              {TREND_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={loadingTrends}
                  onClick={() => void loadTrendQueries(preset.queries)}
                  className="rounded-md border border-slate-300/70 bg-white/[0.14] px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-500/50 hover:bg-teal-50/60 hover:text-teal-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {trendSeries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                <span className="text-[11px] font-medium text-slate-600">
                  Active Overlay ({trendSeries.length}/3):
                </span>
                {trendSeries.map((series, idx) => {
                  const cfg = TREND_SERIES_COLORS[idx % TREND_SERIES_COLORS.length];
                  const isHidden = !!hiddenQueries[series.query];
                  const isSelected = selectedTrendIdx === idx;
                  return (
                    <div
                      key={series.query}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                        isHidden
                          ? "border-slate-300/60 bg-white/[0.12] text-slate-500"
                          : cfg.pill
                      } ${isSelected ? "ring-2 ring-teal-600/30" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setHiddenQueries((prev) => ({
                            ...prev,
                            [series.query]: !prev[series.query],
                          }))
                        }
                        title={isHidden ? "Show series on chart" : "Hide series on chart"}
                        className="inline-flex items-center gap-1"
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isHidden ? "bg-slate-400" : cfg.dot
                          }`}
                        />
                        {isHidden ? (
                          <EyeOff className="h-3 w-3 opacity-70" />
                        ) : (
                          <Eye className="h-3 w-3 opacity-80" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedTrendIdx(idx)}
                        className="font-semibold"
                        title="Inspect KPIs & video ideas for this query"
                      >
                        {series.query}
                      </button>

                      {trendSeries.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTrendQuery(idx)}
                          className="ml-0.5 rounded-full p-0.5 opacity-75 hover:bg-slate-200/70 hover:opacity-100"
                          aria-label={`Remove ${series.query}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {activeTrendDetail && (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="studio-card p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Current Momentum ({activeTrendDetail.query})
                  </p>
                  <p className="mt-1 text-2xl font-bold text-teal-700">
                    {activeTrendDetail.current_momentum}/100
                  </p>
                </div>
                <div className="studio-card p-4">
                  <p className="text-xs font-medium text-slate-500">YoY Growth</p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    +{activeTrendDetail.yoy_growth_pct}%
                  </p>
                </div>
                <div className="studio-card p-4">
                  <p className="text-xs font-medium text-slate-500">Saturation Level</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {activeTrendDetail.saturation_level}
                  </p>
                </div>
                <div className="studio-card p-4">
                  <p className="text-xs font-medium text-slate-500">Est. Niche RPM</p>
                  <p className="mt-1 flex items-center gap-1 text-2xl font-bold text-emerald-700">
                    <DollarSign className="h-5 w-5" />
                    {activeTrendDetail.est_rpm_usd.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Multi-Query Overlay SVG Line Chart */}
              <div className="studio-card p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      12-Month Search &amp; Viewer Interest Comparison
                    </h3>
                    <p className="text-xs font-medium text-teal-700">{activeTrendDetail.verdict}</p>
                  </div>

                  {hoveredMonthIdx !== null &&
                  multiChartGeometry?.xColumns[hoveredMonthIdx] ? (
                    <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-300/60 bg-white/[0.16] px-3 py-1.5 font-mono text-xs">
                      <span className="font-bold text-slate-900">
                        {multiChartGeometry.xColumns[hoveredMonthIdx].month}:
                      </span>
                      {multiChartGeometry.seriesLines
                        .filter((s) => s.visible)
                        .map((s) => {
                          const pt = s.points[hoveredMonthIdx];
                          return (
                            <span
                              key={s.query}
                              className={`inline-flex items-center gap-1 font-semibold ${s.colorCfg.text}`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${s.colorCfg.dot}`}
                              />
                              {s.query}: {pt ? pt.interest : 0}
                            </span>
                          );
                        })}
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      Hover chart to compare monthly scores across all active queries
                    </span>
                  )}
                </div>

                {multiChartGeometry && (
                  <div className="overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${multiChartGeometry.width} ${multiChartGeometry.height}`}
                      className="h-64 w-full min-w-[540px]"
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                    >
                      <defs>
                        {TREND_SERIES_COLORS.map((c) => (
                          <linearGradient
                            key={c.gradId}
                            id={c.gradId}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor={c.stroke} stopOpacity="0.22" />
                            <stop offset="100%" stopColor={c.stroke} stopOpacity="0.01" />
                          </linearGradient>
                        ))}
                      </defs>

                      {[0, 25, 50, 75, 100].map((tick) => {
                        const y =
                          multiChartGeometry.padY +
                          multiChartGeometry.innerH -
                          (tick / multiChartGeometry.maxVal) * multiChartGeometry.innerH;
                        return (
                          <g key={tick}>
                            <line
                              x1={multiChartGeometry.padX}
                              y1={y}
                              x2={multiChartGeometry.width - multiChartGeometry.padX}
                              y2={y}
                              stroke="#e2e8f0"
                              strokeDasharray="4 4"
                            />
                            <text
                              x={multiChartGeometry.padX - 8}
                              y={y + 4}
                              textAnchor="end"
                              fill="#475569"
                              fontSize="10"
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {hoveredMonthIdx !== null &&
                        multiChartGeometry.xColumns[hoveredMonthIdx] && (
                          <line
                            x1={multiChartGeometry.xColumns[hoveredMonthIdx].x}
                            y1={multiChartGeometry.padY}
                            x2={multiChartGeometry.xColumns[hoveredMonthIdx].x}
                            y2={multiChartGeometry.padY + multiChartGeometry.innerH}
                            stroke="#64748b"
                            strokeWidth="1.25"
                            strokeDasharray="4 3"
                          />
                        )}

                      {multiChartGeometry.seriesLines
                        .filter((s) => s.visible)
                        .map((s) => (
                          <g key={s.query}>
                            <path d={s.areaPath} fill={`url(#${s.colorCfg.gradId})`} />
                            <path
                              d={s.linePath}
                              fill="none"
                              stroke={s.colorCfg.stroke}
                              strokeWidth="2.75"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {s.points.map((pt, idx) => (
                              <circle
                                key={`${s.query}-${pt.month}`}
                                cx={pt.x}
                                cy={pt.y}
                                r={hoveredMonthIdx === idx ? 6.5 : 4}
                                fill={s.colorCfg.stroke}
                                stroke="#ffffff"
                                strokeWidth="2"
                              />
                            ))}
                          </g>
                        ))}

                      {multiChartGeometry.xColumns.map((col) => (
                        <g
                          key={col.month}
                          onMouseEnter={() => setHoveredMonthIdx(col.idx)}
                          className="cursor-crosshair"
                        >
                          <text
                            x={col.x}
                            y={multiChartGeometry.height - 6}
                            textAnchor="middle"
                            fill={hoveredMonthIdx === col.idx ? "#0f172a" : "#475569"}
                            fontWeight={hoveredMonthIdx === col.idx ? "700" : "500"}
                            fontSize="10"
                          >
                            {col.month}
                          </text>
                          <rect
                            x={col.hitX}
                            y={multiChartGeometry.padY}
                            width={col.hitW}
                            height={multiChartGeometry.innerH + 22}
                            fill="transparent"
                          />
                        </g>
                      ))}
                    </svg>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="studio-card p-4 lg:col-span-4">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
                    Rising Sub-Queries ({activeTrendDetail.query})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeTrendDetail.rising_queries.map((rq) => (
                      <div
                        key={rq}
                        className="inline-flex items-center overflow-hidden rounded-lg border border-slate-300/60 bg-white/[0.14] text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => void loadTrendQueries([rq])}
                          className="px-2.5 py-1.5 font-medium text-slate-800 transition hover:text-teal-700"
                        >
                          ↗ {rq}
                        </button>
                        {trendSeries.length < 3 && (
                          <button
                            type="button"
                            onClick={() => void addTrendToCompare(rq)}
                            title={`Add "${rq}" to overlay comparison`}
                            className="border-l border-slate-200 px-2 py-1.5 font-semibold text-amber-700 transition hover:bg-amber-50"
                          >
                            +
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="studio-card p-4 lg:col-span-8">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
                    High-Conviction Video Concepts ({activeTrendDetail.query})
                  </h3>
                  <div className="space-y-2.5">
                    {activeTrendDetail.video_ideas.map((idea, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300/60 bg-white/[0.14] p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900">{idea.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            {idea.angle} · Format: {idea.format}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemixToVideo(`${idea.title} — ${idea.angle}`)}
                          className="studio-btn-secondary px-2.5 py-1.5 text-xs text-teal-700"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Build Video
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Bottom Flow Navigation */}
      <SectionNavFooter
        sections={researchSections}
        activeId={subTab}
        onChange={(id) => setSubTab(id as ResearchSubTab)}
      />
    </div>
  );
};
