import React, { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  DollarSign,
  Download,
  ExternalLink,
  Film,
  Layers,
  Package,
  ShieldCheck,
  Sparkles,
  Tv,
  Wand2,
  Zap,
} from "lucide-react";
import { isStandaloneFileMode } from "../api";
import {
  CREATOR_ARCHETYPES,
  type CreatorArchetype,
  type StudioTab,
} from "../types";
import { ArchetypeRevenueStackChart } from "./ComplementaryCharts";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface WelcomePageProps {
  archetype: CreatorArchetype;
  onChangeArchetype: (a: CreatorArchetype) => void;
  onNavigateTab: (tab: StudioTab, section?: string) => void;
  onRemixToVideo: (topic: string) => void;
  onOpenOfflineModal?: () => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

const WELCOME_SECTIONS: FlowSection[] = [
  { id: "overview", label: "Overview", badge: "Start" },
  { id: "channels", label: "8 Channel Types" },
  { id: "policies", label: "2026 Policies", badge: "New" },
  { id: "suite", label: "Full Platform" },
];

type ShowcaseMode = "shield" | "pipeline" | "revenue";

export const WelcomePage: React.FC<WelcomePageProps> = ({
  archetype,
  onChangeArchetype,
  onNavigateTab,
  onRemixToVideo,
  onOpenOfflineModal,
  activeSection,
  onSectionChange,
}) => {
  const [localSection, setLocalSection] = useState<string>("overview");
  const section = activeSection ?? localSection;
  const setSection = (next: string) => {
    setLocalSection(next);
    onSectionChange?.(next);
  };
  const [heroTopic, setHeroTopic] = useState("How to Structure a High-Retention Video Essay in 2026");
  const [showcase, setShowcase] = useState<ShowcaseMode>("shield");

  const activeArchetype =
    CREATOR_ARCHETYPES.find((a) => a.id === archetype) ?? CREATOR_ARCHETYPES[0];

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = heroTopic.trim() || "High-Retention Creator Framework";
    onRemixToVideo(clean);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Section Stepper */}
      <SectionFlowBar
        sections={WELCOME_SECTIONS}
        activeId={section}
        onChange={setSection}
        rightSlot={
          <span className="hidden text-xs font-semibold text-teal-700 md:inline">
            Profile: {activeArchetype.shortLabel}
          </span>
        }
      />

      {/* SECTION 1: OVERVIEW & HERO CARD */}
      {section === "overview" && (
        <div className="space-y-6">
          <section className="relative overflow-hidden rounded-3xl border-2 border-white bg-gradient-to-b from-white/[0.92] to-slate-50/[0.78] shadow-[0_2px_4px_rgba(15,23,42,0.06),0_14px_34px_-6px_rgba(15,23,42,0.12),0_26px_50px_-14px_rgba(15,23,42,0.09),0_0_0_1px_rgba(15,23,42,0.055)] backdrop-blur-md">
            <div className="relative grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300/85 bg-white/[0.76] px-3 py-1 text-xs font-bold text-slate-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                    UNIVERSAL YOUTUBE &amp; YPP OPERATING SYSTEM
                  </span>
                  <span className="rounded-full border border-slate-200/85 bg-white/[0.76] px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                    2025–2027 Policies
                  </span>
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                  Built for Every YouTube Creator to{" "}
                  <span className="text-teal-700">
                    Pass YPP &amp; Scale Revenue
                  </span>
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-slate-700">
                  Whether you run an on-camera channel, video podcast, gaming stream, music/devotional label, shopping review brand, or faceless studio—YEPP! unifies production,{" "}
                  <strong>Inauthentic vs. Reused Content</strong> audits, 3-minute Shorts, 27-language auto-dubbing checks, and multi-rail monetization.
                </p>

                <form
                  onSubmit={handleQuickCreate}
                  className="flex flex-col gap-2.5 rounded-2xl border-2 border-white bg-slate-50/[0.80] p-2 shadow-[0_4px_12px_-2px_rgba(15,23,42,0.08),0_0_0_1px_rgba(15,23,42,0.05)] sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={heroTopic}
                    onChange={(e) => setHeroTopic(e.target.value)}
                    placeholder="Enter a video topic, podcast angle, or 3-min Short hook..."
                    className="flex-1 rounded-xl border border-slate-200/90 bg-white/[0.86] px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                  <button type="submit" className="studio-btn-primary shrink-0 px-5 py-2.5">
                    Create Blueprint
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigateTab("ytlens")}
                    className="studio-btn-secondary"
                  >
                    <Tv className="h-4 w-4 text-teal-700" />
                    2026 Policy &amp; Critique Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab("auditor")}
                    className="studio-btn-secondary"
                  >
                    <ShieldCheck className="h-4 w-4 text-indigo-700" />
                    Audit Any @Channel
                  </button>
                  {!isStandaloneFileMode() && (
                    <a
                      href="./downloads/YEPP-Offline-Standalone.html"
                      download="YEPP-Offline-Standalone.html"
                      className="studio-btn-dashed"
                    >
                      <Download className="h-4 w-4 text-slate-600" />
                      Direct Download Offline (.html)
                    </a>
                  )}
                  {onOpenOfflineModal && (
                    <button
                      type="button"
                      onClick={onOpenOfflineModal}
                      className="studio-btn-dashed"
                    >
                      <Download className="h-4 w-4 text-slate-600" />
                      Offline Bundle (.zip / PWA)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSection("channels")}
                    className="text-xs font-bold text-teal-800 hover:underline"
                  >
                    Switch Channel Type ({activeArchetype.shortLabel}) →
                  </button>
                </div>
              </div>

              {/* Interactive Live Telemetry Card */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border-2 border-white bg-slate-50/[0.78] p-4 shadow-[0_6px_18px_-3px_rgba(15,23,42,0.09),0_1px_3px_rgba(15,23,42,0.05),0_0_0_1px_rgba(15,23,42,0.05)]">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                      <span className="text-xs font-bold text-slate-800">
                        {activeArchetype.shortLabel} Telemetry
                      </span>
                    </div>
                    <div className="inline-flex rounded-lg border border-slate-200/85 bg-white/[0.78] p-0.5 text-[11px]">
                      {(
                        [
                          { id: "shield", label: "YPP Shield" },
                          { id: "pipeline", label: "Packaging" },
                          { id: "revenue", label: "Monetization" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setShowcase(tab.id)}
                          className={`rounded-md border px-2.5 py-1 font-semibold transition ${
                            showcase === tab.id
                              ? "border-teal-600/55 bg-teal-500/[0.12] text-teal-900"
                              : "border-transparent text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {showcase === "shield" && (
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between studio-subcard p-3.5">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Channel Survival Index
                          </p>
                          <div className="mt-0.5 flex items-baseline gap-2">
                            <span className="text-3xl font-extrabold text-teal-700">94.2</span>
                            <span className="text-xs font-semibold text-indigo-700">· A+ Originality</span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <span className="inline-block rounded-full bg-teal-50/90 px-2 py-0.5 text-[10px] font-bold text-teal-800 ring-1 ring-teal-200">
                              INAUTHENTIC SAFE
                            </span>
                            <span className="inline-block rounded-full bg-indigo-50/90 px-2 py-0.5 text-[10px] font-bold text-indigo-800 ring-1 ring-indigo-200">
                              2027 8Kh READY
                            </span>
                            <span className="inline-block rounded-full bg-amber-50/90 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                              MULTI-RAIL
                            </span>
                          </div>
                        </div>
                        <svg className="h-16 w-16 -rotate-90" viewBox="0 0 80 80">
                          <circle cx="40" cy="40" r="32" fill="none" stroke="#e2e8f0" strokeWidth="7" />
                          <circle
                            cx="40"
                            cy="40"
                            r="32"
                            fill="none"
                            stroke="#0d9488"
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={`${0.942 * 201} 201`}
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="23"
                            fill="none"
                            stroke="#4f46e5"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={`${0.86 * 144.5} 144.5`}
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="15"
                            fill="none"
                            stroke="#f59e0b"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeDasharray={`${0.78 * 94.2} 94.2`}
                          />
                        </svg>
                      </div>
                      <div className="studio-subcard p-3 text-xs text-slate-600">
                        <p className="font-bold text-indigo-900">Active Policy Focus:</p>
                        <p className="mt-0.5">{activeArchetype.primaryPolicyFocus}</p>
                      </div>
                    </div>
                  )}

                  {showcase === "pipeline" && (
                    <div className="mt-4 space-y-2">
                      {[
                        { title: "Watch-Time Test & Compare", note: "3 Title/Poster variants scored for session depth", dot: "bg-teal-500" },
                        { title: "3-Min Vertical Shorts (<=180s)", note: "Narrative arc without abrupt cut-offs", dot: "bg-indigo-500" },
                        { title: "27-Lang Expressive Auto-Dub", note: "Zero discovery penalty on original channels", dot: "bg-amber-500" },
                      ].map((row) => (
                        <div key={row.title} className="studio-subcard flex items-start gap-2.5 p-3">
                          <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${row.dot}`} />
                          <div>
                            <p className="text-xs font-bold text-slate-900">{row.title}</p>
                            <p className="text-[11px] text-slate-500">{row.note}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {showcase === "revenue" && (
                    <div className="mt-4 space-y-2.5 studio-subcard p-4">
                      <p className="text-xs font-bold text-slate-800">Active Monetization Rails</p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeArchetype.monetizationRails.map((rail, rIdx) => {
                          const pillCls =
                            rIdx % 3 === 0
                              ? "bg-teal-50/90 text-teal-800 ring-teal-200"
                              : rIdx % 3 === 1
                                ? "bg-indigo-50/90 text-indigo-800 ring-indigo-200"
                                : "bg-amber-50/90 text-amber-800 ring-amber-200";
                          return (
                            <span
                              key={rail}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${pillCls}`}
                            >
                              {rail}
                            </span>
                          );
                        })}
                      </div>
                      <p className="pt-1 text-[11px] text-slate-500">
                        Tracks Tier 1 (500 subs / 3Kh), Tier 2 (1K / 4Kh), and 2027 Future-Proof (8Kh / 20M Shorts) milestones.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Originality & Finite Time Manifesto Banner */}
          <section className="rounded-2xl border-2 border-white bg-gradient-to-b from-white/[0.90] to-teal-50/[0.45] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_10px_24px_-4px_rgba(15,23,42,0.10),0_0_0_1px_rgba(13,148,136,0.18)] backdrop-blur-md">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-800">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  The First Law of YouTube &amp; 2027 YPP Survival
                </span>
                <h2 className="text-base font-extrabold text-slate-900">
                  Be Unmistakably Yourself &mdash; Never Spend Your Priceless Time Living Another Creator&apos;s Dream
                </h2>
                <p className="max-w-3xl text-xs leading-relaxed text-slate-700">
                  YouTube exists for authentic self-expression. Copying another channel&apos;s script or format doesn&apos;t just waste finite hours you could spend crafting your own version &mdash; it is also the #1 trigger for July 2025 <strong>Inauthentic Content</strong> demonetization. Run YEPP! completely offline anywhere via Portable HTML or PWA.
                </p>
              </div>
              {onOpenOfflineModal && (
                <button
                  type="button"
                  onClick={onOpenOfflineModal}
                  className="studio-btn-dashed shrink-0 px-4 py-2 text-xs"
                >
                  <Download className="h-4 w-4" />
                  Get Offline Copy
                </button>
              )}
            </div>
          </section>

          {/* Compact 4-Metric Multi-Color Proof Strip */}
          <TriColorKpiStrip
            items={[
              {
                label: "Creator Coverage",
                value: "8 Channel Types",
                sub: "On-Camera, Podcasts, Gaming, Music, Shopping, Kids & Faceless",
                color: "teal",
                pct: 95,
              },
              {
                label: "Compliance Horizon",
                value: "2025–27 Policies",
                sub: "Inauthentic vs. Reused Content + 8Kh 2027 Threshold Ready",
                color: "indigo",
                pct: 92,
              },
              {
                label: "Format Expansion",
                value: "3-Min Shorts + Dubs",
                sub: "180s Shorts pacing & 27-language Auto-Dubbing checks",
                color: "amber",
                pct: 88,
              },
              {
                label: "Monetization Stack",
                value: "5+ Revenue Rails",
                sub: "AdSense, Shopping Affiliate, Live Jewels, Memberships & Funnels",
                color: "sky",
                pct: 90,
              },
            ]}
          />
        </div>
      )}

      {/* SECTION 2: 8 YOUTUBE CHANNEL TYPES */}
      {section === "channels" && (
        <div className="space-y-5">
          <ArchetypeRevenueStackChart
            activeArchetype={archetype}
            onSelectArchetype={onChangeArchetype}
          />
          <section className="studio-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Select Your YouTube Channel Archetype
              </h2>
              <p className="text-xs text-slate-500">
                Tailors policy checks, monetization rails, and studio presets across the entire platform.
              </p>
            </div>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 ring-1 ring-teal-200">
              Active: {activeArchetype.label}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {CREATOR_ARCHETYPES.map((item) => {
              const selected = item.id === archetype;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeArchetype(item.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-teal-600/65 bg-teal-500/[0.10]"
                      : "border-slate-300/60 bg-white/[0.14] hover:border-teal-600/45 hover:bg-white/[0.22]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">{item.label}</span>
                      {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.description}</p>
                  </div>
                  <div className="mt-3 space-y-2 border-t border-slate-300/55 pt-3">
                    <div className="flex flex-wrap gap-1">
                      {item.monetizationRails.slice(0, 3).map((r) => (
                        <span key={r} className="rounded border border-slate-300/65 bg-white/[0.16] px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {r}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] font-medium text-teal-800">{item.primaryPolicyFocus}</p>
                  </div>
                </button>
              );
            })}
          </div>
          </section>
        </div>
      )}

      {/* SECTION 3: 2025-2027 YOUTUBE POLICIES */}
      {section === "policies" && (
        <section className="studio-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                2025–2027 YouTube &amp; YPP Policy Intelligence Built In
              </h2>
              <p className="text-xs text-slate-500">
                Every policy update translated into concrete pre-flight safeguards inside YEPP!.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("ytlens")}
              className="studio-btn-secondary px-3.5 py-1.5 text-xs"
            >
              Test Your Video Against These Policies →
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                badge: "JULY 2025 POLICY",
                title: "Inauthentic Content (Renamed from Repetitious)",
                body: "Channel-level enforcement against mass-produced, templated AI/slideshow uploads. AI tools are 100% allowed when paired with original perspective and visual variance.",
              },
              {
                badge: "CLIPS & REACTIONS",
                title: "Reused Content Distinction",
                body: "Third-party movie clips, podcasts, sports, or silent gameplay without transformative human commentary fail YPP—even when auto-dubbed or cropped.",
              },
              {
                badge: "FEB 2027 THRESHOLD",
                title: "Doubled AdSense Bar (8,000h / 20M Shorts)",
                body: "Track both today's Tier 1 (500 subs / 3Kh) & Tier 2 (1K / 4Kh / 10M) AND the upcoming Feb 2027 doubled AdSense entry bar inside Command Center.",
              },
              {
                badge: "SHORTS EXPANSION",
                title: "3-Minute Shorts (<=180s) & Targeted Ads",
                body: "Supports up to 180s vertical storytelling, music licensing clearance, and avoids dead-Short impression drag.",
              },
              {
                badge: "GLOBAL REACH",
                title: "27-Language Expressive Auto-Dubbing",
                body: "Native YouTube auto-dubbing brings zero discovery penalty on owned videos; custom studio audio tracks override automatic dubs seamlessly.",
              },
              {
                badge: "PACKAGING & NEW RAILS",
                title: "Watch-Time Test & Compare + Shopping / Jewels",
                body: "Native A/B testing optimizes for Watch-Time Share (not empty clickbait). Unlocks Shopping Affiliates, Vertical Live Jewels, Hype, and Paid Promo flags.",
              },
            ].map((pol) => (
              <div key={pol.title} className="studio-subcard p-4">
                <span className="rounded-full border border-dashed border-teal-600/45 bg-white/[0.16] px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                  {pol.badge}
                </span>
                <h3 className="mt-2.5 text-sm font-bold text-slate-900">{pol.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{pol.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 4: FULL PLATFORM SUITE */}
      {section === "suite" && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { tab: "dashboard" as StudioTab, title: "Command Center", desc: "YPP Tier 1/2/2027 gates, multi-rail revenue & 12-niche quadrant.", icon: BarChart3, tag: "Analytics" },
              { tab: "ytlens" as StudioTab, title: "YouTube Critique Lab", desc: "4-step policy & reviewer simulator, AI-slop scanner & feed preview.", icon: Tv, tag: "Policies" },
              { tab: "video" as StudioTab, title: "Video Studio", desc: "3-step creator flow, 60fps Canvas, WebAudio, Test & Compare & PNG.", icon: Film, tag: "Production" },
              { tab: "auditor" as StudioTab, title: "7-Dim YEPP! Auditor", desc: "7-axis Radar, Recent-16 vs Median bars & Custom CSV audit.", icon: ShieldCheck, tag: "Compliance" },
              { tab: "research" as StudioTab, title: "Channel & Outlier Hub", desc: "All-format channel benchmark, 3x–10x outliers & 3-trend overlay.", icon: Compass, tag: "Discovery" },
              { tab: "coach" as StudioTab, title: "AI Strategy Coach", desc: "Plain-English strategy chat generating runnable Action Cards.", icon: Bot, tag: "Assistant" },
              { tab: "autopilot" as StudioTab, title: "YPP-Safe Autopilot", desc: "Batch topic calendar enforcing <=2/day cadence & 24h buffers.", icon: CalendarClock, tag: "Schedule" },
              { tab: "products" as StudioTab, title: "Shopping & Products", desc: "Digital assets + Shopping Affiliate & funnel waterfall analyzer.", icon: Package, tag: "Monetization" },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.tab}
                  type="button"
                  onClick={() => onNavigateTab(mod.tab)}
                  className="studio-card group flex flex-col justify-between p-5 text-left transition hover:-translate-y-0.5 hover:border-teal-400"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="rounded-xl border border-teal-600/35 bg-teal-500/[0.08] p-2.5 text-teal-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full border border-slate-300/65 bg-white/[0.16] px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {mod.tag}
                      </span>
                    </div>
                    <h3 className="mt-3.5 text-sm font-bold text-slate-900 group-hover:text-teal-700">
                      {mod.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{mod.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                    Open Tool
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="studio-card overflow-hidden p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <Layers className="h-4 w-4 text-teal-600" />
                YEPP! vs. Digital Maker AI &amp; Legacy Tools
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab("prompts")}
                className="studio-btn-secondary px-3 py-1.5 text-xs"
              >
                <Wand2 className="h-3.5 w-3.5 text-teal-600" />
                AI Prompts &amp; MCP Server
              </button>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-300/70 bg-white/[0.16] text-slate-600">
                    <th className="px-4 py-2.5 font-bold">Capability</th>
                    <th className="px-4 py-2.5 font-extrabold text-teal-800">YEPP! Universal OS</th>
                    <th className="px-4 py-2.5 font-semibold">Digital Maker AI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {[
                    ["Channel Coverage", "All 8 Types (On-Camera, Podcasts, Gaming, Music, Shopping, Kids, Faceless)", "Faceless Only"],
                    ["2025–2027 Policy Coverage", "Inauthentic vs. Reused + 8Kh 2027 Gate + Auto-Dubbing + Paid Promo", "Basic Stats Only"],
                    ["Watch-Time Test & Compare", "3 Variants + 16:9 Thumbnail PNG + Home Feed Preview", "Basic Thumbnails"],
                    ["Price & Openness", "$0 Open Source + Local FastAPI + 8-Tool MCP + Extension", "$249–$799/yr Closed SaaS"],
                  ].map(([c, y, d]) => (
                    <tr key={c}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{c}</td>
                      <td className="px-4 py-2.5 font-bold text-teal-700">{y}</td>
                      <td className="px-4 py-2.5 text-slate-500">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Section Navigation Footer */}
      <SectionNavFooter sections={WELCOME_SECTIONS} activeId={section} onChange={setSection} />

      {/* Compact Business Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-white bg-gradient-to-b from-white/[0.90] to-slate-50/[0.76] px-6 py-4 text-xs text-slate-600 shadow-[0_8px_22px_-4px_rgba(15,23,42,0.10),0_2px_6px_rgba(15,23,42,0.05),0_0_0_1px_rgba(15,23,42,0.055)] backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-600/40 bg-teal-500/[0.10] text-teal-700">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-bold text-slate-800">YEPP! — Universal YouTube Creator &amp; YPP OS</span>
          <span>· MIT Open Source</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab("prompts")}
            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-900"
          >
            <Zap className="h-3.5 w-3.5" />
            MCP Integration
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("products")}
            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-900"
          >
            <DollarSign className="h-3.5 w-3.5" />
            Monetization
          </button>
          <a
            href="https://github.com/shishyan/YEPP"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-teal-700"
          >
            GitHub Repository
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </footer>
    </div>
  );
};
