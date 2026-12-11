import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart2,
  Calculator,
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

interface ResearchHubProps {
  onRemixToVideo: (topic: string) => void;
}

type ResearchSubTab = "faceless" | "outliers" | "trends";

const QUICK_NICHE_CHIPS = [
  "All",
  "Money & Finance",
  "AI & Tech Workflows",
  "Stoic Philosophy",
  "Space & Deep Science",
  "Whiteboard Explainers",
] as const;

const TREND_SERIES_COLORS = [
  { stroke: "#0d9488", pill: "border-teal-300 bg-teal-50 text-teal-800", dot: "bg-teal-600", text: "text-teal-700", gradId: "trendAreaGrad0" },
  { stroke: "#d97706", pill: "border-amber-300 bg-amber-50 text-amber-800", dot: "bg-amber-600", text: "text-amber-700", gradId: "trendAreaGrad1" },
  { stroke: "#0284c7", pill: "border-sky-300 bg-sky-50 text-sky-800", dot: "bg-sky-600", text: "text-sky-700", gradId: "trendAreaGrad2" },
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
    label: "Mindset vs Wealth: Dopamine Detox vs Index Investing",
    queries: ["Dopamine Detox", "Index Investing", "Morning Habits"],
  },
];

function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export const ResearchHub: React.FC<ResearchHubProps> = ({ onRemixToVideo }) => {
  const [subTab, setSubTab] = useState<ResearchSubTab>("faceless");

  // Faceless Finder
  const [facelessQ, setFacelessQ] = useState("");
  const [facelessNiche, setFacelessNiche] = useState("");
  const [facelessFormat, setFacelessFormat] = useState("");
  const [minSubs, setMinSubs] = useState<string>("0");
  const [channels, setChannels] = useState<FacelessChannelEntry[]>([]);
  const [loadingFaceless, setLoadingFaceless] = useState(false);
  const [hoveredNicheRow, setHoveredNicheRow] = useState<string | null>(null);

  // RPM Revenue Estimator
  const [estMonthlyViews, setEstMonthlyViews] = useState(250000);
  const [estRpmUsd, setEstRpmUsd] = useState(8.5);
  const [estProductConvPct, setEstProductConvPct] = useState(0.4);
  const [estProductPrice, setEstProductPrice] = useState(29);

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

  const loadFaceless = async (overrides?: {
    q?: string;
    niche?: string;
    format?: string;
    min_subs?: string;
  }) => {
    setLoadingFaceless(true);
    setError(null);
    const qVal = (overrides?.q ?? facelessQ).trim();
    const nicheVal = (overrides?.niche ?? facelessNiche).trim();
    const formatVal = (overrides?.format ?? facelessFormat).trim();
    const minSubsVal = overrides?.min_subs ?? minSubs;
    try {
      const res = await api.findFacelessChannels({
        q: qVal,
        niche: nicheVal,
        format: formatVal,
        min_subs: minSubsVal ? Number(minSubsVal) : undefined,
      });
      setChannels(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load faceless channels.");
    } finally {
      setLoadingFaceless(false);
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
    void loadFaceless();
    void loadOutliers();
    void loadTrendQueries(["AI Workflow Automation"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const estAdRevenue = (estMonthlyViews / 1000) * estRpmUsd;
  const estDigitalProductRevenue =
    estMonthlyViews * (estProductConvPct / 100) * estProductPrice;
  const estTotalMonthly = estAdRevenue + estDigitalProductRevenue;

  // Faceless Niche Aggregation for Horizontal Bar Chart (SVG)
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
    const width = 760;
    const labelW = 168;
    const rightPad = 152;
    const barAreaW = width - labelW - rightPad;
    const rowH = 38;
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
      rows,
    };
  }, [channels]);

  // Outlier max multiplier for proportional comparison bars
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Research &amp; Discovery Hub
          </h1>
          <p className="text-sm text-slate-600">
            Benchmark winning faceless channels, spot 5x+ viral outliers, and validate rising niches before producing.
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setSubTab("faceless")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === "faceless"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Faceless Finder
          </button>
          <button
            type="button"
            onClick={() => setSubTab("outliers")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === "outliers"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Outlier Finder
          </button>
          <button
            type="button"
            onClick={() => setSubTab("trends")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === "trends"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Trend Finder
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50/70 px-4 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* SUB-TAB 1: FACELESS FINDER */}
      {subTab === "faceless" && (
        <div className="space-y-5">
          {/* Filters + RPM Estimator */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadFaceless();
              }}
              className="studio-card space-y-3 p-4 xl:col-span-7"
            >
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Search className="h-4 w-4 text-teal-600" />
                Channel Discovery Filters
              </h2>

              {/* Quick-Filter Niche Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_NICHE_CHIPS.map((chip) => {
                  const targetNiche = chip === "All" ? "" : chip;
                  const active =
                    chip === "All"
                      ? facelessNiche.trim() === ""
                      : facelessNiche.trim().toLowerCase() === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setFacelessNiche(targetNiche);
                        void loadFaceless({ niche: targetNiche });
                      }}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "border-teal-600 bg-teal-50/80 text-teal-800"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-500/50 hover:text-teal-700"
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={facelessQ}
                  onChange={(e) => setFacelessQ(e.target.value)}
                  placeholder="Keyword (e.g., AI, Stoicism, Finance)"
                  className="studio-input"
                />
                <input
                  type="text"
                  value={facelessNiche}
                  onChange={(e) => setFacelessNiche(e.target.value)}
                  placeholder="Niche filter"
                  className="studio-input"
                />
                <input
                  type="text"
                  value={facelessFormat}
                  onChange={(e) => setFacelessFormat(e.target.value)}
                  placeholder="Format (e.g., Whiteboard, Paper Cut)"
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
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600">
                  Showing <span className="font-semibold text-slate-900">{channels.length}</span> matching channels
                </span>
                <button type="submit" disabled={loadingFaceless} className="studio-btn-primary">
                  {loadingFaceless ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Filter Channels
                </button>
              </div>
            </form>

            {/* Interactive RPM Revenue Estimator */}
            <div className="studio-card space-y-3 border-amber-200 p-4 xl:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                  <Calculator className="h-4 w-4 text-amber-600" />
                  RPM + Digital Funnel Estimator
                </h2>
                <span className="font-mono text-base font-bold text-teal-700">
                  ${Math.round(estTotalMonthly).toLocaleString()}/mo
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="mb-1 block text-slate-600">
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
                  <label className="mb-1 block text-slate-600">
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
                  <label className="mb-1 block text-slate-600">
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
                  <label className="mb-1 block text-slate-600">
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
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-700">
                <span>AdSense: ${Math.round(estAdRevenue).toLocaleString()}</span>
                <span>Digital Products: ${Math.round(estDigitalProductRevenue).toLocaleString()}</span>
              </div>
            </div>
          </div>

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
                    Aggregated across {channels.length} filtered faceless channels (click a niche bar to filter).
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
                    Total Monthly Revenue
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" />
                    Avg Niche RPM ($/1K)
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${nicheAggChart.width} ${nicheAggChart.height}`}
                  className="w-full min-w-[560px]"
                  style={{ height: `${Math.max(160, nicheAggChart.height)}px` }}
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
                    const isHovered = hoveredNicheRow === row.niche;
                    return (
                      <g
                        key={row.niche}
                        onMouseEnter={() => setHoveredNicheRow(row.niche)}
                        onMouseLeave={() => setHoveredNicheRow(null)}
                        onClick={() => {
                          setFacelessNiche(row.niche);
                          void loadFaceless({ niche: row.niche });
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

                        {/* Revenue Track + Bar */}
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

                        {/* RPM Track + Bar */}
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

                        {/* Right Metric Readout */}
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
                      YPP {ch.ypp_safety_score.toFixed(1)}/10
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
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
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      {ch.uploads_per_week}/wk · {ch.avg_duration_min.toFixed(1)}m avg
                    </span>
                    {ch.has_digital_product_funnel && (
                      <span className="rounded border border-amber-200 bg-amber-50/70 px-2 py-0.5 font-medium text-amber-700">
                        Digital Funnel
                      </span>
                    )}
                    {ch.has_instagram_repurpose && (
                      <span className="rounded border border-sky-200 bg-sky-50/70 px-2 py-0.5 font-medium text-sky-700">
                        IG Repurpose
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEstMonthlyViews(ch.monthly_views);
                        setEstRpmUsd(ch.niche_rpm_usd);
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
              placeholder="Search viral topics or hook patterns..."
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

                    {/* Dual-Bar Multiplier vs. Median Comparison Visual */}
                    <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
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

                    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <p className="font-semibold text-teal-700">Hook Anatomy</p>
                      <p className="mt-1 text-slate-700">{item.hook_anatomy}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
                    <p className="truncate text-[11px] text-slate-600">
                      Angle: <span className="font-medium text-slate-900">{item.remix_topic}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onRemixToVideo(item.remix_topic)}
                      className="studio-btn-primary shrink-0 px-3 py-1.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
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

            {/* Preset Comparison Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Presets:</span>
              {TREND_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={loadingTrends}
                  onClick={() => void loadTrendQueries(preset.queries)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-500/50 hover:bg-teal-50/60 hover:text-teal-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Active Compared Queries & Legend Toggles */}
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
                          ? "border-slate-200 bg-slate-100 text-slate-500"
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

                  {/* Interactive Hover Readout of All Visible Series */}
                  {hoveredMonthIdx !== null &&
                  multiChartGeometry?.xColumns[hoveredMonthIdx] ? (
                    <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs">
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

                      {/* Horizontal grid lines */}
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

                      {/* Hover Vertical Crosshair */}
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

                      {/* Area + Line Paths for Visible Series */}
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

                      {/* X-Axis Labels & Full-Height Column Hit Targets */}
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
                        className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-xs"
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
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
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
    </div>
  );
};
