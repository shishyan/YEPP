import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Calculator,
  Compass,
  DollarSign,
  Flame,
  Loader2,
  Search,
  Sparkles,
  TrendingUp,
  Video,
} from "lucide-react";
import { api } from "../api";
import type { FacelessChannelEntry, OutlierEntry, TrendResponse } from "../types";

interface ResearchHubProps {
  onRemixToVideo: (topic: string) => void;
}

type ResearchSubTab = "faceless" | "outliers" | "trends";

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

  // Trend Finder
  const [trendQuery, setTrendQuery] = useState("AI Workflow Automation");
  const [trendData, setTrendData] = useState<TrendResponse | null>(null);
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  const loadFaceless = async () => {
    setLoadingFaceless(true);
    setError(null);
    try {
      const res = await api.findFacelessChannels({
        q: facelessQ.trim(),
        niche: facelessNiche.trim(),
        format: facelessFormat.trim(),
        min_subs: minSubs ? Number(minSubs) : undefined,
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

  const loadTrends = async (queryOverride?: string) => {
    const q = (queryOverride ?? trendQuery).trim();
    if (!q) return;
    setTrendQuery(q);
    setLoadingTrends(true);
    setError(null);
    try {
      const res = await api.findTrends(q);
      setTrendData(res);
      setHoveredMonthIdx(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch trends.");
    } finally {
      setLoadingTrends(false);
    }
  };

  useEffect(() => {
    void loadFaceless();
    void loadOutliers();
    void loadTrends("AI Workflow Automation");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const estAdRevenue = (estMonthlyViews / 1000) * estRpmUsd;
  const estDigitalProductRevenue =
    estMonthlyViews * (estProductConvPct / 100) * estProductPrice;
  const estTotalMonthly = estAdRevenue + estDigitalProductRevenue;

  // SVG Chart Geometry
  const chartGeometry = useMemo(() => {
    const series = trendData?.monthly_series ?? [];
    if (series.length === 0) return null;
    const width = 760;
    const height = 240;
    const padX = 44;
    const padY = 28;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;
    const values = series.map((p) => Number(p.interest) || 0);
    const maxVal = Math.max(100, ...values);
    const minVal = Math.min(0, ...values);
    const span = Math.max(1, maxVal - minVal);

    const points = series.map((pt, i) => {
      const x =
        series.length === 1 ? padX + innerW / 2 : padX + (i / (series.length - 1)) * innerW;
      const y = padY + innerH - ((Number(pt.interest) - minVal) / span) * innerH;
      return { x, y, month: String(pt.month), interest: Number(pt.interest) };
    });

    const linePath = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
      padY + innerH
    ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;

    return { width, height, padX, padY, innerW, innerH, maxVal, points, linePath, areaPath };
  }, [trendData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            Research & Discovery Hub
          </h1>
          <p className="text-sm text-slate-400">
            Benchmark winning faceless channels, spot 5x+ viral outliers, and validate rising niches before producing.
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="inline-flex rounded-xl border border-slate-800 bg-[#0f172a] p-1">
          <button
            type="button"
            onClick={() => setSubTab("faceless")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === "faceless"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:text-white"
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
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:text-white"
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
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Trend Finder
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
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
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Search className="h-4 w-4 text-emerald-400" />
                Channel Discovery Filters
              </h2>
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
              <div className="flex justify-end">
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
            <div className="studio-card space-y-3 border-amber-500/20 p-4 xl:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <Calculator className="h-4 w-4" />
                  RPM + Digital Funnel Estimator
                </h2>
                <span className="font-mono text-base font-bold text-emerald-400">
                  ${Math.round(estTotalMonthly).toLocaleString()}/mo
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="mb-1 block text-slate-400">
                    Monthly Views ({fmtCompact(estMonthlyViews)})
                  </label>
                  <input
                    type="range"
                    min={10000}
                    max={2000000}
                    step={10000}
                    value={estMonthlyViews}
                    onChange={(e) => setEstMonthlyViews(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">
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
                  <label className="mb-1 block text-slate-400">
                    Product Conv ({estProductConvPct.toFixed(2)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={estProductConvPct}
                    onChange={(e) => setEstProductConvPct(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">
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
              <div className="flex items-center justify-between rounded-lg bg-[#020617]/80 px-3 py-1.5 text-[11px] text-slate-300">
                <span>AdSense: ${Math.round(estAdRevenue).toLocaleString()}</span>
                <span>Digital Products: ${Math.round(estDigitalProductRevenue).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Channels List */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {channels.map((ch) => (
              <div key={ch.id} className="studio-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">
                        {ch.name}{" "}
                        <span className="font-mono text-xs font-normal text-emerald-400">
                          {ch.handle}
                        </span>
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {ch.niche} · {ch.format_type}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                      YPP {ch.ypp_safety_score.toFixed(1)}/10
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg bg-[#020617]/80 p-2.5 text-center">
                    <div>
                      <p className="text-[10px] text-slate-500">Subs</p>
                      <p className="text-xs font-bold text-slate-100">
                        {fmtCompact(ch.subscribers)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Mo Views</p>
                      <p className="text-xs font-bold text-slate-100">
                        {fmtCompact(ch.monthly_views)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">RPM</p>
                      <p className="text-xs font-bold text-amber-400">
                        ${ch.niche_rpm_usd.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Est Rev</p>
                      <p className="text-xs font-bold text-emerald-400">
                        ${fmtCompact(ch.est_monthly_revenue_usd)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs text-slate-300">
                    <span className="font-semibold text-slate-400">Sample Hook: </span>
                    &ldquo;{ch.sample_hook}&rdquo;
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5 text-[11px]">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      {ch.uploads_per_week}/wk · {ch.avg_duration_min.toFixed(1)}m avg
                    </span>
                    {ch.has_digital_product_funnel && (
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
                        Digital Funnel
                      </span>
                    )}
                    {ch.has_instagram_repurpose && (
                      <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-300">
                        IG Repurpose
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEstMonthlyViews(ch.monthly_views);
                      setEstRpmUsd(ch.niche_rpm_usd);
                    }}
                    className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    Load into Estimator
                  </button>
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
            {outliers.map((item) => (
              <div key={item.id} className="studio-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                        <Flame className="h-3.5 w-3.5" />
                        {item.outlier_multiplier.toFixed(1)}x Outlier
                      </span>
                      <h3 className="mt-2 text-sm font-bold text-slate-100">{item.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {item.channel_handle} · {item.niche} · {Math.round(item.duration_sec / 60)}m{" "}
                        {item.duration_sec % 60}s
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-400">
                        {fmtCompact(item.views)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        vs {fmtCompact(item.channel_median_views)} med
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-amber-300">
                        {item.vph_estimate.toLocaleString()} VPH
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-slate-800 bg-[#020617]/80 p-3 text-xs">
                    <p className="font-semibold text-emerald-400">Hook Anatomy</p>
                    <p className="mt-1 text-slate-300">{item.hook_anatomy}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <p className="truncate text-[11px] text-slate-400">
                    Angle: <span className="text-slate-200">{item.remix_topic}</span>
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
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: TREND FINDER */}
      {subTab === "trends" && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadTrends();
            }}
            className="studio-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <TrendingUp className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400" />
              <input
                type="text"
                value={trendQuery}
                onChange={(e) => setTrendQuery(e.target.value)}
                placeholder="Analyze search momentum for any niche or topic..."
                className="studio-input pl-9"
                required
              />
            </div>
            <button type="submit" disabled={loadingTrends} className="studio-btn-primary">
              {loadingTrends ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Activity className="h-4 w-4" />
              )}
              Analyze Trend
            </button>
          </form>

          {trendData && (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="studio-card p-4">
                  <p className="text-xs text-slate-400">Current Momentum</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-400">
                    {trendData.current_momentum}/100
                  </p>
                </div>
                <div className="studio-card p-4">
                  <p className="text-xs text-slate-400">YoY Growth</p>
                  <p className="mt-1 text-2xl font-bold text-amber-400">
                    +{trendData.yoy_growth_pct}%
                  </p>
                </div>
                <div className="studio-card p-4">
                  <p className="text-xs text-slate-400">Saturation Level</p>
                  <p className="mt-1 text-2xl font-bold text-slate-100">
                    {trendData.saturation_level}
                  </p>
                </div>
                <div className="studio-card p-4">
                  <p className="text-xs text-slate-400">Est. Niche RPM</p>
                  <p className="mt-1 flex items-center gap-1 text-2xl font-bold text-emerald-400">
                    <DollarSign className="h-5 w-5" />
                    {trendData.est_rpm_usd.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* SVG Line Chart */}
              <div className="studio-card p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      12-Month Search & Viewer Interest — {trendData.query}
                    </h3>
                    <p className="text-xs text-emerald-300">{trendData.verdict}</p>
                  </div>
                  {hoveredMonthIdx !== null && chartGeometry?.points[hoveredMonthIdx] && (
                    <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-200">
                      {chartGeometry.points[hoveredMonthIdx].month}:{" "}
                      {chartGeometry.points[hoveredMonthIdx].interest}/100
                    </div>
                  )}
                </div>

                {chartGeometry && (
                  <div className="overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                      className="h-60 w-full min-w-[520px]"
                    >
                      <defs>
                        <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.38" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>

                      {/* Horizontal grid lines */}
                      {[0, 25, 50, 75, 100].map((tick) => {
                        const y =
                          chartGeometry.padY +
                          chartGeometry.innerH -
                          (tick / chartGeometry.maxVal) * chartGeometry.innerH;
                        return (
                          <g key={tick}>
                            <line
                              x1={chartGeometry.padX}
                              y1={y}
                              x2={chartGeometry.width - chartGeometry.padX}
                              y2={y}
                              stroke="#1e293b"
                              strokeDasharray="4 4"
                            />
                            <text
                              x={chartGeometry.padX - 8}
                              y={y + 4}
                              textAnchor="end"
                              fill="#64748b"
                              fontSize="10"
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      <path d={chartGeometry.areaPath} fill="url(#trendAreaGrad)" />
                      <path
                        d={chartGeometry.linePath}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {chartGeometry.points.map((pt, idx) => (
                        <g
                          key={pt.month}
                          onMouseEnter={() => setHoveredMonthIdx(idx)}
                          onMouseLeave={() => setHoveredMonthIdx(null)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={hoveredMonthIdx === idx ? 7 : 4.5}
                            fill={hoveredMonthIdx === idx ? "#f59e0b" : "#10b981"}
                            stroke="#020617"
                            strokeWidth="2"
                          />
                          <text
                            x={pt.x}
                            y={chartGeometry.height - 6}
                            textAnchor="middle"
                            fill="#94a3b8"
                            fontSize="10"
                          >
                            {pt.month}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="studio-card p-4 lg:col-span-4">
                  <h3 className="mb-3 text-sm font-semibold text-slate-100">Rising Sub-Queries</h3>
                  <div className="flex flex-wrap gap-2">
                    {trendData.rising_queries.map((rq) => (
                      <button
                        key={rq}
                        type="button"
                        onClick={() => void loadTrends(rq)}
                        className="rounded-lg border border-slate-700 bg-[#020617]/80 px-2.5 py-1.5 text-xs text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
                      >
                        ↗ {rq}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="studio-card p-4 lg:col-span-8">
                  <h3 className="mb-3 text-sm font-semibold text-slate-100">
                    High-Conviction Video Concepts
                  </h3>
                  <div className="space-y-2.5">
                    {trendData.video_ideas.map((idea, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#020617]/75 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-100">{idea.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {idea.angle} · Format: {idea.format}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemixToVideo(`${idea.title} — ${idea.angle}`)}
                          className="studio-btn-secondary px-2.5 py-1.5 text-xs text-emerald-300"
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
