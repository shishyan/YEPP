import React, { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  Cpu,
  DollarSign,
  ExternalLink,
  Film,
  Layers,
  Package,
  PanelLeftOpen,
  ShieldCheck,
  Sparkles,
  Tv,
  Wand2,
  Zap,
} from "lucide-react";
import type { StudioTab } from "../types";

interface WelcomePageProps {
  onNavigateTab: (tab: StudioTab) => void;
  onRemixToVideo: (topic: string) => void;
  onToggleSidebar: () => void;
}

type ShowcaseMode = "shield" | "pipeline" | "revenue";

export const WelcomePage: React.FC<WelcomePageProps> = ({
  onNavigateTab,
  onRemixToVideo,
  onToggleSidebar,
}) => {
  const [heroTopic, setHeroTopic] = useState("Why 90% of AI Workflows Fail Without Human Review");
  const [showcase, setShowcase] = useState<ShowcaseMode>("shield");

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = heroTopic.trim() || "Why Compound Focus Beats Raw Talent";
    onRemixToVideo(clean);
  };

  return (
    <div className="space-y-10 pb-8">
      {/* SIGNATURE SPLIT HERO CARD */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0d9488] via-emerald-500 to-amber-400" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-amber-100/50 blur-3xl" />

        <div className="relative grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12">
          {/* Left Hero Column */}
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                YOUTUBE EXISTENTIAL PARTNER PROGRAM (YEPP!)
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                Open-Source Alternative to Digital Maker AI
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Build Faceless YouTube Channels Engineered to{" "}
              <span className="bg-gradient-to-r from-[#0d9488] to-emerald-600 bg-clip-text text-transparent">
                Pass YPP &amp; Compound Revenue
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600">
              One unified operating system for niche &amp; outlier discovery, multi-format faceless video synthesis, human YPP reviewer critique, 7-dimension risk auditing, and owned digital product funnels—with zero SaaS lock-in.
            </p>

            {/* Interactive Quick-Start Topic Bar */}
            <form
              onSubmit={handleQuickCreate}
              className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/90 p-2 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={heroTopic}
                onChange={(e) => setHeroTopic(e.target.value)}
                placeholder="Enter a video topic or hook to synthesize immediately..."
                className="flex-1 rounded-xl border border-transparent bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:outline-none"
              />
              <button type="submit" className="studio-btn-primary shrink-0 px-5 py-2.5">
                Create Video
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab("auditor")}
                className="studio-btn-secondary"
              >
                <ShieldCheck className="h-4 w-4 text-teal-600" />
                Audit a Channel
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("ytlens")}
                className="studio-btn-secondary"
              >
                <Tv className="h-4 w-4 text-amber-600" />
                Open YouTube Critique Lab
              </button>
              <button
                type="button"
                onClick={onToggleSidebar}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50"
              >
                <PanelLeftOpen className="h-4 w-4" />
                Show Quick Sidebar
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Zero-CTA Auto-Scrubbed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Swap-Test Scene Variance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                &le;2/Day Anti-Farm Autopilot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                OpenReel v1.2.0 + Colab L4
              </span>
            </div>
          </div>

          {/* Right Hero Column: Interactive Telemetry Showcase Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-inner">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="text-xs font-bold text-slate-800">Live Studio Telemetry</span>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                  {(
                    [
                      { id: "shield", label: "YPP Shield" },
                      { id: "pipeline", label: "5-Stage" },
                      { id: "revenue", label: "Runway" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setShowcase(tab.id)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        showcase === tab.id
                          ? "bg-teal-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {showcase === "shield" && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        @influenzian · Readiness
                      </p>
                      <div className="mt-0.5 flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-teal-700">94.2</span>
                        <span className="text-xs font-semibold text-slate-400">/ 100</span>
                      </div>
                      <span className="mt-1 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        LOW RISK · YPP-READY CLEAN
                      </span>
                    </div>
                    <svg className="h-16 w-16 -rotate-90" viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="32" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        fill="none"
                        stroke="#0d9488"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${0.942 * 201} 201`}
                      />
                    </svg>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                    {[
                      { label: "Upload Velocity (<=2/day)", val: 10 },
                      { label: "Swap-Test Visual Diversity", val: 9.2 },
                      { label: "Zero-CTA & Policy Purity", val: 10 },
                      { label: "Synthetic Disclosure Sync", val: 8.5 },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="flex justify-between text-[11px]">
                          <span className="font-medium text-slate-700">{row.label}</span>
                          <span className="font-mono font-bold text-teal-700">{row.val}/10</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
                            style={{ width: `${row.val * 10}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showcase === "pipeline" && (
                <div className="mt-4 space-y-2.5">
                  {[
                    { step: "1. Outlier Hook Synthesis", detail: "3 Test & Compare mobile titles (<=55 chars)", badge: "CTR" },
                    { step: "2. Multi-Scene Storyboard", detail: "Varied camera motions + transient 2s stamps", badge: "SWAP-OK" },
                    { step: "3. Canvas + WebAudio Preview", detail: "60fps real-time stage + 16:9 PNG poster", badge: "LIVE" },
                    { step: "4. Zero-CTA & Reviewer Check", detail: "Auto-scrubs begging & AI slop clichés", badge: "SAFE" },
                    { step: "5. OpenReel + Colab L4 Export", detail: "Cloud GPU h264_nvenc render ($0 SaaS lock-in)", badge: "CLOUD" },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{item.step}</p>
                        <p className="text-[11px] text-slate-500">{item.detail}</p>
                      </div>
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-bold text-teal-700 ring-1 ring-teal-200">
                        {item.badge}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {showcase === "revenue" && (
                <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500">Dual-Engine Month 12</p>
                      <p className="text-2xl font-extrabold text-slate-900">$15,920/mo</p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                      AdSense + Funnels
                    </span>
                  </div>
                  <svg viewBox="0 0 320 110" className="w-full">
                    <rect x="0" y="0" width="320" height="110" rx="8" fill="#f8fafc" />
                    <path
                      d="M 10 95 L 60 86 L 115 74 L 170 60 L 225 42 L 280 24 L 310 14 L 310 100 L 10 100 Z"
                      fill="#0d9488"
                      fillOpacity="0.18"
                    />
                    <path
                      d="M 10 95 L 60 86 L 115 74 L 170 60 L 225 42 L 280 24 L 310 14"
                      fill="none"
                      stroke="#0d9488"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M 10 98 L 60 93 L 115 86 L 170 76 L 225 65 L 280 54 L 310 46"
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  </svg>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span className="font-semibold text-teal-700">Solid: Blended Total</span>
                    <span className="font-semibold text-amber-700">Dashed: Digital Products</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* EXECUTIVE PROOF STRIP */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { val: "6 Formats", label: "Multi-Scene, Shorts, Whiteboard, Podcast, Avatar, Loop", icon: Film },
          { val: "7 Safeguards", label: "Live TubeShield YPP & Human Reviewer Compliance", icon: ShieldCheck },
          { val: "12+ Niches", label: "42+ Benchmarked Channels, Outliers & Multi-Trend Map", icon: Compass },
          { val: "$0 Lock-In", label: "Open-Source Python + React + Colab L4 Cloud Render", icon: Cpu },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.val} className="studio-card flex items-start gap-3 p-4">
              <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700 ring-1 ring-teal-200/70">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-slate-900">{stat.val}</p>
                <p className="mt-0.5 text-xs text-slate-500">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* 4-STEP WORKFLOW */}
      <section className="studio-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              How Creators Operate Inside YEPP!
            </h2>
            <p className="text-xs text-slate-500">
              A repeatable four-stage operating loop built for sustainable monetization.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("dashboard")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-900"
          >
            Open Live Command Center
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">
          {[
            { num: "01", title: "Validate Niche & Outliers", desc: "Spot 3x–10x outlier hooks and rising RPM quadrants before writing a single word.", tab: "research" as StudioTab },
            { num: "02", title: "Synthesize & Test CTR", desc: "Generate multi-scene visuals, WebAudio soundtracks, 3 Test & Compare titles, and 16:9 PNG posters.", tab: "video" as StudioTab },
            { num: "03", title: "Simulate Human YPP Review", desc: "Score 7 compliance dimensions, scrub AI-slop clichés, and preview the YouTube Home feed.", tab: "ytlens" as StudioTab },
            { num: "04", title: "Schedule & Monetize", desc: "Queue <=2/day Autopilot releases with 24h review buffers and attach eBooks or planners.", tab: "products" as StudioTab },
          ].map((step) => (
            <button
              key={step.num}
              type="button"
              onClick={() => onNavigateTab(step.tab)}
              className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left transition hover:border-teal-400 hover:bg-white hover:shadow-sm"
            >
              <span className="font-mono text-xs font-extrabold text-teal-600">STEP {step.num}</span>
              <h3 className="mt-1.5 text-sm font-bold text-slate-900 group-hover:text-teal-700">
                {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 8-MODULE PLATFORM SUITE GRID */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Complete Creator &amp; Monetization Platform
            </h2>
            <p className="text-xs text-slate-500">
              Jump directly into any studio module from the top business menu or cards below.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { tab: "dashboard" as StudioTab, title: "Command Center", desc: "Dual-engine revenue forecast, 12-niche quadrant & YPP Dual-Gate eligibility tracker.", icon: BarChart3, tag: "Analytics" },
            { tab: "ytlens" as StudioTab, title: "YouTube Critique Lab", desc: "4-step manual reviewer simulation, AI-slop scanner, retention chart & feed mockup.", icon: Tv, tag: "Reviewer Lens" },
            { tab: "video" as StudioTab, title: "Faceless Video Studio", desc: "60fps Canvas player, WebAudio synth, Test & Compare titles & 16:9 PNG poster export.", icon: Film, tag: "Production" },
            { tab: "auditor" as StudioTab, title: "7-Dim YEPP! Auditor", desc: "7-axis Radar chart, Recent-16 vs Median bars, CSV custom audit & .md export.", icon: ShieldCheck, tag: "Compliance" },
            { tab: "research" as StudioTab, title: "Research & Outliers", desc: "Faceless directory, 3x–10x outlier bars & 3-topic multi-trend overlay chart.", icon: Compass, tag: "Discovery" },
            { tab: "coach" as StudioTab, title: "Executable AI Coach", desc: "Plain-English strategy chat generating 1-click runnable studio Action Cards.", icon: Bot, tag: "Assistant" },
            { tab: "autopilot" as StudioTab, title: "YPP-Safe Autopilot", desc: "Batch topic calendar enforcing <=2/day anti-farm upload density & 24h buffers.", icon: CalendarClock, tag: "Automation" },
            { tab: "products" as StudioTab, title: "Digital Product Suite", desc: "eBook, planner, CSV & storefront builders + 4-stage funnel waterfall analyzer.", icon: Package, tag: "Monetization" },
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
                    <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700 ring-1 ring-teal-200/70">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {mod.tag}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-sm font-bold text-slate-900 group-hover:text-teal-700">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{mod.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                  Launch Module
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* COMPARISON MATRIX */}
      <section className="studio-card overflow-hidden p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <Layers className="h-5 w-5 text-teal-600" />
              Why Creators Choose YEPP! Over Paid SaaS Suites
            </h2>
            <p className="text-xs text-slate-500">
              Full workflow parity with Digital Maker AI plus built-in YouTube Partner Program survival engineering.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("prompts")}
            className="studio-btn-secondary px-3 py-1.5 text-xs"
          >
            <Wand2 className="h-3.5 w-3.5 text-teal-600" />
            View MCP &amp; 7-Platform Prompts
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-4 py-3 font-bold">Capability</th>
                <th className="px-4 py-3 font-extrabold text-teal-800">YEPP! Open Suite</th>
                <th className="px-4 py-3 font-semibold">Digital Maker AI ($799/yr)</th>
                <th className="px-4 py-3 font-semibold">Generic AI Video Tools</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {[
                ["6 Faceless Formats + Character Vault", "Included ($0)", "Ultimate Tier", "Partial"],
                ["7-Dimension YPP Existential Audit + Radar", "Included + Custom CSV", "Basic Stats Only", "None"],
                ["YouTube Manual Reviewer & AI-Slop Critic", "Built-In Lab", "None", "None"],
                ["Test & Compare Titles + Live 16:9 PNG Poster", "3 Variants + Export", "Basic Thumbnails", "None"],
                ["Zero-CTA & <=2/day Anti-Farm Autopilot", "Enforced by Code", "Unbounded Posting", "None"],
                ["MCP Server (HTTP + Stdio) & Browser Extension", "Open Source (8 Tools)", "Closed Cloud Key", "None"],
              ].map(([cap, yepp, dm, gen]) => (
                <tr key={cap} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{cap}</td>
                  <td className="px-4 py-3 font-bold text-teal-700">{yepp}</td>
                  <td className="px-4 py-3 text-slate-600">{dm}</td>
                  <td className="px-4 py-3 text-slate-500">{gen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BUSINESS FOOTER */}
      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 text-xs text-slate-500">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#0d9488] to-emerald-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-bold text-slate-800">YEPP! — YouTube Existential Partner Program</span>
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
            Digital Products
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
