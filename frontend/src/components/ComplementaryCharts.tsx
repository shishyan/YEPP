import React, { useState } from "react";
import type { CreatorArchetype } from "../types";

// ============================================================================
// CHART 1: 8-Archetype Multi-Rail Revenue & 2027 YPP Resilience Stack
// Teal (#0d9488) · Golden Amber (#f59e0b) · Warm Coral (#fb7185) · Indigo (#4f46e5)
// ============================================================================

interface ArchetypeStackRow {
  id: CreatorArchetype;
  label: string;
  adsense: number;
  shopping: number;
  liveFan: number;
  products: number;
  resilienceScore: number;
}

const ARCHETYPE_STACK_DATA: ArchetypeStackRow[] = [
  { id: "on_camera_educator", label: "On-Camera Educator", adsense: 42, shopping: 16, liveFan: 10, products: 30, resilienceScore: 98 },
  { id: "tech_shopping", label: "Tech & Shopping", adsense: 34, shopping: 42, liveFan: 6, products: 14, resilienceScore: 96 },
  { id: "video_podcast", label: "Video Podcast", adsense: 38, shopping: 22, liveFan: 18, products: 17, resilienceScore: 95 },
  { id: "faceless_explainer", label: "Faceless Essay Studio", adsense: 46, shopping: 12, liveFan: 6, products: 30, resilienceScore: 94 },
  { id: "vlog_lifestyle", label: "Vlog & Personal Brand", adsense: 34, shopping: 28, liveFan: 16, products: 14, resilienceScore: 92 },
  { id: "gaming_live", label: "Gaming & Live Streams", adsense: 28, shopping: 10, liveFan: 42, products: 10, resilienceScore: 90 },
  { id: "music_artist", label: "Music & Visual Artist", adsense: 36, shopping: 14, liveFan: 24, products: 18, resilienceScore: 92 },
  { id: "kids_family", label: "Kids & Family (COPPA)", adsense: 54, shopping: 8, liveFan: 4, products: 24, resilienceScore: 90 },
];

