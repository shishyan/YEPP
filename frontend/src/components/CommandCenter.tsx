import React, { useMemo, useState } from "react";
import {
  Activity,
  Compass,
  Film,
  Flame,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Tv,
} from "lucide-react";
import {
  CREATOR_ARCHETYPES,
  type CreatorArchetype,
  type StudioTab,
} from "../types";
import { PageHeroCard } from "./PageHeroCard";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface CommandCenterProps {
  archetype: CreatorArchetype;
  onNavigateTab: (tab: StudioTab, section?: string) => void;
  onRemixToVideo: (topic: string) => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

interface NichePoint {
  niche: string;
  saturation: number;
  rpm: number;
  monthlyViewsM: number;
  yppSafety: number;
  bestFormat: string;
  sampleTopic: string;
}

const NICHE_POINTS: NichePoint[] = [
  { niche: "Money & Finance", saturation: 72, rpm: 14.5, monthlyViewsM: 18.2, yppSafety: 93, bestFormat: "On-Camera / Paper 2D", sampleTopic: "Why $100K Feels Broke in 2026" },
  { niche: "Business Case Studies", saturation: 48, rpm: 13.8, monthlyViewsM: 11.4, yppSafety: 96, bestFormat: "Whiteboard / Essay", sampleTopic: "How a 4-Person Team Beat a $2B Giant" },
  { niche: "AI & Tech Workflows", saturation: 58, rpm: 12.2, monthlyViewsM: 16.8, yppSafety: 95, bestFormat: "Slate Blueprint", sampleTopic: "Replacing 5 SaaS Subscriptions with Local MCP" },
  { niche: "Health & Longevity", saturation: 63, rpm: 10.4, monthlyViewsM: 12.1, yppSafety: 91, bestFormat: "3D Diorama", sampleTopic: "What Happens After 16 Hours of Metabolic Reset" },
  { niche: "Tech & Shopping Reviews", saturation: 52, rpm: 11.8, monthlyViewsM: 15.1, yppSafety: 95, bestFormat: "Hands-On + Affiliate", sampleTopic: "The $49 Desk Upgrade Outperforming $300 Gear" },
  { niche: "Video Podcasts", saturation: 36, rpm: 9.4, monthlyViewsM: 13.7, yppSafety: 94, bestFormat: "2-Host + 3-Min Shorts", sampleTopic: "Two Founders Debate Solo AI Economics" },
  { niche: "Psychology & Mind", saturation: 66, rpm: 8.6, monthlyViewsM: 15.9, yppSafety: 92, bestFormat: "Visual Essay", sampleTopic: "The Dopamine Loop Hijacking High Achievers" },
  { niche: "Stoic Philosophy", saturation: 78, rpm: 7.4, monthlyViewsM: 13.2, yppSafety: 86, bestFormat: "Cinematic Noir", sampleTopic: "The 4-Sentence Morning Filter Marcus Used" },
  { niche: "Gaming & Live Streams", saturation: 79, rpm: 6.2, monthlyViewsM: 22.5, yppSafety: 89, bestFormat: "Vertical Live (Jewels)", sampleTopic: "No-Damage Speedrun Strategy Explained" },
  { niche: "Space & Deep Science", saturation: 41, rpm: 6.9, monthlyViewsM: 21.4, yppSafety: 97, bestFormat: "3D Diorama", sampleTopic: "What JWST Detected Beyond the Redshift Wall" },
  { niche: "Devotional & Music", saturation: 55, rpm: 5.4, monthlyViewsM: 24.8, yppSafety: 92, bestFormat: "16:9 Lyrical Film", sampleTopic: "Ancient Temple Hymns with Kinetic Lyrics" },
  { niche: "Vlogs & Communities", saturation: 68, rpm: 7.8, monthlyViewsM: 17.3, yppSafety: 94, bestFormat: "Vlog + Hype", sampleTopic: "30 Days Building a Creator Business From Scratch" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CC_SECTIONS: FlowSection[] = [
  { id: "gates", label: "YPP Tiers & Revenue Rails", badge: "2027 Ready" },
  { id: "charts", label: "Forecast & Niche Quadrant" },
  { id: "simulator", label: "Runway & Anti-Farm Simulator" },
];

export const CommandCenter: React.FC<CommandCenterProps> = ({
  archetype,
  onNavigateTab,
  onRemixToVideo,
  activeSection,
  onSectionChange,
}) => {
  const [localSection, setLocalSection] = useState<string>("gates");
  const section = activeSection ?? localSection;
  const setSection = (next: string) => {
    setLocalSection(next);
    onSectionChange?.(next);
  };
  const [scenario, setScenario] = useState<"conservative" | "baseline" | "breakout">("baseline");
  const [hoverMonthIdx, setHoverMonthIdx] = useState<number | null>(null);
  const [selectedNiche, setSelectedNiche] = useState<NichePoint>(NICHE_POINTS[2]);

  // YPP Dual-Gate & Feb 2027 Toggle
  const [thresholdMode, setThresholdMode] = useState<"current" | "y2027">("current");
  const [curSubs, setCurSubs] = useState<number>(840);
  const [curWatchHours, setCurWatchHours] = useState<number>(3250);
  const [curShortsViewsM, setCurShortsViewsM] = useState<number>(3.8);

  // Existential Runway Simulator sliders
  const [uploadsPerDay, setUploadsPerDay] = useState<number>(1.5);
  const [avgViewsPerVid, setAvgViewsPerVid] = useState<number>(28000);
  const [simRpm, setSimRpm] = useState<number>(11.5);
  const [productConvPct, setProductConvPct] = useState<number>(0.45);

  const activeArchetype =
    CREATOR_ARCHETYPES.find((a) => a.id === archetype) ?? CREATOR_ARCHETYPES[0];

  const targetHours = thresholdMode === "y2027" ? 8000 : 4000;
  const targetShortsM = thresholdMode === "y2027" ? 20 : 10;

  const fanFundingUnlocked = curSubs >= 500 && (curWatchHours >= 3000 || curShortsViewsM >= 3);
  const fullYppUnlocked = curSubs >= 1000 && (curWatchHours >= targetHours || curShortsViewsM >= targetShortsM);

  const revenueCurve = useMemo(() => {
    const mult = scenario === "conservative" ? 0.65 : scenario === "breakout" ? 1.75 : 1.0;
    return MONTHS.map((month, i) => {
      const growth = Math.pow(1.15, i) * mult;
      const adSense = Math.round(1050 * growth);
      const shoppingFan = Math.round(520 * Math.pow(1.19, i) * mult);
      const digitalProducts = Math.round(720 * Math.pow(1.23, i) * mult);
      return {
        month,
        adSense,
        shoppingFan,
        digitalProducts,
        total: adSense + shoppingFan + digitalProducts,
      };
    });
  }, [scenario]);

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
      const yShop = padY + ih - ((p.adSense + p.shoppingFan) / maxTotal) * ih;
      const yTotal = padY + ih - (p.total / maxTotal) * ih;
      return { ...p, x, yAd, yShop, yTotal };
    });

    const baseLineY = padY + ih;
    const adPath =
      pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yAd.toFixed(1)}`).join(" ") +
      ` L ${pts[pts.length - 1].x.toFixed(1)} ${baseLineY} L ${pts[0].x.toFixed(1)} ${baseLineY} Z`;

    const shopAreaPath =
      pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yShop.toFixed(1)}`).join(" ") +
      " " +
      [...pts]
        .reverse()
        .map((p) => `L ${p.x.toFixed(1)} ${p.yAd.toFixed(1)}`)
        .join(" ") +
      " Z";

    const totalAreaPath =
      pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yTotal.toFixed(1)}`).join(" ") +
      " " +
      [...pts]
        .reverse()
        .map((p) => `L ${p.x.toFixed(1)} ${p.yShop.toFixed(1)}`)
        .join(" ") +
      " Z";

    const totalLinePath = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yTotal.toFixed(1)}`)
      .join(" ");

    return { w, h, padX, padY, iw, ih, maxTotal, pts, adPath, shopAreaPath, totalAreaPath, totalLinePath };
  }, [revenueCurve]);

  const simProjection = useMemo(() => {
    const antiFarmPenalty = uploadsPerDay > 2 ? 0.35 : 1.0;
    const monthlyUploads = uploadsPerDay * 30;
    const monthlyViews = monthlyUploads * avgViewsPerVid * antiFarmPenalty;
    const monthlyAd = (monthlyViews / 1000) * simRpm;
    const monthlyShop = monthlyViews * 0.0022 * 18;
    const monthlyProd = monthlyViews * (productConvPct / 100) * 29;
    const monthlyTotal = Math.round(monthlyAd + monthlyShop + monthlyProd);

    const points = Array.from({ length: 12 }, (_, m) => {
      const monthNum = (m + 1) * 2;
      const comp = Math.pow(1.06, m) * antiFarmPenalty;
      const ad = Math.round(monthlyAd * comp);
      const shop = Math.round(monthlyShop * comp * Math.pow(1.02, m));
      const prod = Math.round(monthlyProd * comp * Math.pow(1.03, m));
      return { label: `M${monthNum}`, ad, shop, prod, val: ad + shop + prod };
    });
    const maxVal = Math.max(1000, ...points.map((p) => p.val));
    return {
      monthlyTotal,
      monthlyAd: Math.round(monthlyAd),
      monthlyShop: Math.round(monthlyShop),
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
      <PageHeroCard
        accent="emerald_indigo"
        badge="EXECUTIVE ANALYTICS · 2027 READY"
        title={`Command Center · ${activeArchetype.label}`}
        subtitle="Track Tier 1 & Tier 2 YPP thresholds, 2027 8,000h readiness, niche RPM quadrants, and anti-farm runway compounding."
        icon={TrendingUp}
        metrics={[
          { label: "Safety Index", value: "91.4 / 100" },
          { label: "Profile", value: activeArchetype.shortLabel },
        ]}
        rightSlot={
          <div className="flex gap-2">
            <button type="button" onClick={() => onNavigateTab("ytlens")} className="studio-btn-secondary px-3 py-1.5 text-xs">
              <Tv className="h-3.5 w-3.5 text-teal-600" />
              Policy Critique
            </button>
            <button type="button" onClick={() => onNavigateTab("video")} className="studio-btn-secondary px-3 py-1.5 text-xs">
              <Film className="h-3.5 w-3.5 text-indigo-600" />
              Create Video
            </button>
          </div>
        }
      />

      <SectionFlowBar sections={CC_SECTIONS} activeId={section} onChange={setSection} />

      {/* SECTION 1: YPP TIERS & MULTI-RAIL REVENUE */}
      {section === "gates" && (
        <div className="space-y-6">
          <TriColorKpiStrip
            items={[
              {
                label: "Channel Safety Index",
                value: "91.4 / 100",
                sub: "Inauthentic & Reused Safe",
                color: "teal",
                pct: 91,
              },
              {
                label: "Month-12 Forecast",
                value: `$${areaChart.pts[areaChart.pts.length - 1].total.toLocaleString()}`,
                sub: "AdSense + Shopping + Products",
                color: "indigo",
                pct: 84,
              },
              {
                label: "Active Monetization Rails",
                value: `${activeArchetype.monetizationRails.length} Rails`,
                sub: activeArchetype.monetizationRails.join(" · "),
                color: "amber",
                pct: Math.min(100, activeArchetype.monetizationRails.length * 18),
              },
              {
                label: "Autopilot Cadence Cap",
                value: "≤ 2/day",
                sub: "24h Human Review Buffer",
                color: "sky",
                pct: 75,
              },
            ]}
          />

          <div className="studio-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  YPP Dual-Gate &amp; Feb 2027 Threshold Tracker
                </h2>
                <p className="text-xs text-slate-500">
                  Shorts views never count toward the public Long-Form watch-hour gate. Toggle 2027 doubled entry requirements below.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-300/70 bg-white/[0.16] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setThresholdMode("current")}
                    className={`rounded-md border px-2.5 py-1 font-semibold transition ${
                      thresholdMode === "current"
                        ? "border-teal-600/60 bg-teal-500/[0.12] text-teal-900"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Current (4Kh / 10M)
                  </button>
                  <button
                    type="button"
                    onClick={() => setThresholdMode("y2027")}
                    className={`rounded-md border px-2.5 py-1 font-semibold transition ${
                      thresholdMode === "y2027"
                        ? "border-amber-600/60 bg-amber-500/[0.12] text-amber-900"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Feb 2027 Bar (8Kh / 20M)
                  </button>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${fanFundingUnlocked ? "border-teal-600/45 bg-teal-500/[0.08] text-teal-900" : "border-slate-300/70 bg-white/[0.14] text-slate-600"}`}>
                  Tier 1 (500): {fanFundingUnlocked ? "UNLOCKED" : "IN PROGRESS"}
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${fullYppUnlocked ? "border-teal-600/45 bg-teal-500/[0.08] text-teal-900" : "border-amber-600/45 bg-amber-500/[0.08] text-amber-900"}`}>
                  Tier 2 AdSense: {fullYppUnlocked ? "ELIGIBLE" : "BUILDING"}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="studio-subcard border-teal-200/80 p-3.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-700">Subscribers</span>
                  <span className="font-mono text-teal-700">{curSubs.toLocaleString()} / 1,000</span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-teal-100/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, (curSubs / 1000) * 100)}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={2000}
                  step={20}
                  value={curSubs}
                  onChange={(e) => setCurSubs(Number(e.target.value))}
                  className="mt-2 w-full accent-teal-600"
                />
              </div>

              <div className="studio-subcard border-indigo-200/80 p-3.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-700">Long-Form Watch Hours (365d)</span>
                  <span className="font-mono text-indigo-700">
                    {curWatchHours.toLocaleString()} / {targetHours.toLocaleString()}h
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-indigo-100/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                    style={{ width: `${Math.min(100, (curWatchHours / targetHours) * 100)}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={10000}
                  step={100}
                  value={curWatchHours}
                  onChange={(e) => setCurWatchHours(Number(e.target.value))}
                  className="mt-2 w-full accent-indigo-600"
                />
              </div>

              <div className="studio-subcard border-amber-200/80 p-3.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-700">Public Shorts Views (90d)</span>
                  <span className="font-mono text-amber-700">
                    {curShortsViewsM.toFixed(1)}M / {targetShortsM}.0M
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-amber-100/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all"
                    style={{ width: `${Math.min(100, (curShortsViewsM / targetShortsM) * 100)}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.5}
                  value={curShortsViewsM}
                  onChange={(e) => setCurShortsViewsM(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: FORECAST & NICHE QUADRANT */}
      {section === "charts" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="studio-card p-5 xl:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <TrendingUp className="h-4 w-4 text-teal-600" />
                  12-Month Dual-Engine Revenue Forecast
                </h2>
                <p className="text-xs text-slate-500">
                  AdSense vs. Owned Shopping &amp; Digital Product Funnels
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-300/70 bg-white/[0.16] p-0.5 text-[11px]">
                {(["conservative", "baseline", "breakout"] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setScenario(sc)}
                    className={`rounded-md border px-2.5 py-1 font-semibold capitalize transition ${
                      scenario === sc
                        ? "border-teal-600/60 bg-teal-500/[0.12] text-teal-900"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 studio-subcard px-3.5 py-2 text-xs">
              <span className="font-semibold text-slate-800">{activeHover.month} Breakdown:</span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-teal-700">
                  <span className="h-2 w-2 rounded-full bg-teal-600" />
                  AdSense: <strong>${activeHover.adSense.toLocaleString()}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-indigo-700">
                  <span className="h-2 w-2 rounded-full bg-indigo-600" />
                  Shopping &amp; Fan: <strong>${activeHover.shoppingFan.toLocaleString()}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Products: <strong>${activeHover.digitalProducts.toLocaleString()}</strong>
                </span>
                <span className="text-slate-900">Total: <strong>${activeHover.total.toLocaleString()}/mo</strong></span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${areaChart.w} ${areaChart.h}`}
              className="mt-3 w-full overflow-visible"
              onMouseLeave={() => setHoverMonthIdx(null)}
            >
              <defs>
                <linearGradient id="yeppAdGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity="0.08" />
                </linearGradient>
                <linearGradient id="yeppShopGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.14" />
                </linearGradient>
                <linearGradient id="yeppProdGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.58" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.16" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((t) => {
                const y = areaChart.padY + areaChart.ih * (1 - t);
                return (
                  <g key={t}>
                    <line x1={areaChart.padX} y1={y} x2={areaChart.w - areaChart.padX} y2={y} stroke="#e2e8f0" strokeDasharray="3 4" />
                    <text x={4} y={y + 3} fill="#64748b" fontSize="10">${Math.round((areaChart.maxTotal * t) / 1000)}k</text>
                  </g>
                );
              })}
              <path d={areaChart.adPath} fill="url(#yeppAdGrad)" />
              <path d={areaChart.shopAreaPath} fill="url(#yeppShopGrad)" />
              <path d={areaChart.totalAreaPath} fill="url(#yeppProdGrad)" />
              <path d={areaChart.totalLinePath} fill="none" stroke="#d97706" strokeWidth="2.5" />
              {areaChart.pts.map((p, idx) => (
                <g key={p.month} onMouseEnter={() => setHoverMonthIdx(idx)} className="cursor-pointer">
                  <text x={p.x} y={areaChart.h - 4} textAnchor="middle" fill="#64748b" fontSize="10">{p.month}</text>
                  <circle cx={p.x} cy={p.yTotal} r={hoverMonthIdx === idx ? 5.5 : 3.5} fill="#d97706" stroke="#ffffff" strokeWidth="1.5" />
                  <circle cx={p.x} cy={p.yShop} r={2.5} fill="#4f46e5" stroke="#ffffff" strokeWidth="1" />
                  <circle cx={p.x} cy={p.yAd} r={2.5} fill="#0d9488" stroke="#ffffff" strokeWidth="1" />
                  <rect x={p.x - 18} y={areaChart.padY} width={36} height={areaChart.ih} fill="transparent" />
                </g>
              ))}
            </svg>
          </div>

          <div className="studio-card p-5 xl:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Compass className="h-4 w-4 text-amber-600" />
                  12-Niche Opportunity Bubble Quadrant
                </h2>
                <p className="text-xs text-slate-500">Top-Left = Low Saturation + High RPM · Click any bubble</p>
              </div>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-700">Interactive Map</span>
            </div>

            <svg viewBox="0 0 640 230" className="mt-3 w-full">
              <rect x="44" y="14" width="576" height="186" rx="10" fill="rgba(255,255,255,0.18)" stroke="rgba(148,163,184,0.45)" />
              <line x1="332" y1="14" x2="332" y2="200" stroke="#cbd5e1" strokeDasharray="4 4" />
              <line x1="44" y1="107" x2="620" y2="107" stroke="#cbd5e1" strokeDasharray="4 4" />
              <text x="54" y="30" fill="#0f766e" fontSize="10" fontWeight="700">BLUE OCEAN HIGH RPM</text>
              <text x="515" y="30" fill="#b45309" fontSize="10" fontWeight="700">COMPETITIVE HIGH RPM</text>

              {NICHE_POINTS.map((n) => {
                const cx = 44 + ((n.saturation - 15) / 78) * 576;
                const cy = 200 - ((n.rpm - 3) / 13) * 186;
                const r = Math.max(8, Math.min(20, n.monthlyViewsM * 0.78));
                const selected = selectedNiche.niche === n.niche;
                const color = n.yppSafety >= 93 ? "#0d9488" : n.yppSafety >= 88 ? "#4f46e5" : "#d97706";
                return (
                  <g key={n.niche} onClick={() => setSelectedNiche(n)} className="cursor-pointer">
                    <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity={selected ? 0.85 : 0.38} stroke={selected ? "#0f172a" : color} strokeWidth={selected ? 2.5 : 1.5} />
                    <text x={cx} y={cy - r - 4} textAnchor="middle" fill={selected ? "#0f172a" : "#475569"} fontSize="9" fontWeight={selected ? "700" : "500"}>
                      {n.niche.split("&")[0].trim()}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 studio-subcard flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">{selectedNiche.niche}</span>
                  <span className="rounded border border-teal-600/35 bg-white/[0.18] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-800">${selectedNiche.rpm.toFixed(2)} RPM</span>
                  <span className="rounded border border-indigo-500/35 bg-white/[0.18] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-800">YPP Safety {selectedNiche.yppSafety}/100</span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-600">
                  Best Format: {selectedNiche.bestFormat} · &ldquo;{selectedNiche.sampleTopic}&rdquo;
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => onRemixToVideo(selectedNiche.sampleTopic)} className="studio-btn-secondary px-3 py-1.5 text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                  Build Video
                </button>
                <button type="button" onClick={() => onNavigateTab("research")} className="studio-btn-secondary px-3 py-1.5 text-xs">
                  <Flame className="h-3.5 w-3.5 text-amber-600" />
                  Outliers
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: RUNWAY & ANTI-FARM SIMULATOR */}
      {section === "simulator" && (
        <div className="studio-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Activity className="h-4 w-4 text-teal-600" />
                Existential Runway &amp; Anti-Farm YPP Simulator
              </h2>
              <p className="text-xs text-slate-500">
                Stress-test upload cadence against YouTube&apos;s anti-farm ceiling (&le;2/day) and Shopping/Product conversion leverage.
              </p>
            </div>
            {simProjection.yppPenaltyActive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                <ShieldAlert className="h-4 w-4" />
                ANTI-FARM RISK: &gt;2 uploads/day throttles reach (-65%)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                YPP-SAFE CADENCE (&le;2/day)
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
              <div className="studio-subcard p-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700">Uploads / Day</span>
                  <span className={`font-mono font-bold ${simProjection.yppPenaltyActive ? "text-rose-700" : "text-teal-700"}`}>
                    {uploadsPerDay.toFixed(1)}/day
                  </span>
                </div>
                <input type="range" min={0.5} max={4.0} step={0.5} value={uploadsPerDay} onChange={(e) => setUploadsPerDay(Number(e.target.value))} className="mt-2 w-full accent-teal-600" />
              </div>

              <div className="studio-subcard p-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700">Avg Views / Video</span>
                  <span className="font-mono font-bold text-indigo-700">{(avgViewsPerVid / 1000).toFixed(0)}K</span>
                </div>
                <input type="range" min={5000} max={120000} step={5000} value={avgViewsPerVid} onChange={(e) => setAvgViewsPerVid(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
              </div>

              <div className="studio-subcard p-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700">Niche RPM</span>
                  <span className="font-mono font-bold text-amber-700">${simRpm.toFixed(1)}</span>
                </div>
                <input type="range" min={3} max={18} step={0.5} value={simRpm} onChange={(e) => setSimRpm(Number(e.target.value))} className="mt-2 w-full accent-amber-500" />
              </div>

              <div className="studio-subcard p-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700">Offer / Affiliate Conv.</span>
                  <span className="font-mono font-bold text-teal-700">{productConvPct.toFixed(2)}%</span>
                </div>
                <input type="range" min={0.1} max={1.5} step={0.05} value={productConvPct} onChange={(e) => setProductConvPct(Number(e.target.value))} className="mt-2 w-full accent-teal-600" />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-teal-600/35 bg-teal-500/[0.08] p-3 sm:col-span-2">
                <div>
                  <p className="text-[11px] font-medium text-teal-800">Simulated Blended Monthly</p>
                  <p className="text-xl font-extrabold text-slate-900">${simProjection.monthlyTotal.toLocaleString()}/mo</p>
                </div>
                <div className="text-right text-xs font-semibold space-y-0.5">
                  <p className="text-teal-700">AdSense: ${simProjection.monthlyAd.toLocaleString()}</p>
                  <p className="text-indigo-700">Shopping: ${simProjection.monthlyShop.toLocaleString()}</p>
                  <p className="text-amber-700">Offers: ${simProjection.monthlyProd.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between studio-subcard p-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800">24-Month 3-Rail Compounding Curve</span>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-teal-700"><span className="h-2 w-2 rounded-sm bg-teal-600" />Ad</span>
                  <span className="inline-flex items-center gap-1 text-indigo-700"><span className="h-2 w-2 rounded-sm bg-indigo-600" />Shop</span>
                  <span className="inline-flex items-center gap-1 text-amber-700"><span className="h-2 w-2 rounded-sm bg-amber-500" />Offer</span>
                  <span className="font-mono font-bold text-indigo-700">${simProjection.annualRunRate.toLocaleString()}/yr</span>
                </div>
              </div>
              <div className="mt-3 flex h-36 items-end gap-2">
                {simProjection.points.map((pt) => {
                  const totalH = Math.max(12, Math.round((pt.val / simProjection.maxVal) * 100));
                  const adRatio = pt.val > 0 ? Math.round((pt.ad / pt.val) * 100) : 50;
                  const shopRatio = pt.val > 0 ? Math.round((pt.shop / pt.val) * 100) : 20;
                  const prodRatio = Math.max(0, 100 - adRatio - shopRatio);
                  return (
                    <div key={pt.label} className="group flex flex-1 flex-col items-center gap-1">
                      <span className="text-[9px] font-mono text-slate-600 opacity-0 transition group-hover:opacity-100">${Math.round(pt.val / 1000)}k</span>
                      <div className="flex h-24 w-full items-end">
                        {simProjection.yppPenaltyActive ? (
                          <div className="w-full rounded-t-md bg-gradient-to-t from-rose-600 to-rose-400 transition-all duration-300" style={{ height: `${totalH}%` }} />
                        ) : (
                          <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-md transition-all duration-300" style={{ height: `${totalH}%` }}>
                            <div className="w-full bg-teal-600" style={{ height: `${adRatio}%` }} />
                            <div className="w-full bg-indigo-600" style={{ height: `${shopRatio}%` }} />
                            <div className="w-full bg-amber-400" style={{ height: `${prodRatio}%` }} />
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500">{pt.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <SectionNavFooter sections={CC_SECTIONS} activeId={section} onChange={setSection} />
    </div>
  );
};
