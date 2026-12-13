import React from "react";
import type { StudioTab } from "../types";

interface PageBusinessBackdropProps {
  activeTab: StudioTab;
}

/**
 * Per-page offline-safe SVG architectural business backgrounds rendered at 30% opacity.
 * Content cards float above as crisp frosted overlays.
 */
export const PageBusinessBackdrop: React.FC<PageBusinessBackdropProps> = ({ activeTab }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
      style={{ opacity: 0.3 }}
    >
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="bg-teal-amber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#14b8a6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="bg-emerald-indigo" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.26" />
            <stop offset="55%" stopColor="#0284c7" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.26" />
          </linearGradient>
          <linearGradient id="bg-coral-teal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.24" />
            <stop offset="50%" stopColor="#f97316" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.26" />
          </linearGradient>
          <linearGradient id="bg-sky-orange" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.26" />
            <stop offset="60%" stopColor="#0d9488" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0.24" />
          </linearGradient>
          <pattern id="biz-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#0f766e" strokeOpacity="0.14" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width="1600" height="1000" fill="url(#biz-grid)" />

        {activeTab === "welcome" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-teal-amber)" />
            {/* Executive Glass Skyline Silhouette */}
            <g fill="#0d9488" fillOpacity="0.22" stroke="#0f766e" strokeOpacity="0.32" strokeWidth="1.5">
              <rect x="60" y="420" width="160" height="580" rx="8" />
              <rect x="240" y="300" width="190" height="700" rx="8" />
              <rect x="455" y="480" width="140" height="520" rx="8" />
              <rect x="1010" y="340" width="180" height="660" rx="8" />
              <rect x="1215" y="210" width="210" height="790" rx="8" />
              <rect x="1445" y="410" width="140" height="590" rx="8" />
            </g>
            {/* Sunburst Growth Arc */}
            <circle cx="800" cy="210" r="240" fill="#f59e0b" fillOpacity="0.24" />
            <path d="M0 780 Q 420 620 820 710 T 1600 520 L 1600 1000 L 0 1000 Z" fill="#0d9488" fillOpacity="0.24" />
            <path d="M0 840 Q 460 720 920 790 T 1600 610" fill="none" stroke="#f59e0b" strokeWidth="5" strokeOpacity="0.6" />
          </g>
        )}

        {activeTab === "dashboard" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-emerald-indigo)" />
            {/* Financial Isometric Bars & Precision Telemetry Rings */}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <rect
                key={i}
                x={90 + i * 146}
                y={690 - i * 44}
                width="92"
                height={320 + i * 44}
                rx="10"
                fill={i % 2 === 0 ? "#0d9488" : "#4f46e5"}
                fillOpacity="0.20"
              />
            ))}
            <circle cx="1260" cy="240" r="220" fill="none" stroke="#4f46e5" strokeWidth="3" strokeOpacity="0.35" strokeDasharray="16 10" />
            <circle cx="1260" cy="240" r="155" fill="none" stroke="#10b981" strokeWidth="4" strokeOpacity="0.45" />
            <path d="M80 720 L 380 610 L 720 645 L 1060 410 L 1490 210" fill="none" stroke="#f59e0b" strokeWidth="5" strokeOpacity="0.65" />
          </g>
        )}

        {activeTab === "video" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-coral-teal)" />
            {/* Cinema Studio Aperture & Perspective Storyboard Frames */}
            <circle cx="340" cy="300" r="260" fill="none" stroke="#0d9488" strokeWidth="2.5" strokeOpacity="0.4" />
            <circle cx="340" cy="300" r="170" fill="none" stroke="#fb7185" strokeWidth="3" strokeOpacity="0.45" strokeDasharray="12 10" />
            <g transform="translate(880, 160) rotate(-6)">
              <rect width="620" height="350" rx="22" fill="#0d9488" fillOpacity="0.16" stroke="#0d9488" strokeOpacity="0.38" strokeWidth="2" />
              <polygon points="270,115 270,235 375,175" fill="#fb7185" fillOpacity="0.45" />
            </g>
            {/* Audio Timeline Waveform Ribbons */}
            <path d="M0 820 Q 200 710 400 820 T 800 820 T 1200 820 T 1600 820" fill="none" stroke="#0d9488" strokeWidth="5" strokeOpacity="0.5" />
            <path d="M0 865 Q 200 760 400 865 T 800 865 T 1200 865 T 1600 865" fill="none" stroke="#fb7185" strokeWidth="4" strokeOpacity="0.45" />
          </g>
        )}

        {activeTab === "autopilot" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-sky-orange)" />
            {/* Global Meridian Cadence Arcs & Time-Slot Columns */}
            <ellipse cx="800" cy="540" rx="680" ry="260" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeOpacity="0.38" />
            <ellipse cx="800" cy="540" rx="460" ry="380" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeOpacity="0.36" strokeDasharray="10 12" />
            <circle cx="800" cy="540" r="140" fill="#0d9488" fillOpacity="0.18" />
            {[220, 440, 660, 880, 1100, 1320].map((x, idx) => (
              <g key={x}>
                <line x1={x} y1="120" x2={x} y2="920" stroke="#0284c7" strokeOpacity="0.18" strokeWidth="2" />
                <circle cx={x} cy={280 + (idx % 3) * 160} r="18" fill={idx % 2 === 0 ? "#0d9488" : "#f97316"} fillOpacity="0.48" />
              </g>
            ))}
          </g>
        )}

        {activeTab === "coach" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-emerald-indigo)" />
            {/* Executive Decision Constellation & Focus Spotlights */}
            <circle cx="280" cy="220" r="240" fill="#4f46e5" fillOpacity="0.18" />
            <circle cx="1320" cy="760" r="280" fill="#10b981" fillOpacity="0.20" />
            <g stroke="#4f46e5" strokeOpacity="0.36" strokeWidth="2.5">
              <line x1="220" y1="680" x2="540" y2="420" />
              <line x1="540" y1="420" x2="860" y2="540" />
              <line x1="860" y1="540" x2="1190" y2="270" />
              <line x1="540" y1="420" x2="920" y2="220" />
              <line x1="860" y1="540" x2="1320" y2="610" />
            </g>
            {[
              [220, 680, "#0d9488"],
              [540, 420, "#4f46e5"],
              [860, 540, "#f59e0b"],
              [1190, 270, "#10b981"],
              [920, 220, "#0284c7"],
              [1320, 610, "#fb7185"],
            ].map(([cx, cy, fill]) => (
              <circle key={`${cx}-${cy}`} cx={Number(cx)} cy={Number(cy)} r="24" fill={String(fill)} fillOpacity="0.45" />
            ))}
          </g>
        )}

        {activeTab === "auditor" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-teal-amber)" />
            {/* Geodesic 7-Axis Compliance Shield Vault */}
            <g transform="translate(800, 500)">
              {[380, 290, 200, 110].map((r, i) => (
                <polygon
                  key={r}
                  points={Array.from({ length: 7 })
                    .map((_, k) => {
                      const a = -Math.PI / 2 + (k / 7) * Math.PI * 2;
                      return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
                    })
                    .join(" ")}
                  fill={i === 1 ? "#10b981" : "none"}
                  fillOpacity={i === 1 ? "0.14" : "0"}
                  stroke={i % 2 === 0 ? "#0d9488" : "#f59e0b"}
                  strokeWidth="3"
                  strokeOpacity="0.42"
                />
              ))}
            </g>
          </g>
        )}

        {activeTab === "ytlens" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-coral-teal)" />
            {/* Broadcast Control Wall & Harmonic Retention Curves */}
            <rect x="110" y="130" width="420" height="240" rx="18" fill="#0d9488" fillOpacity="0.16" stroke="#0d9488" strokeOpacity="0.34" strokeWidth="2" />
            <rect x="1060" y="160" width="430" height="250" rx="18" fill="#fb7185" fillOpacity="0.16" stroke="#fb7185" strokeOpacity="0.34" strokeWidth="2" />
            <path d="M0 540 C 320 420, 540 760, 880 560 C 1180 390, 1380 590, 1600 440" fill="none" stroke="#0d9488" strokeWidth="6" strokeOpacity="0.48" />
            <path d="M0 640 C 340 520, 620 840, 940 650 C 1220 490, 1410 700, 1600 580" fill="none" stroke="#f97316" strokeWidth="4" strokeOpacity="0.42" strokeDasharray="14 10" />
          </g>
        )}

        {activeTab === "research" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-sky-orange)" />
            {/* Market Observatory Quadrant Crosshairs & Bubble Contours */}
            <line x1="800" y1="60" x2="800" y2="940" stroke="#0284c7" strokeWidth="2" strokeOpacity="0.28" strokeDasharray="10 8" />
            <line x1="80" y1="500" x2="1520" y2="500" stroke="#0284c7" strokeWidth="2" strokeOpacity="0.28" strokeDasharray="10 8" />
            {[
              [420, 320, 95, "#0d9488"],
              [1140, 290, 125, "#f97316"],
              [620, 690, 110, "#4f46e5"],
              [1240, 710, 85, "#10b981"],
            ].map(([x, y, r, col]) => (
              <g key={`${x}-${y}`}>
                <circle cx={Number(x)} cy={Number(y)} r={Number(r)} fill={String(col)} fillOpacity="0.18" stroke={String(col)} strokeOpacity="0.45" strokeWidth="2.5" />
                <circle cx={Number(x)} cy={Number(y)} r={Number(r) * 0.45} fill={String(col)} fillOpacity="0.24" />
              </g>
            ))}
          </g>
        )}

        {activeTab === "products" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-teal-amber)" />
            {/* Architectural Commerce Atrium Arches & Ascending Funnel Planes */}
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                d={`M ${220 + i * 380} 960 L ${220 + i * 380} 420 A 160 160 0 0 1 ${540 + i * 380} 420 L ${540 + i * 380} 960 Z`}
                fill={i === 1 ? "#f59e0b" : "#0d9488"}
                fillOpacity="0.16"
                stroke={i === 1 ? "#d97706" : "#0f766e"}
                strokeOpacity="0.34"
                strokeWidth="2"
              />
            ))}
            <path d="M120 790 L 680 620 L 1160 440 L 1480 230" fill="none" stroke="#f59e0b" strokeWidth="6" strokeOpacity="0.55" />
          </g>
        )}

        {activeTab === "prompts" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-emerald-indigo)" />
            {/* Protocol Mesh & MCP Hexagonal Matrix */}
            {[260, 620, 980, 1340].map((cx, i) => (
              <g key={cx} transform={`translate(${cx}, ${i % 2 === 0 ? 340 : 620})`}>
                <polygon
                  points="0,-130 112,-65 112,65 0,130 -112,65 -112,-65"
                  fill={i % 2 === 0 ? "#4f46e5" : "#0d9488"}
                  fillOpacity="0.18"
                  stroke={i % 2 === 0 ? "#4f46e5" : "#0d9488"}
                  strokeOpacity="0.40"
                  strokeWidth="2.5"
                />
              </g>
            ))}
            <path d="M260 340 L 620 620 L 980 340 L 1340 620" fill="none" stroke="#10b981" strokeWidth="4" strokeOpacity="0.48" strokeDasharray="10 8" />
          </g>
        )}
      </svg>
    </div>
  );
};