export const ArchetypeRevenueStackChart: React.FC<{
  activeArchetype: CreatorArchetype;
  onSelectArchetype: (a: CreatorArchetype) => void;
}> = ({ activeArchetype, onSelectArchetype }) => {
  const [hoverId, setHoverId] = useState<CreatorArchetype | null>(null);

  return (
    <div className="studio-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-700 ring-1 ring-teal-200">
            Chart 1 · Complementary Multi-Rail Mix
          </span>
          <h3 className="mt-1.5 text-sm font-extrabold text-slate-900">
            8-Channel Revenue Mix &amp; 2027 YPP Survival Index
          </h3>
          <p className="text-xs text-slate-500">
            Click any archetype bar to switch your active profile across YEPP!.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0d9488]" /> AdSense
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#f59e0b]" /> Shopping / Affiliates
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#fb7185]" /> Live Jewels / Fans
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4f46e5]" /> Own Products
          </span>
        </div>
      </div>

      <svg viewBox="0 0 860 330" className="mt-4 w-full">
        {ARCHETYPE_STACK_DATA.map((row, idx) => {
          const y = 14 + idx * 39;
          const isActive = row.id === activeArchetype || row.id === hoverId;
          const barStart = 205;
          const scale = 5.4;
          const wAd = row.adsense * scale;
          const wShop = row.shopping * scale;
          const wFan = row.liveFan * scale;
          const wProd = row.products * scale;

          return (
            <g
              key={row.id}
              onClick={() => onSelectArchetype(row.id)}
              onMouseEnter={() => setHoverId(row.id)}
              onMouseLeave={() => setHoverId(null)}
              className="cursor-pointer"
            >
              <rect
                x="4"
                y={y - 4}
                width="852"
                height="34"
                rx="10"
                fill={row.id === activeArchetype ? "#f0fdfa" : isActive ? "#f8fafc" : "transparent"}
                stroke={row.id === activeArchetype ? "#0d9488" : "transparent"}
                strokeWidth="1.5"
              />
              <text
                x="16"
                y={y + 17}
                fill={row.id === activeArchetype ? "#0f766e" : "#334155"}
                fontSize="12.5"
                fontWeight={row.id === activeArchetype ? "800" : "600"}
              >
                {row.label}
              </text>

              <rect x={barStart} y={y + 4} width={wAd} height="18" rx="4" fill="#0d9488" />
              <rect x={barStart + wAd + 2} y={y + 4} width={wShop} height="18" rx="4" fill="#f59e0b" />
              <rect x={barStart + wAd + wShop + 4} y={y + 4} width={wFan} height="18" rx="4" fill="#fb7185" />
              <rect x={barStart + wAd + wShop + wFan + 6} y={y + 4} width={wProd} height="18" rx="4" fill="#4f46e5" />

              <text x="772" y={y + 17} fill="#0f766e" fontSize="12.5" fontWeight="800">
                {row.resilienceScore}/100
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ============================================================================
// CHART 2: Test & Compare — Watch-Time Share vs Clickbait CTR
// Teal (#0d9488) vs Indigo (#4f46e5) vs Coral (#fb7185) + Amber (#f59e0b)
// ============================================================================

export const WatchTimeCompareChart: React.FC<{
  activeTitleLen: number;
  overlapPct: number;
}> = ({ activeTitleLen, overlapPct }) => {
  const fitBonus = activeTitleLen > 0 && activeTitleLen <= 58 && overlapPct <= 35 ? 3 : 0;
  const variants = [
    {
      name: "Variant A · Authentic Promise (Your Draft)",
      ctr: 7.4 + (fitBonus ? 0.5 : 0),
      watchShare: 46 + fitBonus,
      colorWatch: "#0d9488",
      colorCtr: "#f59e0b",
      badge: "WINNER",
    },
    {
      name: "Variant B · Clean Contrast Question",
      ctr: 6.8,
      watchShare: 33 - Math.round(fitBonus * 0.5),
      colorWatch: "#4f46e5",
      colorCtr: "#f59e0b",
      badge: "RUNNER-UP",
    },
    {
      name: "Variant C · Hype Clickbait (0:25 Abandon)",
      ctr: 9.2,
      watchShare: 21 - (fitBonus ? 1 : 0),
      colorWatch: "#fb7185",
      colorCtr: "#f97316",
      badge: "DROPS EARLY",
    },
  ];

  return (
    <div className="studio-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-700 ring-1 ring-rose-200">
            Chart 2 · Watch-Time Test &amp; Compare
          </span>
          <h3 className="mt-1.5 text-sm font-extrabold text-slate-900">
            Why Watch-Time Share Beats Empty Clickbait CTR
          </h3>
          <p className="text-xs text-slate-500">
            YouTube&apos;s Test &amp; Compare awards victory by Watch-Time Share (teal/indigo) rather than high bounce CTR (amber/coral).
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0d9488]" /> Watch-Time Share %
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#f59e0b]" /> Initial CTR %
          </span>
        </div>
      </div>

      <svg viewBox="0 0 720 215" className="mt-3 w-full">
        {variants.map((v, i) => {
          const y = 18 + i * 64;
          const watchW = v.watchShare * 6.4;
          const ctrW = v.ctr * 18;
          return (
            <g key={v.name}>
              <text x="12" y={y + 14} fill="#0f172a" fontSize="12.5" fontWeight="700">
                {v.name}
              </text>
              <text x="580" y={y + 14} fill={v.colorWatch} fontSize="11" fontWeight="800">
                {v.badge} · {v.watchShare}% Share
              </text>
              {/* Watch-time share bar */}
              <rect x="12" y={y + 22} width="350" height="12" rx="6" fill="#e2e8f0" />
              <rect x="12" y={y + 22} width={watchW} height="12" rx="6" fill={v.colorWatch} />
              {/* CTR bar */}
              <rect x="385" y={y + 22} width="220" height="12" rx="6" fill="#fef3c7" />
              <rect x="385" y={y + 22} width={ctrW} height="12" rx="6" fill={v.colorCtr} />
              <text x="615" y={y + 32} fill="#b45309" fontSize="11" fontWeight="700">
                {v.ctr.toFixed(1)}% CTR
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ============================================================================
// CHART 3: 90-Day Authentic Voice vs Copycat Compounding Ribbon
// ============================================================================

const TRAJECTORY_POINTS = [
  { day: "Day 1", auth: 14, single: 14, copy: 20, note: "Launch week: all three publish first 3 videos." },
  { day: "Day 15", auth: 30, single: 25, copy: 44, note: "Copycats spike briefly by cloning trending hooks." },
  { day: "Day 30", auth: 54, single: 39, copy: 56, note: "Authentic voice builds returning-viewer depth." },
  { day: "Day 45", auth: 76, single: 52, copy: 22, note: "Manual YPP Audit: Copycats hit July 2025 Inauthentic flag." },
  { day: "Day 60", auth: 89, single: 60, copy: 15, note: "Authentic multi-rail channel clears Tier 2 + 27-lang dubs." },
  { day: "Day 90", auth: 97, single: 66, copy: 12, note: "Authentic IP compounds across 4+ rails; AdSense-only stalls." },
];

export const OriginalityCompoundingChart: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState<number>(3);

  const w = 720;
  const h = 238;
  const padX = 56;
  const padY = 28;
  const iw = w - padX * 2;
  const ih = h - padY * 2;

  const coords = TRAJECTORY_POINTS.map((p, i) => {
    const x = padX + (i / (TRAJECTORY_POINTS.length - 1)) * iw;
    const yAuth = padY + ih - (p.auth / 100) * ih;
    const ySingle = padY + ih - (p.single / 100) * ih;
    const yCopy = padY + ih - (p.copy / 100) * ih;
    return { ...p, x, yAuth, ySingle, yCopy };
  });

  const authPath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.yAuth.toFixed(1)}`)
    .join(" ");
  const singlePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.ySingle.toFixed(1)}`)
    .join(" ");
  const copyPath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.yCopy.toFixed(1)}`)
    .join(" ");

  const sel = coords[activeIdx] ?? coords[3];

  return (
    <div className="studio-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-200">
            Chart 3 · Authentic Expression vs. Single-Rail vs. Copycat Cliff
          </span>
          <h3 className="mt-1.5 text-sm font-extrabold text-slate-900">
            90-Day Channel Trajectory: Multi-Rail Originality vs. Copy Trends
          </h3>
          <p className="text-xs text-slate-500">
            Click or hover any milestone below — time spent copying another creator stalls at Day 45 YPP review.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-teal-800">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0d9488]" /> Authentic Multi-Rail
          </span>
          <span className="inline-flex items-center gap-1.5 text-indigo-800">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4f46e5]" /> AdSense-Only Original
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-700">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" /> Trend-Copycat Cliff
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 w-full">
        {[25, 50, 75].map((pct) => {
          const y = padY + ih - (pct / 100) * ih;
          return (
            <line
              key={pct}
              x1={padX}
              y1={y}
              x2={w - padX}
              y2={y}
              stroke="#e2e8f0"
              strokeDasharray="4 4"
            />
          );
        })}

        {/* Day 45 YPP Review Vertical Marker */}
        <line
          x1={coords[3].x}
          y1={padY}
          x2={coords[3].x}
          y2={padY + ih}
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <text x={coords[3].x} y={padY - 8} textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="800">
          DAY 45 YPP MANUAL REVIEW
        </text>

        <path d={copyPath} fill="none" stroke="#f59e0b" strokeWidth="3.5" strokeDasharray="8 5" />
        <path d={singlePath} fill="none" stroke="#4f46e5" strokeWidth="3.5" strokeLinecap="round" />
        <path d={authPath} fill="none" stroke="#0d9488" strokeWidth="4.5" strokeLinecap="round" />

        {coords.map((c, idx) => (
          <g
            key={c.day}
            onMouseEnter={() => setActiveIdx(idx)}
            onClick={() => setActiveIdx(idx)}
            className="cursor-pointer"
          >
            <circle cx={c.x} cy={c.yCopy} r={activeIdx === idx ? 7 : 5} fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
            <circle cx={c.x} cy={c.ySingle} r={activeIdx === idx ? 7 : 5} fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
            <circle cx={c.x} cy={c.yAuth} r={activeIdx === idx ? 8 : 5.5} fill="#0d9488" stroke="#ffffff" strokeWidth="2" />
            <text
              x={c.x}
              y={h - 6}
              textAnchor="middle"
              fill={activeIdx === idx ? "#0f766e" : "#64748b"}
              fontSize="11"
              fontWeight={activeIdx === idx ? "800" : "600"}
            >
              {c.day}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-white/75 px-3.5 py-2 text-xs backdrop-blur-sm">
        <span className="font-bold text-slate-900">
          {sel.day}: <span className="font-normal text-slate-700">{sel.note}</span>
        </span>
        <span className="font-mono text-[11px] font-extrabold text-indigo-800">
          Multi-Rail {sel.auth}% · AdSense-Only {sel.single}% · Copycat {sel.copy}%
        </span>
      </div>
    </div>
  );
};
