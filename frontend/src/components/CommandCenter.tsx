import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  DollarSign,
  Film,
  Flame,
  Package,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { StudioTab } from "../types";

interface CommandCenterProps {
  onNavigateTab: (tab: StudioTab) => void;
  onRemixToVideo: (topic: string) => void;
}

interface NichePoint {
  niche: string;
  saturation: number; // 0-100
  rpm: number; // USD
  monthlyViewsM: number; // Millions
  yppSafety: number; // 0-100
  bestFormat: string;
  sampleTopic: string;
}

const NICHE_POINTS: NichePoint[] = [
  { niche: "Money & Finance", saturation: 72, rpm: 14.5, monthlyViewsM: 18.2, yppSafety: 93, bestFormat: "Paper Billions", sampleTopic: "Why $100K Feels Broke in 2026" },
  { niche: "Business Case Studies", saturation: 48, rpm: 13.8, monthlyViewsM: 11.4, yppSafety: 96, bestFormat: "Whiteboard", sampleTopic: "How a 4-Person Team Beat a $2B Giant" },
  { niche: "AI & Tech Workflows", saturation: 58, rpm: 12.2, monthlyViewsM: 16.8, yppSafety: 95, bestFormat: "Slate Blueprint", sampleTopic: "Replacing 5 SaaS Subscriptions with Local MCP" },
  { niche: "Health & Longevity", saturation: 63, rpm: 10.4, monthlyViewsM: 12.1, yppSafety: 91, bestFormat: "3D Diorama", sampleTopic: "What Happens After 16 Hours of Metabolic Reset" },
  { niche: "Whiteboard Explainers", saturation: 34, rpm: 9.2, monthlyViewsM: 14.5, yppSafety: 95, bestFormat: "Whiteboard", sampleTopic: "Game Theory Explained in 6 Minutes" },
  { niche: "Animated Podcasts", saturation: 29, rpm: 8.9, monthlyViewsM: 9.7, yppSafety: 93, bestFormat: "Animated Podcast", sampleTopic: "Two Builders Debate Solo AI Economics" },
  { niche: "Psychology & Mind", saturation: 66, rpm: 8.6, monthlyViewsM: 15.9, yppSafety: 92, bestFormat: "Paper Billions", sampleTopic: "The Dopamine Loop Hijacking High Achievers" },
  { niche: "Stoic Philosophy", saturation: 78, rpm: 7.4, monthlyViewsM: 13.2, yppSafety: 86, bestFormat: "Cinematic Noir", sampleTopic: "The 4-Sentence Morning Filter Marcus Used" },
  { niche: "True Crime & Mystery", saturation: 74, rpm: 7.1, monthlyViewsM: 19.6, yppSafety: 84, bestFormat: "Cinematic Noir", sampleTopic: "The Unexplained Radar Log From 2024" },
  { niche: "Space & Deep Science", saturation: 41, rpm: 6.9, monthlyViewsM: 21.4, yppSafety: 97, bestFormat: "3D Diorama", sampleTopic: "What JWST Detected Beyond the Redshift Wall" },
  { niche: "Ancient History", saturation: 55, rpm: 5.8, monthlyViewsM: 22.8, yppSafety: 90, bestFormat: "Cinematic Noir", sampleTopic: "Inside Alexandria's Final Week" },
  { niche: "Sleep & Meditation", saturation: 83, rpm: 4.1, monthlyViewsM: 24.0, yppSafety: 81, bestFormat: "Single Scene", sampleTopic: "Granite Temple Rain — 1 Hour Deep Focus" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const CommandCenter: React.FC<CommandCenterProps> = ({
  onNavigateTab,
  onRemixToVideo,
}) => {
  const [scenario, setScenario] = useState<"conservative" | "baseline" | "breakout">("baseline");
  const [hoverMonthIdx, setHoverMonthIdx] = useState<number | null>(null);
  const [selectedNiche, setSelectedNiche] = useState<NichePoint>(NICHE_POINTS[2]);

  // Existential Runway Simulator sliders
  const [uploadsPerDay, setUploadsPerDay] = useState<number>(1.5);
  const [avgViewsPerVid, setAvgViewsPerVid] = useState<number>(28000);
  const [simRpm, setSimRpm] = useState<number>(11.5);
  const [productConvPct, setProductConvPct] = useState<number>(0.45);

  const revenueCurve = useMemo(() => {
    const mult = scenario === "conservative" ? 0.65 : scenario === "breakout" ? 1.75 : 1.0;
    return MONTHS.map((month, i) => {
      const growth = Math.pow(1.16, i) * mult;
      const adSense = Math.round(1100 * growth);
      const digitalProducts = Math.round(850 * Math.pow(1.22, i) * mult);
      return { month, adSense, digitalProducts, total: adSense + digitalProducts };
    });
  }, [scenario]);

  // Stacked Area SVG Geometry
  const areaChart = useMemo(() => {
    const w = 680;
    const h = 230;
    const padX = 46;
    const padY = 24;
    const iw = w - padX * 2;
    const ih = h - padY * 2;
    const maxTotal = Math.max(1000, ...revenueCurve.map((p) => p.total)) * 1.08;

    const pts = revenueCurve.map((p, i) => {
      const x = padX + (i / (revenueCurve.length - 1)) * iw;
      const yAd = padY + ih - (p.adSense / maxTotal) * ih;
      const yTotal = padY + ih - (p.total / maxTotal) * ih;
      return { ...p, x, yAd, yTotal };
    });

    const baseLineY = padY + ih;
    const adPath =
      pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yAd.toFixed(1)}`).join(" ") +
      ` L ${pts[pts.length - 1].x.toFixed(1)} ${baseLineY} L ${pts[0].x.toFixed(1)} ${baseLineY} Z`;

    const totalAreaPath =
      pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yTotal.toFixed(1)}`).join(" ") +
      " " +
      [...pts]
        .reverse()
        .map((p, i) => `${i === 0 ? "L" : "L"} ${p.x.toFixed(1)} ${p.yAd.toFixed(1)}`)
        .join(" ") +
      " Z";

    const totalLinePath = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yTotal.toFixed(1)}`)
      .join(" ");

    return { w, h, padX, padY, iw, ih, maxTotal, pts, adPath, totalAreaPath, totalLinePath };
  }, [revenueCurve]);

  // Simulator 24-month compounding projection
  const simProjection = useMemo(() => {
    const antiFarmPenalty = uploadsPerDay > 2 ? 0.35 : 1.0; // >2/day risks YPP throttling / farm flag
    const monthlyUploads = uploadsPerDay * 30;
    const monthlyViews = monthlyUploads * avgViewsPerVid * antiFarmPenalty;
    const monthlyAd = (monthlyViews / 1000) * simRpm;
    const monthlyProd = monthlyViews * (productConvPct / 100) * 29;
    const monthlyTotal = Math.round(monthlyAd + monthlyProd);

    const points = Array.from({ length: 12 }, (_, m) => {
      const monthNum = (m + 1) * 2;
      const comp = Math.pow(1.06, m) * antiFarmPenalty;
      return {
        label: `M${monthNum}`,
        val: Math.round(monthlyTotal * comp),
      };
    });
    const maxVal = Math.max(1000, ...points.map((p) => p.val));
    return {
      monthlyTotal,
      monthlyAd: Math.round(monthlyAd),
      monthlyProd: Math.round(monthlyProd),
      annualRunRate: monthlyTotal * 12,
      yppPenaltyActive: uploadsPerDay > 2,
      points,
      maxVal,
    };
  }, [uploadsPerDay, avgViewsPerVid, simRpm, productConvPct]);

  const activeHover = hoverMonthIdx !== null ? areaChart.pts[hoverMonthIdx] : areaChart.pts[areaChart.pts.length - 1];

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-[#0f172a] to-amber-500/10 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              YEPP! v2.0 SURVIVAL OS
            </span>
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              Zero-CTA · Swap-Test Ready · Cloud L4
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
            Creator &amp; Existential YPP Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Real-time monetization telemetry, 12-niche opportunity mapping, and anti-farm runway simulation — built to outperform Digital Maker AI while keeping channels 100% YPP-safe.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigateTab("video")} className="studio-btn-primary">
            <Film className="h-4 w-4" />
            Create Video
          </button>
          <button type="button" onClick={() => onNavigateTab("auditor")} className="studio-btn-amber">
            <ShieldCheck className="h-4 w-4" />
            Audit Channel
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="studio-card p-4">
          <p className="text-xs text-slate-400">Network YPP Index</p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-emerald-400">91.4</span>
            <span className="text-xs text-slate-500">/ 100</span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-300">Low Risk · YPP-Ready</p>
        </div>
        <div className="studio-card p-4">
          <p className="text-xs text-slate-400">Month-12 Projection</p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            ${areaChart.pts[areaChart.pts.length - 1].total.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-amber-300">AdSense + Digital Products</p>
        </div>
        <div className="studio-card p-4">
          <p className="text-xs text-slate-400">Tracked Niches</p>
          <p className="mt-1 text-2xl font-extrabold text-sky-400">12 / 42+</p>
          <p className="mt-1 text-[11px] text-slate-400">Live RPM &amp; Saturation Map</p>
        </div>
        <div className="studio-card p-4">
          <p className="text-xs text-slate-400">Autopilot Guard</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-400">&le; 2/day</p>
          <p className="mt-1 text-[11px] text-slate-400">24h Human Review Buffer</p>
        </div>
        <div className="studio-card col-span-2 p-4 lg:col-span-1">
          <p className="text-xs text-slate-400">Zero-CTA Purity</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-400">100%</p>
          <p className="mt-1 text-[11px] text-slate-400">Auto-Scrubbed Scripts</p>
        </div>
      </div>

      {/* Main Charts Row: Stacked Revenue Area + 12-Niche Bubble Quadrant */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Chart 1: 12-Month Dual-Engine Stacked Area Revenue Chart */}
        <div className="studio-card p-5 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                12-Month Dual-Engine Revenue Forecast
              </h2>
              <p className="text-xs text-slate-400">
                Stacked YouTube AdSense vs. Owned Digital Product Funnels
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-800 bg-[#020617] p-0.5 text-[11px]">
              {(["conservative", "baseline", "breakout"] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScenario(sc)}
                  className={`rounded-md px-2.5 py-1 font-semibold capitalize transition ${
                    scenario === sc
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#020617]/70 px-3.5 py-2 text-xs">
            <span className="font-semibold text-slate-200">{activeHover.month} Breakdown:</span>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-emerald-400">
                AdSense: <strong>${activeHover.adSense.toLocaleString()}</strong>
              </span>
              <span className="text-amber-400">
                Products: <strong>${activeHover.digitalProducts.toLocaleString()}</strong>
              </span>
              <span className="text-white">
                Total: <strong>${activeHover.total.toLocaleString()}/mo</strong>
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${areaChart.w} ${areaChart.h}`}
            className="mt-3 w-full overflow-visible"
            onMouseLeave={() => setHoverMonthIdx(null)}
          >
            <defs>
              <linearGradient id="yeppAdGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.08" />
              </linearGradient>
              <linearGradient id="yeppProdGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.15" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75, 1].map((t) => {
              const y = areaChart.padY + areaChart.ih * (1 - t);
              return (
                <g key={t}>
                  <line
                    x1={areaChart.padX}
                    y1={y}
                    x2={areaChart.w - areaChart.padX}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray="3 4"
                  />
                  <text x={4} y={y + 3} fill="#64748b" fontSize="10">
                    ${Math.round((areaChart.maxTotal * t) / 1000)}k
                  </text>
                </g>
              );
            })}

            <path d={areaChart.adPath} fill="url(#yeppAdGrad)" />
            <path d={areaChart.totalAreaPath} fill="url(#yeppProdGrad)" />
            <path d={areaChart.totalLinePath} fill="none" stroke="#f59e0b" strokeWidth="2.5" />

            {areaChart.pts.map((p, idx) => (
              <g key={p.month} onMouseEnter={() => setHoverMonthIdx(idx)} className="cursor-pointer">
                <text x={p.x} y={areaChart.h - 4} textAnchor="middle" fill="#64748b" fontSize="10">
                  {p.month}
                </text>
                <circle
                  cx={p.x}
                  cy={p.yTotal}
                  r={hoverMonthIdx === idx ? 5.5 : 3}
                  fill="#f59e0b"
                  stroke="#020617"
                  strokeWidth="1.5"
                />
                <rect x={p.x - 18} y={areaChart.padY} width={36} height={areaChart.ih} fill="transparent" />
              </g>
            ))}
          </svg>
        </div>

        {/* Chart 2: 12-Niche Opportunity Bubble Quadrant */}
        <div className="studio-card p-5 xl:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Compass className="h-4 w-4 text-amber-400" />
                12-Niche Opportunity Bubble Quadrant
              </h2>
              <p className="text-xs text-slate-400">
                Top-Left = Low Saturation + High RPM Goldmine · Click any bubble to inspect
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              Interactive Map
            </span>
          </div>

          <svg viewBox="0 0 640 230" className="mt-3 w-full">
            {/* Quadrant Grid */}
            <rect x="44" y="14" width="576" height="186" rx="10" fill="#020617" stroke="#1e293b" />
            <line x1="332" y1="14" x2="332" y2="200" stroke="#334155" strokeDasharray="4 4" />
            <line x1="44" y1="107" x2="620" y2="107" stroke="#334155" strokeDasharray="4 4" />

            <text x="54" y="30" fill="#10b981" fontSize="10" fontWeight="700">
              BLUE OCEAN HIGH RPM
            </text>
            <text x="515" y="30" fill="#f59e0b" fontSize="10" fontWeight="700">
              COMPETITIVE HIGH RPM
            </text>
            <text x="54" y="192" fill="#64748b" fontSize="9">
              Lower Saturation (20%)
            </text>
            <text x="515" y="192" fill="#64748b" fontSize="9">
              High Saturation (90%)
            </text>

            {NICHE_POINTS.map((n) => {
              const cx = 44 + ((n.saturation - 15) / 78) * 576;
              const cy = 200 - ((n.rpm - 3) / 13) * 186;
              const r = Math.max(8, Math.min(20, n.monthlyViewsM * 0.78));
              const selected = selectedNiche.niche === n.niche;
              const color = n.yppSafety >= 93 ? "#10b981" : n.yppSafety >= 88 ? "#38bdf8" : "#f59e0b";
              return (
                <g key={n.niche} onClick={() => setSelectedNiche(n)} className="cursor-pointer">
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={color}
                    fillOpacity={selected ? 0.85 : 0.4}
                    stroke={selected ? "#ffffff" : color}
                    strokeWidth={selected ? 2.5 : 1.5}
                  />
                  <text
                    x={cx}
                    y={cy - r - 4}
                    textAnchor="middle"
                    fill={selected ? "#ffffff" : "#cbd5e1"}
                    fontSize="9"
                    fontWeight={selected ? "700" : "500"}
                  >
                    {n.niche.split("&")[0].trim()}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Selected Niche Action Strip */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#020617]/80 p-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-white">{selectedNiche.niche}</span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                  ${selectedNiche.rpm.toFixed(2)} RPM
                </span>
                <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                  YPP Safety {selectedNiche.yppSafety}/100
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                Best Format: {selectedNiche.bestFormat} · Winning Hook: &ldquo;{selectedNiche.sampleTopic}&rdquo;
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onRemixToVideo(selectedNiche.sampleTopic)}
                className="studio-btn-primary px-3 py-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Build Video
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("research")}
                className="studio-btn-secondary px-3 py-1.5 text-xs"
              >
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                Outliers
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Chart 3: Interactive 24-Month Existential Runway & Anti-Farm Simulator */}
      <div className="studio-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Activity className="h-4 w-4 text-emerald-400" />
              Existential Runway &amp; Anti-Farm YPP Simulator
            </h2>
            <p className="text-xs text-slate-400">
              Stress-test upload cadence against YouTube&apos;s anti-farm ceiling (`&le;2/day`) and digital product conversion leverage.
            </p>
          </div>
          {simProjection.yppPenaltyActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
              <ShieldAlert className="h-4 w-4" />
              ANTI-FARM RISK: &gt;2 uploads/day throttles reach (-65%)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              YPP-SAFE CADENCE (&le;2/day)
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
            <div className="rounded-xl border border-slate-800 bg-[#020617]/70 p-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Uploads / Day</span>
                <span className={`font-mono font-bold ${simProjection.yppPenaltyActive ? "text-rose-400" : "text-emerald-400"}`}>
                  {uploadsPerDay.toFixed(1)}/day
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={4.0}
                step={0.5}
                value={uploadsPerDay}
                onChange={(e) => setUploadsPerDay(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-500"
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#020617]/70 p-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Avg Views / Video</span>
                <span className="font-mono font-bold text-sky-400">{(avgViewsPerVid / 1000).toFixed(0)}K</span>
              </div>
              <input
                type="range"
                min={5000}
                max={120000}
                step={5000}
                value={avgViewsPerVid}
                onChange={(e) => setAvgViewsPerVid(Number(e.target.value))}
                className="mt-2 w-full accent-sky-500"
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#020617]/70 p-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Niche RPM</span>
                <span className="font-mono font-bold text-amber-400">${simRpm.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={3}
                max={18}
                step={0.5}
                value={simRpm}
                onChange={(e) => setSimRpm(Number(e.target.value))}
                className="mt-2 w-full accent-amber-500"
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#020617]/70 p-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Digital Product Conv.</span>
                <span className="font-mono font-bold text-emerald-400">{productConvPct.toFixed(2)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.5}
                step={0.05}
                value={productConvPct}
                onChange={(e) => setProductConvPct(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-500"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 sm:col-span-2">
              <div>
                <p className="text-[11px] text-slate-300">Simulated Blended Monthly</p>
                <p className="text-xl font-extrabold text-white">
                  ${simProjection.monthlyTotal.toLocaleString()}/mo
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="text-emerald-300">AdSense: ${simProjection.monthlyAd.toLocaleString()}</p>
                <p className="text-amber-300">Products: ${simProjection.monthlyProd.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#020617]/70 p-4 lg:col-span-7">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">24-Month Compounding Curve</span>
              <span className="font-mono text-amber-300">
                Run Rate: ${simProjection.annualRunRate.toLocaleString()}/yr
              </span>
            </div>
            <div className="mt-3 flex h-36 items-end gap-2">
              {simProjection.points.map((pt) => {
                const hPct = Math.max(8, Math.round((pt.val / simProjection.maxVal) * 100));
                return (
                  <div key={pt.label} className="group flex flex-1 flex-col items-center gap-1">
                    <span className="text-[9px] font-mono text-slate-400 opacity-0 transition group-hover:opacity-100">
                      ${Math.round(pt.val / 1000)}k
                    </span>
                    <div className="flex h-24 w-full items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-300 ${
                          simProjection.yppPenaltyActive
                            ? "bg-gradient-to-t from-rose-600/80 to-rose-400"
                            : "bg-gradient-to-t from-emerald-600/80 to-amber-400"
                        }`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500">{pt.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Studio Jump + Digital Maker AI Superiority Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[
          { tab: "research" as StudioTab, title: "Outlier & Trend Radar", desc: "Spot 5x+ viral hooks & compare 3 trends simultaneously.", icon: Flame, color: "text-amber-400" },
          { tab: "coach" as StudioTab, title: "Executable AI Coach", desc: "Turn plain-English prompts into videos, audits, or products.", icon: Bot, color: "text-emerald-400" },
          { tab: "products" as StudioTab, title: "Funnel & Store Spy", desc: "Export eBooks, planners & inspect conversion waterfalls.", icon: DollarSign, color: "text-sky-400" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.tab}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="studio-card group flex items-center justify-between gap-3 p-4 text-left transition hover:border-emerald-500/40"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl border border-slate-800 bg-[#020617] p-2.5">
                  <Icon className={`h-5 w-5 ${card.color}`} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-100 group-hover:text-emerald-300">
                    {card.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{card.desc}</p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-emerald-300" />
            </button>
          );
        })}
      </div>

      {/* Parity & Advantage Summary */}
      <div className="studio-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Package className="h-4 w-4 text-emerald-400" />
            Why YEPP! Outperforms Digital Maker AI
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab("autopilot")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            Open Autopilot Queue
          </button>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "7-Dimension YPP Existential Risk Auditor (yt-dlp zero-quota)",
            "Strict Zero-CTA Auto-Scrubbing + Swap-Test Scene Diversity",
            "OpenReel v1.2.0 + Colab L4 Cloud GPU Render Export ($0 SaaS fees)",
            "Interactive Canvas + WebAudio Synth + 16:9 Thumbnail PNG Exporter",
          ].map((item) => (
            <div
              key={item}
              className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#020617]/70 p-3 text-xs text-slate-200"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
