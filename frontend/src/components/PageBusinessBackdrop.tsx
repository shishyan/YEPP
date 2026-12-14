import React from "react";
import type { StudioTab } from "../types";

interface PageBusinessBackdropProps {
  activeTab: StudioTab;
}

/**
 * Per-page offline-safe SVG architectural business backgrounds rendered at true 30% opacity
 * (`opacity: 0.3` on outer fixed wrapper with strong full-contrast internal geometry).
 * Content cards float above as crisp frosted translucent layers.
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
          <linearGradient id="bg-teal-indigo-amber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#4f46e5" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="bg-indigo-sky-teal" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.82" />
            <stop offset="52%" stopColor="#0284c7" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id="bg-teal-coral-amber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.8" />
            <stop offset="52%" stopColor="#fb7185" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id="bg-amber-indigo-teal" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#4f46e5" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.82" />
          </linearGradient>
          <pattern id="biz-arch-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#334155" strokeOpacity="0.28" strokeWidth="1.2" />
          </pattern>
        </defs>

        <rect width="1600" height="1000" fill="url(#biz-arch-grid)" />

        {activeTab === "welcome" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-teal-indigo-amber)" fillOpacity="0.28" />
            {/* Executive Corporate Glass Skyline + Growth Arcs */}
            <g stroke="#0f172a" strokeOpacity="0.25" strokeWidth="1.5">
              <rect x="65" y="420" width="165" height="580" rx="8" fill="#0d9488" fillOpacity="0.72" />
              <rect x="250" y="290" width="195" height="710" rx="8" fill="#4f46e5" fillOpacity="0.68" />
              <rect x="468" y="470" width="145" height="530" rx="8" fill="#0d9488" fillOpacity="0.58" />
              <rect x="980" y="340" width="185" height="660" rx="8" fill="#4f46e5" fillOpacity="0.68" />
              <rect x="1190" y="185" width="215" height="815" rx="8" fill="#0d9488" fillOpacity="0.78" />
              <rect x="1425" y="395" width="145" height="605" rx="8" fill="#f59e0b" fillOpacity="0.72" />
            </g>
            {/* Architectural Glass Grid Windows on Towers */}
            {[270, 315, 360, 405].map((x) => (
              <line key={`w1-${x}`} x1={x} y1="315" x2={x} y2="960" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="14 10" />
            ))}
            {[1215, 1265, 1315, 1365].map((x) => (
              <line key={`w2-${x}`} x1={x} y1="210" x2={x} y2="960" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="16 12" />
            ))}
            <circle cx="805" cy="215" r="210" fill="#f59e0b" fillOpacity="0.65" />
            <circle cx="805" cy="215" r="270" fill="none" stroke="#4f46e5" strokeOpacity="0.65" strokeWidth="4" strokeDasharray="16 10" />
            <path d="M0 780 Q 420 600 820 700 T 1600 490 L 1600 1000 L 0 1000 Z" fill="#0d9488" fillOpacity="0.55" />
            <path d="M0 845 Q 460 700 920 770 T 1600 580" fill="none" stroke="#f59e0b" strokeWidth="8" strokeOpacity="0.95" />
          </g>
        )}

        {activeTab === "dashboard" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-indigo-sky-teal)" fillOpacity="0.28" />
            {/* 3-Color Financial Isometric Columns & Rising Market Trendlines */}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
              const colors = ["#0d9488", "#4f46e5", "#f59e0b"];
              const fill = colors[i % 3];
              return (
                <g key={i}>
                  <rect
                    x={85 + i * 145}
                    y={695 - i * 46}
                    width="96"
                    height={330 + i * 46}
                    rx="10"
                    fill={fill}
                    fillOpacity="0.72"
                  />
                  <rect
                    x={85 + i * 145}
                    y={695 - i * 46}
                    width="96"
                    height="14"
                    rx="4"
                    fill="#ffffff"
                    fillOpacity="0.55"
                  />
                </g>
              );
            })}
            <circle cx="1260" cy="235" r="215" fill="none" stroke="#4f46e5" strokeWidth="5" strokeOpacity="0.82" strokeDasharray="18 10" />
            <circle cx="1260" cy="235" r="145" fill="#f59e0b" fillOpacity="0.35" stroke="#0d9488" strokeWidth="6" strokeOpacity="0.85" />
            <path d="M80 735 L 385 605 L 720 635 L 1060 390 L 1495 190" fill="none" stroke="#f59e0b" strokeWidth="8" strokeOpacity="0.95" />
            <path d="M80 785 L 410 700 L 760 550 L 1120 470 L 1495 270" fill="none" stroke="#4f46e5" strokeWidth="6" strokeOpacity="0.85" strokeDasharray="14 8" />
          </g>
        )}

        {activeTab === "video" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-teal-coral-amber)" fillOpacity="0.26" />
            {/* Cinema Studio Aperture, 3-Color Storyboard Stage & Audio Ribbon */}
            <circle cx="330" cy="300" r="250" fill="#4f46e5" fillOpacity="0.22" stroke="#0d9488" strokeWidth="5" strokeOpacity="0.82" />
            <circle cx="330" cy="300" r="165" fill="none" stroke="#fb7185" strokeWidth="6" strokeOpacity="0.85" strokeDasharray="16 10" />
            <circle cx="330" cy="300" r="82" fill="#f59e0b" fillOpacity="0.68" />
            <g transform="translate(860, 145) rotate(-5)">
              <rect width="630" height="360" rx="24" fill="#0d9488" fillOpacity="0.58" stroke="#4f46e5" strokeOpacity="0.85" strokeWidth="4" />
              <polygon points="275,115 275,245 385,180" fill="#f59e0b" fillOpacity="0.95" />
            </g>
            <path d="M0 805 Q 200 685 400 805 T 800 805 T 1200 805 T 1600 805" fill="none" stroke="#0d9488" strokeWidth="8" strokeOpacity="0.88" />
            <path d="M0 855 Q 200 740 400 855 T 800 855 T 1200 855 T 1600 855" fill="none" stroke="#fb7185" strokeWidth="6" strokeOpacity="0.85" />
            <path d="M0 905 Q 200 805 400 905 T 800 905 T 1200 905 T 1600 905" fill="none" stroke="#f59e0b" strokeWidth="5" strokeOpacity="0.85" />
          </g>
        )}

        {activeTab === "autopilot" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-indigo-sky-teal)" fillOpacity="0.26" />
            {/* Global Meridian Cadence Arcs & Time-Slot Columns */}
            <ellipse cx="800" cy="520" rx="690" ry="265" fill="none" stroke="#0284c7" strokeWidth="5" strokeOpacity="0.82" />
            <ellipse cx="800" cy="520" rx="470" ry="385" fill="none" stroke="#f59e0b" strokeWidth="5" strokeOpacity="0.85" strokeDasharray="14 12" />
            <circle cx="800" cy="520" r="145" fill="#4f46e5" fillOpacity="0.45" stroke="#0d9488" strokeWidth="5" strokeOpacity="0.88" />
            {[220, 440, 660, 880, 1100, 1320].map((x, idx) => {
              const nodeColors = ["#0d9488", "#4f46e5", "#f59e0b"];
              const col = nodeColors[idx % 3];
              return (
                <g key={x}>
                  <line x1={x} y1="90" x2={x} y2="920" stroke={col} strokeOpacity="0.48" strokeWidth="3" />
                  <circle cx={x} cy={260 + (idx % 3) * 170} r="28" fill={col} fillOpacity="0.85" stroke="#ffffff" strokeWidth="3" />
                </g>
              );
            })}
          </g>
        )}

        {activeTab === "coach" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-indigo-sky-teal)" fillOpacity="0.28" />
            {/* Executive Strategy Constellation */}
            <circle cx="290" cy="230" r="245" fill="#4f46e5" fillOpacity="0.52" />
            <circle cx="1310" cy="750" r="275" fill="#0d9488" fillOpacity="0.54" />
            <circle cx="840" cy="510" r="180" fill="#f59e0b" fillOpacity="0.42" />
            <g stroke="#0f172a" strokeOpacity="0.45" strokeWidth="4">
              <line x1="220" y1="680" x2="540" y2="420" />
              <line x1="540" y1="420" x2="860" y2="540" />
              <line x1="860" y1="540" x2="1190" y2="270" />
              <line x1="540" y1="420" x2="920" y2="210" />
              <line x1="860" y1="540" x2="1320" y2="610" />
            </g>
            {[
              [220, 680, "#0d9488"],
              [540, 420, "#4f46e5"],
              [860, 540, "#f59e0b"],
              [1190, 270, "#10b981"],
              [920, 210, "#0284c7"],
              [1320, 610, "#fb7185"],
            ].map(([cx, cy, fill]) => (
              <circle key={`${cx}-${cy}`} cx={Number(cx)} cy={Number(cy)} r="34" fill={String(fill)} fillOpacity="0.92" stroke="#ffffff" strokeWidth="3" />
            ))}
          </g>
        )}

        {activeTab === "auditor" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-amber-indigo-teal)" fillOpacity="0.26" />
            {/* Geodesic 7-Axis Compliance Shield Vault */}
            <g transform="translate(800, 500)">
              {[420, 325, 230, 135].map((r, i) => {
                const fills = ["#0d9488", "#4f46e5", "#f59e0b", "#0d9488"];
                return (
                  <polygon
                    key={r}
                    points={Array.from({ length: 7 })
                      .map((_, k) => {
                        const a = -Math.PI / 2 + (k / 7) * Math.PI * 2;
                        return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
                      })
                      .join(" ")}
                    fill={fills[i]}
                    fillOpacity={i === 1 ? "0.42" : i === 2 ? "0.35" : "0.18"}
                    stroke={fills[i]}
                    strokeWidth="5"
                    strokeOpacity="0.9"
                  />
                );
              })}
            </g>
          </g>
        )}

        {activeTab === "ytlens" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-teal-coral-amber)" fillOpacity="0.26" />
            {/* Broadcast Wall & 3-Color Retention Curves */}
            <rect x="105" y="135" width="430" height="250" rx="20" fill="#0d9488" fillOpacity="0.52" stroke="#0d9488" strokeOpacity="0.9" strokeWidth="4" />
            <rect x="590" y="110" width="420" height="230" rx="20" fill="#4f46e5" fillOpacity="0.48" stroke="#4f46e5" strokeOpacity="0.9" strokeWidth="4" />
            <rect x="1065" y="155" width="430" height="250" rx="20" fill="#f59e0b" fillOpacity="0.52" stroke="#f59e0b" strokeOpacity="0.9" strokeWidth="4" />
            <path d="M0 530 C 320 410, 540 740, 880 540 C 1180 370, 1380 570, 1600 420" fill="none" stroke="#0d9488" strokeWidth="9" strokeOpacity="0.92" />
            <path d="M0 620 C 340 500, 620 820, 940 630 C 1220 470, 1410 680, 1600 560" fill="none" stroke="#4f46e5" strokeWidth="7" strokeOpacity="0.88" strokeDasharray="16 10" />
            <path d="M0 720 C 360 660, 640 880, 960 760 C 1240 650, 1420 790, 1600 710" fill="none" stroke="#fb7185" strokeWidth="6" strokeOpacity="0.88" />
          </g>
        )}

        {activeTab === "research" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-indigo-sky-teal)" fillOpacity="0.26" />
            {/* Market Observatory Quadrant Crosshairs & Bubbles */}
            <line x1="800" y1="60" x2="800" y2="940" stroke="#4f46e5" strokeWidth="3" strokeOpacity="0.58" strokeDasharray="12 8" />
            <line x1="80" y1="500" x2="1520" y2="500" stroke="#0d9488" strokeWidth="3" strokeOpacity="0.58" strokeDasharray="12 8" />
            {[
              [410, 310, 115, "#0d9488"],
              [1145, 285, 145, "#f59e0b"],
              [600, 695, 125, "#4f46e5"],
              [1235, 705, 100, "#fb7185"],
            ].map(([x, y, r, col]) => (
              <g key={`${x}-${y}`}>
                <circle cx={Number(x)} cy={Number(y)} r={Number(r)} fill={String(col)} fillOpacity="0.48" stroke={String(col)} strokeOpacity="0.92" strokeWidth="4" />
                <circle cx={Number(x)} cy={Number(y)} r={Number(r) * 0.48} fill="#ffffff" fillOpacity="0.52" />
              </g>
            ))}
          </g>
        )}

        {activeTab === "products" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-teal-indigo-amber)" fillOpacity="0.26" />
            {/* Architectural Commerce Atrium Arches */}
            {[
              { x: 210, fill: "#0d9488" },
              { x: 605, fill: "#f59e0b" },
              { x: 1000, fill: "#4f46e5" },
            ].map((arch) => (
              <path
                key={arch.x}
                d={`M ${arch.x} 970 L ${arch.x} 410 A 175 175 0 0 1 ${arch.x + 350} 410 L ${arch.x + 350} 970 Z`}
                fill={arch.fill}
                fillOpacity="0.52"
                stroke={arch.fill}
                strokeOpacity="0.92"
                strokeWidth="4"
              />
            ))}
            <path d="M120 790 L 680 600 L 1160 410 L 1480 200" fill="none" stroke="#f59e0b" strokeWidth="9" strokeOpacity="0.95" />
          </g>
        )}

        {activeTab === "prompts" && (
          <g>
            <rect width="1600" height="1000" fill="url(#bg-indigo-sky-teal)" fillOpacity="0.28" />
            {/* Protocol Mesh & MCP Hexagonal Matrix */}
            {[
              { cx: 260, cy: 330, fill: "#4f46e5" },
              { cx: 620, cy: 610, fill: "#0d9488" },
              { cx: 980, cy: 330, fill: "#f59e0b" },
              { cx: 1340, cy: 610, fill: "#0284c7" },
            ].map((hex) => (
              <g key={hex.cx} transform={`translate(${hex.cx}, ${hex.cy})`}>
                <polygon
                  points="0,-145 125,-72 125,72 0,145 -125,72 -125,-72"
                  fill={hex.fill}
                  fillOpacity="0.52"
                  stroke={hex.fill}
                  strokeOpacity="0.92"
                  strokeWidth="4"
                />
              </g>
            ))}
            <path d="M260 330 L 620 610 L 980 330 L 1340 610" fill="none" stroke="#0d9488" strokeWidth="7" strokeOpacity="0.9" strokeDasharray="14 10" />
          </g>
        )}
      </svg>
    </div>
  );
};
