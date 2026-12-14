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
import {
  CREATOR_ARCHETYPES,
  type CreatorArchetype,
  type StudioTab,
} from "../types";
import { WatchTimeCompareChart } from "./ComplementaryCharts";
import { PageHeroCard } from "./PageHeroCard";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface YouTubeLensProps {
  archetype: CreatorArchetype;
  onNavigateTab: (tab: StudioTab, section?: string) => void;
  onRemixToVideo: (topic: string) => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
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

const LENS_SECTIONS: FlowSection[] = [
  { id: "policy", label: "2026 Policy Check" },
  { id: "packaging", label: "Packaging & Home Feed" },
  { id: "retention", label: "Hook & Retention" },
  { id: "verdict", label: "Human Reviewer Verdict" },
];

export const YouTubeLens: React.FC<YouTubeLensProps> = ({
  archetype,
  onNavigateTab,
  onRemixToVideo,
  activeSection,
  onSectionChange,
}) => {
  const [localSection, setLocalSection] = useState<string>("policy");
  const section = activeSection ?? localSection;
  const setSection = (next: string) => {
    setLocalSection(next);
    onSectionChange?.(next);
  };
  const [titleText, setTitleText] = useState("Why 90% of Creators Fail YPP Review");
  const [thumbWords, setThumbWords] = useState("YPP TRAP EXPOSED");
  const [scriptSample, setScriptSample] = useState(
    "Most channels lose monetization before month three — not because of format, but because uploads look templated under YouTube's Inauthentic Content rule. Here is what a human YPP reviewer actually checks."
  );

  // 2025-2027 Universal Policy Controls
  const [avgSceneSec, setAvgSceneSec] = useState<number>(6.5);
  const [topVideoSharePct, setTopVideoSharePct] = useState<number>(28);
  const [syntheticDisclosed, setSyntheticDisclosed] = useState<boolean>(true);
  const [editorialVoiceOriginal, setEditorialVoiceOriginal] = useState<boolean>(true);
  const [usesThirdPartyClips, setUsesThirdPartyClips] = useState<boolean>(false);
  const [transformativeCommentary, setTransformativeCommentary] = useState<boolean>(true);
  const [usesAutoDubbing, setUsesAutoDubbing] = useState<boolean>(true);
  const [hasPaidSponsor, setHasPaidSponsor] = useState<boolean>(false);
  const [paidPromoChecked, setPaidPromoChecked] = useState<boolean>(true);
  const [madeForKids, setMadeForKids] = useState<boolean>(false);
  const [shortsDurationSec, setShortsDurationSec] = useState<number>(75);

  const activeArchetype =
    CREATOR_ARCHETYPES.find((a) => a.id === archetype) ?? CREATOR_ARCHETYPES[0];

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
    const reusedRisk = usesThirdPartyClips && !transformativeCommentary;
    const paidPromoRisk = hasPaidSponsor && !paidPromoChecked;
    const autoDubRisk = usesAutoDubbing && reusedRisk;

    let reviewerScore = 100;
    if (!editorialVoiceOriginal) reviewerScore -= 22;
    if (reusedRisk) reviewerScore -= 25;
    if (topVideoSharePct > 55) reviewerScore -= 18;
    else if (topVideoSharePct > 40) reviewerScore -= 10;
    if (pacingWarning) reviewerScore -= 16;
    if (!syntheticDisclosed) reviewerScore -= 10;
    if (paidPromoRisk) reviewerScore -= 12;
    if (slopHits.length > 0) reviewerScore -= Math.min(18, slopHits.length * 7);
    if (overlapPct > 50) reviewerScore -= 6;
    if (!titleDesktopOk) reviewerScore -= 5;
    reviewerScore = Math.max(15, reviewerScore);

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
      reusedRisk,
      paidPromoRisk,
      autoDubRisk,
      reviewerScore,
      retentionPoints,
      avdEstimatePct: Math.round(
        retentionPoints.reduce((a, b) => a + b.pct, 0) / retentionPoints.length
      ),
    };
  }, [
    titleText,
    thumbWords,
    scriptSample,
    avgSceneSec,
    topVideoSharePct,
    syntheticDisclosed,
    editorialVoiceOriginal,
    usesThirdPartyClips,
    transformativeCommentary,
    usesAutoDubbing,
    hasPaidSponsor,
    paidPromoChecked,
  ]);

  const verdictBadge =
    diagnostics.reviewerScore >= 80
      ? { label: "LIKELY APPROVE (Human Reviewer Safe)", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      : diagnostics.reviewerScore >= 60
        ? { label: "BORDERLINE — TIGHTEN POLICY & VARIANCE", cls: "bg-amber-50 text-amber-700 border-amber-200" }
        : { label: "HIGH REJECTION RISK — INAUTHENTIC / REUSED FLAG", cls: "bg-rose-50 text-rose-700 border-rose-200" };

  return (
    <div className="space-y-6">
      <PageHeroCard
        accent="coral_teal"
        badge="YOUTUBE REVIEWER & POLICY LAB"
        title="2026 Policy, Watch-Time & Retention Critique"
        subtitle={`Pre-flight check ${activeArchetype.label} packaging, Inauthentic vs. Reused Content rules, and session depth before uploading.`}
        icon={Tv}
        metrics={[
          { label: "Profile", value: activeArchetype.shortLabel },
          { label: "Reviewer Score", value: `${diagnostics.reviewerScore}/100` },
        ]}
        rightSlot={
          <button type="button" onClick={() => onRemixToVideo(titleText)} className="studio-btn-primary text-xs">
            <Sparkles className="h-4 w-4" />
            Send to Video Studio
          </button>
        }
      />

      <SectionFlowBar
        sections={LENS_SECTIONS}
        activeId={section}
        onChange={setSection}
        rightSlot={
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verdictBadge.cls}`}>
            <Gauge className="h-3 w-3" />
            {diagnostics.reviewerScore}/100
          </span>
        }
      />

      <TriColorKpiStrip
        items={[
          {
            label: "Reviewer Score",
            value: `${diagnostics.reviewerScore}/100`,
            sub: diagnostics.reviewerScore >= 80 ? "Human Reviewer Safe" : "Needs Tightening",
            color: "teal",
            pct: diagnostics.reviewerScore,
          },
          {
            label: "Est. Avg View Duration",
            value: `${diagnostics.avdEstimatePct}%`,
            sub: "Browse Feed Benchmark",
            color: "indigo",
            pct: diagnostics.avdEstimatePct,
          },
          {
            label: "Title Overlap",
            value: `${diagnostics.overlapPct}%`,
            sub: diagnostics.overlapPct <= 40 ? "Curiosity Gap Clean" : "Reduce Repeated Words",
            color: "amber",
            pct: Math.min(100, Math.max(15, 100 - diagnostics.overlapPct)),
          },
          {
            label: "Policy Guard",
            value: diagnostics.reusedRisk || diagnostics.pacingWarning ? "ALERT" : "CLEAR",
            sub: diagnostics.slopHits.length === 0 ? "0 Slop Clichés" : `${diagnostics.slopHits.length} Clichés Flagged`,
            color: diagnostics.reusedRisk || diagnostics.pacingWarning ? "rose" : "sky",
            pct: diagnostics.reusedRisk || diagnostics.pacingWarning ? 42 : 96,
          },
        ]}
      />

      {/* SECTION 1: 2026 POLICY CHECK */}
      {section === "policy" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="studio-card space-y-4 p-5 lg:col-span-7">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              2025–2027 YouTube Policy Controls ({activeArchetype.shortLabel})
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input type="checkbox" checked={editorialVoiceOriginal} onChange={(e) => setEditorialVoiceOriginal(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span>
                  <strong className="block text-slate-900">Original Editorial Angle</strong>
                  <span className="text-slate-500">Passes July 2025 Inauthentic Content variance rule.</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input type="checkbox" checked={syntheticDisclosed} onChange={(e) => setSyntheticDisclosed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span>
                  <strong className="block text-slate-900">Altered / Synthetic Disclosure</strong>
                  <span className="text-slate-500">Required for realistic AI visuals or cloned voices.</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input type="checkbox" checked={usesThirdPartyClips} onChange={(e) => setUsesThirdPartyClips(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span>
                  <strong className="block text-slate-900">Uses 3rd-Party Clips / Gameplay</strong>
                  <span className="text-slate-500">Triggers Reused Content scrutiny if unedited.</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input type="checkbox" checked={transformativeCommentary} onChange={(e) => setTransformativeCommentary(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span>
                  <strong className="block text-slate-900">Transformative Human Commentary</strong>
                  <span className="text-slate-500">Adds continuous face/voice critique or editing.</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input type="checkbox" checked={usesAutoDubbing} onChange={(e) => setUsesAutoDubbing(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span>
                  <strong className="block text-slate-900">27-Lang Expressive Auto-Dub</strong>
                  <span className="text-slate-500">Zero penalty on owned content; risky on stolen clips.</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input type="checkbox" checked={hasPaidSponsor} onChange={(e) => setHasPaidSponsor(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span>
                  <strong className="block text-slate-900">Includes Brand Sponsor / Affiliate</strong>
                  <span className="text-slate-500">Requires Studio &ldquo;Paid Promotion&rdquo; checkbox.</span>
                </span>
              </label>

              {hasPaidSponsor && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 sm:col-span-2">
                  <input type="checkbox" checked={paidPromoChecked} onChange={(e) => setPaidPromoChecked(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-600" />
                  <span>
                    <strong className="block text-amber-900">Paid Promotion Checkbox Enabled in Studio</strong>
                    <span className="text-amber-700">Prevents hidden-sponsorship compliance holds.</span>
                  </span>
                </label>
              )}

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                <input type="checkbox" checked={madeForKids} onChange={(e) => setMadeForKids(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span>
                  <strong className="block text-slate-900">COPPA &ldquo;Made for Kids&rdquo; Audience Setting</strong>
                  <span className="text-slate-500">If checked, YouTube disables personalized ads, comments, Hype, and Channel Memberships.</span>
                </span>
              </label>
            </div>
          </div>

          <div className="studio-card space-y-4 p-5 lg:col-span-5">
            <h2 className="text-sm font-bold text-slate-900">Pacing, Watch-Hour &amp; Shorts Limits</h2>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Avg Visual Cut Interval</span>
                <span className={`font-mono font-bold ${diagnostics.pacingWarning ? "text-rose-700" : "text-teal-700"}`}>{avgSceneSec.toFixed(1)}s</span>
              </div>
              <input type="range" min={2.5} max={20} step={0.5} value={avgSceneSec} onChange={(e) => setAvgSceneSec(Number(e.target.value))} className="mt-2 w-full accent-teal-600" />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Top Video Watch-Hour Share</span>
                <span className={`font-mono font-bold ${topVideoSharePct > 45 ? "text-amber-700" : "text-teal-700"}`}>{topVideoSharePct}%</span>
              </div>
              <input type="range" min={10} max={85} step={1} value={topVideoSharePct} onChange={(e) => setTopVideoSharePct(Number(e.target.value))} className="mt-2 w-full accent-teal-600" />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">3-Minute Shorts Length Target</span>
                <span className="font-mono font-bold text-teal-700">{shortsDurationSec}s / 180s max</span>
              </div>
              <input type="range" min={25} max={180} step={5} value={shortsDurationSec} onChange={(e) => setShortsDurationSec(Number(e.target.value))} className="mt-2 w-full accent-teal-600" />
            </div>

            {diagnostics.reusedRisk && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                Reused Content Flag: Enable transformative commentary/face/voice if using third-party clips (auto-dubbing alone does not clear Reused Content).
              </div>
            )}
            {madeForKids && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                COPPA Notice: Made-for-Kids channels rely on non-personalized ads &amp; merch; Hype and Super Chat are disabled.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: PACKAGING & HOME FEED CTR */}
      {section === "packaging" && (
        <div className="space-y-6">
          <div className="studio-card grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700">YouTube Title (Watch-Time Test &amp; Compare)</label>
                <span className={`font-mono font-bold ${diagnostics.titleMobileOk ? "text-emerald-700" : diagnostics.titleDesktopOk ? "text-amber-700" : "text-rose-700"}`}>
                  {diagnostics.titleLen}/55 mobile chars
                </span>
              </div>
              <input type="text" value={titleText} onChange={(e) => setTitleText(e.target.value)} className="studio-input" />
              <p className="mt-1 text-[11px] text-slate-500">
                YouTube&apos;s native Test &amp; Compare picks winners by <strong>Watch-Time Share</strong>, not empty clickbait CTR.
              </p>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700">Thumbnail Poster Words (2–4 Max)</label>
                <span className={`font-mono font-bold ${diagnostics.overlapPct > 40 ? "text-rose-700" : "text-teal-700"}`}>
                  {diagnostics.overlapPct}% title overlap
                </span>
              </div>
              <input type="text" value={thumbWords} onChange={(e) => setThumbWords(e.target.value)} className="studio-input font-semibold uppercase" />
              {diagnostics.overlapWords.length > 0 && (
                <p className="mt-1 text-[11px] text-amber-700">
                  Repeated words: <strong>{diagnostics.overlapWords.join(", ")}</strong> — swap thumbnail words to create a curiosity gap.
                </p>
              )}
            </div>
          </div>

          <WatchTimeCompareChart
            activeTitleLen={diagnostics.titleLen}
            overlapPct={diagnostics.overlapPct}
          />

          <div className="studio-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <LayoutGrid className="h-4 w-4 text-teal-600" />
                YouTube Home Feed Packaging Comparison
              </h2>
              <button type="button" onClick={() => onNavigateTab("auditor")} className="studio-btn-secondary px-3 py-1.5 text-xs">
                <Eye className="h-3.5 w-3.5" />
                Full Channel Audit
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border-2 border-teal-500 bg-white p-3 shadow-sm">
                <div className="relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-800 p-4 text-white">
                  <span className="inline-block rounded bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">YOUR VIDEO</span>
                  <p className="mt-3 max-w-[65%] text-lg font-black leading-tight text-amber-300">{thumbWords || "HOOK"}</p>
                  <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">08:42</span>
                </div>
                <div className="mt-2.5 flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">Y!</div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-bold text-slate-900">{titleText}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{activeArchetype.shortLabel} · Just now</p>
                    {!diagnostics.titleMobileOk && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                        <ShieldAlert className="h-3 w-3" />
                        Trim to &le;55 chars for mobile feed
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {COMPETITOR_BENCHMARKS.map((comp) => (
                <div key={comp.handle} className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className={`relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br ${comp.thumbBg} p-4 text-white`}>
                    <span className="inline-block rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">OUTLIER</span>
                    <p className="mt-3 max-w-[65%] text-lg font-black leading-tight text-white">{comp.thumbTag}</p>
                    <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">{comp.dur}</span>
                  </div>
                  <div className="mt-2.5 flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">{comp.channel[0]}</div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-slate-900">{comp.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{comp.channel} · {comp.views}</p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <ThumbsUp className="h-3 w-3" />
                        Zero-overlap contrast
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: HOOK & RETENTION */}
      {section === "retention" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="studio-card space-y-3 p-5 lg:col-span-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Flame className="h-4 w-4 text-amber-500" />
              First 30-Second Hook &amp; AI-Slop Scanner
            </h2>
            <textarea rows={5} value={scriptSample} onChange={(e) => setScriptSample(e.target.value)} className="studio-input resize-none" />
            {diagnostics.slopHits.length > 0 ? (
              <p className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">
                Clichés Detected: {diagnostics.slopHits.map((s) => `"${s}"`).join(", ")} — kills 0:08 retention!
              </p>
            ) : (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-700">
                Clean cold-open hook — zero generic AI filler phrases detected.
              </p>
            )}
          </div>

          <div className="studio-card p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Zap className="h-4 w-4 text-teal-600" />
                  First-30s &amp; Full-Video Retention Diagnostics
                </h2>
                <p className="text-xs text-slate-500">Target &ge;75% at 0:30 to unlock Home Browse acceleration</p>
              </div>
              <span className="rounded-lg bg-teal-50 px-2.5 py-1 font-mono text-xs font-bold text-teal-700">Est. AVD: {diagnostics.avdEstimatePct}%</span>
            </div>

              <svg viewBox="0 0 660 205" className="mt-3 w-full">
              <defs>
                <linearGradient id="ytRetGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              <rect x="38" y="14" width="600" height="142" rx="10" fill="rgba(248,250,252,0.75)" stroke="#e2e8f0" />
              {[25, 50, 75, 100].map((v) => {
                const y = 156 - (v / 100) * 142;
                return (
                  <g key={v}>
                    <line x1="38" y1={y} x2="638" y2={y} stroke="#e2e8f0" strokeDasharray="3 4" />
                    <text x="6" y={y + 3} fill="#64748b" fontSize="10">{v}%</text>
                  </g>
                );
              })}
              <rect x="38" y="14" width="225" height="142" fill="#0d9488" fillOpacity="0.05" />
              <text x="46" y="28" fill="#0f766e" fontSize="9" fontWeight="700">FIRST 30s HOOK ZONE</text>
              {(() => {
                const len = diagnostics.retentionPoints.length - 1;
                const top10Bench = [100, 91, 86, 81, 76, 72, 69, 65, 60];
                const copycatBench = [100, 68, 52, 41, 31, 24, 19, 15, 11];
                const toLine = (vals: number[]) =>
                  diagnostics.retentionPoints
                    .map((_, idx) => {
                      const x = 38 + (idx / len) * 600;
                      const v = vals[Math.min(idx, vals.length - 1)];
                      const y = 156 - (v / 100) * 142;
                      return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    })
                    .join(" ");

                const pts = diagnostics.retentionPoints.map((p, idx) => {
                  const x = 38 + (idx / len) * 600;
                  const y = 156 - (p.pct / 100) * 142;
                  return { ...p, x, y };
                });
                const line = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
                const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} 156 L ${pts[0].x.toFixed(1)} 156 Z`;
                return (
                  <>
                    <path d={area} fill="url(#ytRetGrad)" />
                    <path d={toLine(top10Bench)} fill="none" stroke="#4f46e5" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
                    <path d={toLine(copycatBench)} fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="2 3" strokeLinecap="round" />
                    <path d={line} fill="none" stroke="#0d9488" strokeWidth="3" strokeLinecap="round" />
                    {pts.map((p) => (
                      <g key={p.t}>
                        <circle cx={p.x} cy={p.y} r="4.5" fill="#ffffff" stroke="#0d9488" strokeWidth="2.5" />
                        <text x={p.x} y={p.y - 8} textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="700">{p.pct}%</text>
                        <text x={p.x} y={176} textAnchor="middle" fill="#64748b" fontSize="9">{p.label}</text>
                      </g>
                    ))}
                  </>
                );
              })()}
              <g transform="translate(38, 192)" fontSize="9.5" fontWeight="600">
                <line x1="0" y1="0" x2="18" y2="0" stroke="#0d9488" strokeWidth="3" />
                <text x="24" y="3" fill="#0f766e">Your Channel</text>
                <line x1="120" y1="0" x2="138" y2="0" stroke="#4f46e5" strokeWidth="2" strokeDasharray="4 3" />
                <text x="144" y="3" fill="#4338ca">Top-10% YPP Benchmark</text>
                <line x1="286" y1="0" x2="304" y2="0" stroke="#f59e0b" strokeWidth="2" strokeDasharray="2 3" />
                <text x="310" y="3" fill="#b45309">Copycat AI Drop-Off</text>
              </g>
            </svg>
          </div>
        </div>
      )}

      {/* SECTION 4: HUMAN YPP REVIEWER VERDICT */}
      {section === "verdict" && (
        <div className="studio-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-teal-600" />
                Manual YouTube YPP Reviewer Simulation Verdict
              </h2>
              <p className="text-xs text-slate-500">Evaluated for {activeArchetype.label} under 2025–2027 enforcement.</p>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${verdictBadge.cls}`}>
              <Gauge className="h-4 w-4" />
              {diagnostics.reviewerScore}/100 · {verdictBadge.label}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              {
                step: "1. Inauthentic Content (July 2025 Rule)",
                ok: editorialVoiceOriginal && !diagnostics.pacingWarning,
                note:
                  editorialVoiceOriginal && !diagnostics.pacingWarning
                    ? `Original perspective + ${avgSceneSec.toFixed(1)}s visual cuts pass channel-level variance checks.`
                    : "High risk: templated or >12s static cuts fail the human Swap Test.",
              },
              {
                step: "2. Reused Content & 27-Lang Auto-Dubbing",
                ok: !diagnostics.reusedRisk,
                note: !diagnostics.reusedRisk
                  ? usesAutoDubbing
                    ? "Owned content + Expressive Auto-Dubbing approved with zero discovery penalty."
                    : "Clean ownership posture."
                  : "Warning: 3rd-party clips lack transformative commentary.",
              },
              {
                step: "3. Watch-Hour Concentration Risk",
                ok: topVideoSharePct <= 45,
                note:
                  topVideoSharePct <= 45
                    ? `Balanced catalog (${topVideoSharePct}% max video share).`
                    : `Risk: ${topVideoSharePct}% of watch hours rely on a single upload.`,
              },
              {
                step: "4. Disclosures (Synthetic, Paid Promo & COPPA)",
                ok: syntheticDisclosed && !diagnostics.paidPromoRisk,
                note:
                  syntheticDisclosed && !diagnostics.paidPromoRisk
                    ? `Disclosures clean${madeForKids ? " (COPPA Made-for-Kids mode active)" : ""}.`
                    : "Enable Altered/Synthetic and Paid Promotion Studio checkboxes before publishing.",
              },
            ].map((card) => (
              <div
                key={card.step}
                className={`rounded-xl border p-4 ${card.ok ? "border-emerald-200 bg-emerald-50/50" : "border-amber-200 bg-amber-50/60"}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{card.step}</span>
                  {card.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-amber-600" />}
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{card.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <SectionNavFooter sections={LENS_SECTIONS} activeId={section} onChange={setSection} />
    </div>
  );
};
