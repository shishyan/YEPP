import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Flame,
  Gauge,
  LayoutGrid,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Tv,
  Zap,
} from "lucide-react";
import type { StudioTab } from "../types";

interface YouTubeLensProps {
  onNavigateTab: (tab: StudioTab) => void;
  onRemixToVideo: (topic: string) => void;
}

const AI_SLOP_PHRASES = [
  "in today's video",
  "welcome back to",
  "without further ado",
  "buckle up",
  "delve into",
  "rich tapestry",
  "game-changer",
  "game changer",
  "unlock the secrets",
  "let's dive right in",
  "subscribe and hit the bell",
  "smash that like button",
];

const COMPETITOR_BENCHMARKS = [
  {
    channel: "Ledger Anatomy",
    handle: "@LedgerAnatomy",
    title: "The Hidden Index Fund Fee Nobody Calculates",
    views: "412K views · 6 days ago",
    dur: "11:42",
    thumbBg: "from-slate-900 via-teal-900 to-emerald-800",
    thumbTag: "HIDDEN FEE",
  },
  {
    channel: "Prompt Foundry",
    handle: "@PromptFoundry",
    title: "Why 90% of AI Workflows Break After Week 2",
    views: "289K views · 4 days ago",
    dur: "09:18",
    thumbBg: "from-indigo-950 via-slate-900 to-amber-700",
    thumbTag: "WEEK 2 TRAP",
  },
];

export const YouTubeLens: React.FC<YouTubeLensProps> = ({
  onNavigateTab,
  onRemixToVideo,
}) => {
  const [titleText, setTitleText] = useState("Why 90% of Faceless Channels Fail YPP Review");
  const [thumbWords, setThumbWords] = useState("YPP TRAP EXPOSED");
  const [scriptSample, setScriptSample] = useState(
    "Most faceless channels lose monetization before month three — not because they used AI, but because every video looks identical in the Swap Test. Here is the exact 4-step structure human YPP reviewers actually check."
  );
  const [avgSceneSec, setAvgSceneSec] = useState<number>(6.5);
  const [topVideoSharePct, setTopVideoSharePct] = useState<number>(28);
  const [syntheticDisclosed, setSyntheticDisclosed] = useState<boolean>(true);
  const [editorialVoiceOriginal, setEditorialVoiceOriginal] = useState<boolean>(true);

  const diagnostics = useMemo(() => {
    const titleLen = titleText.trim().length;
    const titleMobileOk = titleLen > 0 && titleLen <= 55;
    const titleDesktopOk = titleLen <= 70;

    const titleTokens = new Set(
      titleText
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length >= 3)
    );
    const thumbTokens = thumbWords
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    const overlapWords = thumbTokens.filter((w) => titleTokens.has(w));
    const overlapPct = thumbTokens.length > 0 ? Math.round((overlapWords.length / thumbTokens.length) * 100) : 0;

    const lowScript = scriptSample.toLowerCase();
    const slopHits = AI_SLOP_PHRASES.filter((p) => lowScript.includes(p));
    const pacingWarning = avgSceneSec > 12;

    // 4-Step Manual Reviewer Simulation Score (0-100)
    let reviewerScore = 100;
    if (!editorialVoiceOriginal) reviewerScore -= 25;
    if (topVideoSharePct > 55) reviewerScore -= 20;
    else if (topVideoSharePct > 40) reviewerScore -= 10;
    if (pacingWarning) reviewerScore -= 18;
    if (!syntheticDisclosed) reviewerScore -= 12;
    if (slopHits.length > 0) reviewerScore -= Math.min(20, slopHits.length * 8);
    if (overlapPct > 50) reviewerScore -= 6;
    if (!titleDesktopOk) reviewerScore -= 5;
    reviewerScore = Math.max(15, reviewerScore);

    // First-30s + Full-Video Retention Curve (11 points)
    const hookPenalty = slopHits.length * 6 + (avgSceneSec > 10 ? 7 : 0);
    const retentionPoints = [
      { t: "0:00", label: "0:00", pct: 100 },
      { t: "0:08", label: "0:08 Hook", pct: Math.max(58, 86 - hookPenalty) },
      { t: "0:18", label: "0:18", pct: Math.max(50, 79 - hookPenalty) },
      { t: "0:30", label: "0:30 Intro", pct: Math.max(44, 73 - hookPenalty) },
      { t: "1:00", label: "1:00", pct: Math.max(38, 67 - Math.round(hookPenalty * 0.8)) },
      { t: "2:30", label: "2:30 Loop", pct: Math.max(34, 62 - Math.round(avgSceneSec)) },
      { t: "4:00", label: "4:00", pct: Math.max(30, 58 - Math.round(avgSceneSec)) },
      { t: "6:00", label: "6:00 Climax", pct: Math.max(28, 54 - Math.round(avgSceneSec * 0.8)) },
      { t: "8:00", label: "8:00 Payoff", pct: Math.max(22, 47 - Math.round(avgSceneSec * 0.7)) },
    ];

    return {
      titleLen,
      titleMobileOk,
      titleDesktopOk,
      overlapWords,
      overlapPct,
      slopHits,
      pacingWarning,
      reviewerScore,
      retentionPoints,
      avdEstimatePct: Math.round(
        retentionPoints.reduce((a, b) => a + b.pct, 0) / retentionPoints.length
      ),
    };
  }, [titleText, thumbWords, scriptSample, avgSceneSec, topVideoSharePct, syntheticDisclosed, editorialVoiceOriginal]);

  const verdictBadge =
    diagnostics.reviewerScore >= 80
      ? { label: "LIKELY APPROVE (Human Reviewer Safe)", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      : diagnostics.reviewerScore >= 60
        ? { label: "BORDERLINE — TIGHTEN HOOK & VARIANCE", cls: "bg-amber-50 text-amber-700 border-amber-200" }
        : { label: "HIGH REJECTION RISK — INAUTHENTICITY FLAG", cls: "bg-rose-50 text-rose-700 border-rose-200" };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 via-white to-amber-50 p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <Tv className="h-3.5 w-3.5" />
              YOUTUBE REVIEWER &amp; CTR LAB
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              Algorithm + Human Trust &amp; Safety Viewpoint
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            YouTube Packaging, Retention &amp; YPP Reviewer Critique
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simulate what a real YouTube human YPP reviewer and the Home Feed CTR algorithm see before you hit Publish.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRemixToVideo(titleText)}
          className="studio-btn-primary"
        >
          <Sparkles className="h-4 w-4" />
          Send Packaging to Video Studio
        </button>
      </div>

      {/* Top Grid: Packaging Inputs + 4-Step Human Reviewer Simulation */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Packaging & Script Inputs */}
        <div className="studio-card space-y-4 p-5 xl:col-span-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Flame className="h-4 w-4 text-amber-500" />
            Packaging &amp; Opening Hook Inspector
          </h2>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700">YouTube Title</label>
              <span
                className={`font-mono font-bold ${
                  diagnostics.titleMobileOk
                    ? "text-emerald-700"
                    : diagnostics.titleDesktopOk
                      ? "text-amber-700"
                      : "text-rose-700"
                }`}
              >
                {diagnostics.titleLen}/55 mobile chars
              </span>
            </div>
            <input
              type="text"
              value={titleText}
              onChange={(e) => setTitleText(e.target.value)}
              className="studio-input"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700">Thumbnail Poster Words (2–4 Max)</label>
              <span
                className={`font-mono font-bold ${
                  diagnostics.overlapPct > 40 ? "text-rose-700" : "text-teal-700"
                }`}
              >
                {diagnostics.overlapPct}% title overlap
              </span>
            </div>
            <input
              type="text"
              value={thumbWords}
              onChange={(e) => setThumbWords(e.target.value)}
              className="studio-input font-semibold uppercase"
            />
            {diagnostics.overlapWords.length > 0 && (
              <p className="mt-1 text-[11px] text-amber-700">
                Repeated word(s) in both Title &amp; Thumbnail: <strong>{diagnostics.overlapWords.join(", ")}</strong> — swap thumbnail text to add curiosity gap instead of echoing the title.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700">First 30-Second Spoken Script</label>
              <span className="text-slate-500">AI-Slop Scanner Active</span>
            </div>
            <textarea
              rows={3}
              value={scriptSample}
              onChange={(e) => setScriptSample(e.target.value)}
              className="studio-input resize-none"
            />
            {diagnostics.slopHits.length > 0 ? (
              <p className="mt-1 text-[11px] font-semibold text-rose-700">
                AI-Slop Clichés Detected: {diagnostics.slopHits.map((s) => `"${s}"`).join(", ")} — kills 0:08 retention!
              </p>
            ) : (
              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                Clean cold-open hook — zero generic AI filler phrases detected.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">Avg Visual Cut</span>
                <span className={`font-mono font-bold ${diagnostics.pacingWarning ? "text-rose-700" : "text-teal-700"}`}>
                  {avgSceneSec.toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={2.5}
                max={20}
                step={0.5}
                value={avgSceneSec}
                onChange={(e) => setAvgSceneSec(Number(e.target.value))}
                className="mt-2 w-full accent-teal-600"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">Top Video Share</span>
                <span className={`font-mono font-bold ${topVideoSharePct > 45 ? "text-amber-700" : "text-teal-700"}`}>
                  {topVideoSharePct}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={85}
                step={1}
                value={topVideoSharePct}
                onChange={(e) => setTopVideoSharePct(Number(e.target.value))}
                className="mt-2 w-full accent-teal-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
              <input
                type="checkbox"
                checked={syntheticDisclosed}
                onChange={(e) => setSyntheticDisclosed(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              Studio Synthetic Disclosure On
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
              <input
                type="checkbox"
                checked={editorialVoiceOriginal}
                onChange={(e) => setEditorialVoiceOriginal(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              Original Commentary / Analysis
            </label>
          </div>
        </div>

        {/* Right: 4-Step Human Reviewer Simulation + Retention Curve */}
        <div className="space-y-5 xl:col-span-7">
          {/* Manual YPP Reviewer Card */}
          <div className="studio-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  What a Human YouTube YPP Reviewer Checks (4-Step Protocol)
                </h2>
                <p className="text-xs text-slate-500">
                  YouTube reviewers manually inspect your main theme, top watch-hour drivers, and newest uploads.
                </p>
              </div>
              <div className="text-right">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${verdictBadge.cls}`}>
                  <Gauge className="h-3.5 w-3.5" />
                  {diagnostics.reviewerScore}/100 · {verdictBadge.label}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  step: "1. Main Channel Theme",
                  ok: editorialVoiceOriginal,
                  note: editorialVoiceOriginal
                    ? "Original editorial angle & narrative framing pass transformative-value guidelines."
                    : "Warning: Unedited/generic commentary risks 'Reused Content' rejection.",
                },
                {
                  step: "2. Watch-Hour Concentration",
                  ok: topVideoSharePct <= 45,
                  note:
                    topVideoSharePct <= 45
                      ? `Healthy distribution (${topVideoSharePct}% max video share) — broad catalog watch hours.`
                      : `Risk: ${topVideoSharePct}% of watch hours rely on 1 video; reviewers scrutinize that upload heavily.`,
                },
                {
                  step: "3. Newest Uploads & Pacing",
                  ok: !diagnostics.pacingWarning,
                  note: !diagnostics.pacingWarning
                    ? `${avgSceneSec.toFixed(1)}s visual cadence passes the human Swap Test cleanly.`
                    : `Slideshow Risk: ${avgSceneSec.toFixed(1)}s static cuts look auto-generated — target <= 8s visual motion.`,
                },
                {
                  step: "4. Synthetic Disclosure & Slop",
                  ok: syntheticDisclosed && diagnostics.slopHits.length === 0,
                  note:
                    syntheticDisclosed && diagnostics.slopHits.length === 0
                      ? "Altered content flag enabled + crisp cold open free of AI cliché phrases."
                      : "Enable Studio synthetic disclosure and remove generic AI intro clichés.",
                },
              ].map((card) => (
                <div
                  key={card.step}
                  className={`rounded-xl border p-3.5 ${
                    card.ok
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-amber-200 bg-amber-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{card.step}</span>
                    {card.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{card.note}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Retention Curve SVG */}
          <div className="studio-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Zap className="h-4 w-4 text-teal-600" />
                  First-30s &amp; Full-Video Retention Diagnostics
                </h2>
                <p className="text-xs text-slate-500">
                  Target: &ge;75% retention at 0:30 separates breakout videos from flatlines
                </p>
              </div>
              <span className="rounded-lg bg-teal-50 px-2.5 py-1 font-mono text-xs font-bold text-teal-700">
                Est. AVD: {diagnostics.avdEstimatePct}%
              </span>
            </div>

            <svg viewBox="0 0 660 190" className="mt-3 w-full">
              <defs>
                <linearGradient id="ytRetGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              <rect x="38" y="14" width="600" height="142" rx="10" fill="#f8fafc" stroke="#e2e8f0" />
              {[25, 50, 75, 100].map((v) => {
                const y = 156 - (v / 100) * 142;
                return (
                  <g key={v}>
                    <line x1="38" y1={y} x2="638" y2={y} stroke="#e2e8f0" strokeDasharray="3 4" />
                    <text x="6" y={y + 3} fill="#64748b" fontSize="10">
                      {v}%
                    </text>
                  </g>
                );
              })}

              {/* 0:30 Critical Danger Zone Highlight */}
              <rect x="38" y="14" width="225" height="142" fill="#0d9488" fillOpacity="0.05" />
              <text x="46" y="28" fill="#0f766e" fontSize="9" fontWeight="700">
                FIRST 30s HOOK ZONE
              </text>

              {(() => {
                const pts = diagnostics.retentionPoints.map((p, idx) => {
                  const x = 38 + (idx / (diagnostics.retentionPoints.length - 1)) * 600;
                  const y = 156 - (p.pct / 100) * 142;
                  return { ...p, x, y };
                });
                const line = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
                const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} 156 L ${pts[0].x.toFixed(1)} 156 Z`;
                return (
                  <>
                    <path d={area} fill="url(#ytRetGrad)" />
                    <path d={line} fill="none" stroke="#0d9488" strokeWidth="3" strokeLinecap="round" />
                    {pts.map((p) => (
                      <g key={p.t}>
                        <circle cx={p.x} cy={p.y} r="4.5" fill="#ffffff" stroke="#0d9488" strokeWidth="2.5" />
                        <text x={p.x} y={p.y - 8} textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="700">
                          {p.pct}%
                        </text>
                        <text x={p.x} y={176} textAnchor="middle" fill="#64748b" fontSize="9">
                          {p.label}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>
      </div>

      {/* Live Light YouTube Home Feed Competitor Lineup Preview */}
      <div className="studio-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <LayoutGrid className="h-4 w-4 text-teal-600" />
              YouTube Home Feed Packaging Comparison (Desktop / Mobile CTR Test)
            </h2>
            <p className="text-xs text-slate-500">
              See how your thumbnail words &amp; title compete directly next to top niche outliers on a white YouTube Home feed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("auditor")}
            className="studio-btn-secondary px-3 py-1.5 text-xs"
          >
            <Eye className="h-3.5 w-3.5" />
            Run Full Channel Audit
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Your Video Card */}
          <div className="rounded-xl border-2 border-teal-500 bg-white p-3 shadow-sm">
            <div className="relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-800 p-4 text-white">
              <span className="inline-block rounded bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                YOUR VIDEO
              </span>
              <p className="mt-3 max-w-[65%] text-lg font-black leading-tight tracking-tight text-amber-300">
                {thumbWords || "HOOK TEXT"}
              </p>
              <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                08:42
              </span>
            </div>
            <div className="mt-2.5 flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                Y!
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-bold leading-snug text-slate-900">
                  {titleText}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">Your Channel · Just now</p>
                {!diagnostics.titleMobileOk && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                    <ShieldAlert className="h-3 w-3" />
                    Trim to &le;55 chars so mobile doesn&apos;t cut off the punchline
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Competitor Cards */}
          {COMPETITOR_BENCHMARKS.map((comp) => (
            <div key={comp.handle} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className={`relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br ${comp.thumbBg} p-4 text-white`}>
                <span className="inline-block rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">
                  OUTLIER BENCHMARK
                </span>
                <p className="mt-3 max-w-[65%] text-lg font-black leading-tight tracking-tight text-white">
                  {comp.thumbTag}
                </p>
                <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  {comp.dur}
                </span>
              </div>
              <div className="mt-2.5 flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                  {comp.channel[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">
                    {comp.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {comp.channel} · {comp.views}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <ThumbsUp className="h-3 w-3" />
                    Zero-overlap Title + Poster contrast
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
