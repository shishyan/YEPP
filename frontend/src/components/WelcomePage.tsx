import React, { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  ExternalLink,
  Film,
  Package,
  ShieldCheck,
  Tv,
  Wand2,
  X,
} from "lucide-react";
import { isStandaloneFileMode } from "../api";
import {
  CREATOR_ARCHETYPES,
  type CreatorArchetype,
  type StudioTab,
} from "../types";

interface WelcomePageProps {
  archetype: CreatorArchetype;
  onChangeArchetype: (a: CreatorArchetype) => void;
  onNavigateTab: (tab: StudioTab, section?: string) => void;
  onRemixToVideo: (topic: string) => void;
  onOpenOfflineModal?: () => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

type GoalKey = "check" | "create" | "grow";

interface GoalChoice {
  key: GoalKey;
  title: string;
  summary: string;
  accentBorder: string;
  iconBg: string;
  icon: React.FC<{ className?: string }>;
  tools: Array<{
    tab: StudioTab;
    section?: string;
    label: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
  }>;
}

const GOAL_CHOICES: GoalChoice[] = [
  {
    key: "check",
    title: "1. Check a Channel or Video",
    summary:
      "Audit any @channel for YPP policy risks, pre-check a video before upload, or track watch-hour gates.",
    accentBorder: "border-t-4 border-t-teal-600",
    iconBg: "bg-teal-50 text-teal-700",
    icon: ShieldCheck,
    tools: [
      {
        tab: "auditor",
        section: "scorecard",
        label: "Channel Audit",
        desc: "Score any @handle or custom CSV list across 7 YPP policy dimensions.",
        icon: ShieldCheck,
      },
      {
        tab: "ytlens",
        section: "policy",
        label: "Pre-Upload Check",
        desc: "Verify AI disclosures, title packaging, and hook pacing before publishing.",
        icon: Tv,
      },
      {
        tab: "dashboard",
        section: "gates",
        label: "YPP Progress",
        desc: "Track 4,000h / 8,000h watch hours, Shorts views, and revenue forecast.",
        icon: BarChart3,
      },
    ],
  },
  {
    key: "create",
    title: "2. Draft & Schedule Videos",
    summary:
      "Build a script and scene preview, schedule uploads at a safe pace (≤2/day), or generate AI prompts.",
    accentBorder: "border-t-4 border-t-indigo-600",
    iconBg: "bg-indigo-50 text-indigo-700",
    icon: Film,
    tools: [
      {
        tab: "video",
        section: "brief",
        label: "Video Builder",
        desc: "Write a script, preview scenes on canvas, and export a 16:9 thumbnail.",
        icon: Film,
      },
      {
        tab: "autopilot",
        section: "calendar",
        label: "Upload Schedule",
        desc: "Plan releases with a 24h review buffer and daily upload cap guardrails.",
        icon: CalendarClock,
      },
      {
        tab: "prompts",
        section: "compiler",
        label: "Prompt Builder",
        desc: "Generate clean prompts for Claude, ChatGPT, Gemini, or Google Flow.",
        icon: Wand2,
      },
    ],
  },
  {
    key: "grow",
    title: "3. Find Ideas & Plan Revenue",
    summary:
      "Spot outlier videos in your niche, ask a channel strategy question, or build digital products.",
    accentBorder: "border-t-4 border-t-amber-600",
    iconBg: "bg-amber-50 text-amber-700",
    icon: Compass,
    tools: [
      {
        tab: "research",
        section: "channels",
        label: "Niche Research",
        desc: "Compare reference channels, 5x+ outlier videos, and topic trends.",
        icon: Compass,
      },
      {
        tab: "coach",
        section: "chat",
        label: "Strategy Q&A",
        desc: "Ask a question about your channel and get concrete next steps.",
        icon: Bot,
      },
      {
        tab: "products",
        section: "builder",
        label: "Revenue & Products",
        desc: "Draft downloadable guides and estimate Shopping/affiliate funnels.",
        icon: Package,
      },
    ],
  },
];

export const WelcomePage: React.FC<WelcomePageProps> = ({
  archetype,
  onChangeArchetype,
  onNavigateTab,
  onRemixToVideo,
  onOpenOfflineModal,
}) => {
  const [selectedGoal, setSelectedGoal] = useState<GoalKey | null>(null);
  const [auditHandle, setAuditHandle] = useState("@influenzian");
  const [draftTopic, setDraftTopic] = useState("How to avoid Inauthentic Content flags");
  const [policyOpen, setPolicyOpen] = useState(false);

  const activeGoal = GOAL_CHOICES.find((g) => g.key === selectedGoal) ?? null;

  const handleQuickAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = auditHandle.trim() || "@influenzian";
    try {
      localStorage.setItem("yepp_pending_audit_handle", cleaned);
    } catch {
      // ignore storage errors
    }
    onNavigateTab("auditor", "scorecard");
  };

  const handleQuickDraft = (e: React.FormEvent) => {
    e.preventDefault();
    onRemixToVideo(draftTopic.trim() || "How to avoid Inauthentic Content flags");
  };

  return (
    <div className="space-y-6">
      {/* Top Prompt + Channel Format Switcher */}
      <section className="studio-card p-6 sm:p-7">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Where would you like to start?
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Pick one goal below to open the right tool — instead of looking at everything at once.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-slate-500">Channel type:</span>
          {CREATOR_ARCHETYPES.map((a) => {
            const active = a.id === archetype;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onChangeArchetype(a.id)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-teal-600 bg-teal-50 text-teal-900"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {a.shortLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* Level 1: 3 Clear Goal Choices */}
      <section aria-label="Start choices" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {GOAL_CHOICES.map((goal) => {
          const Icon = goal.icon;
          const isSelected = selectedGoal === goal.key;
          return (
            <button
              key={goal.key}
              type="button"
              data-testid={`start-choice-${goal.key}`}
              onClick={() => setSelectedGoal(isSelected ? null : goal.key)}
              className={`studio-card group flex flex-col justify-between p-5 text-left ${goal.accentBorder} ${
                isSelected ? "ring-2 ring-teal-600/45" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${goal.iconBg}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                      <Check className="h-3 w-3" />
                      Selected
                    </span>
                  )}
                </div>
                <h2 className="mt-4 text-base font-extrabold text-slate-900 group-hover:text-teal-800">
                  {goal.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {goal.summary}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                {isSelected ? "Hide tools" : "Choose from 3 tools"}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Level 2: Focused Drill-Down Tray (Shown Only After Picking a Goal) */}
      {activeGoal && (
        <section
          data-testid="start-drilldown-panel"
          className="studio-card space-y-5 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">{activeGoal.title}</h3>
              <p className="text-xs text-slate-600">
                Select one tool to drill in, or use the quick-start field below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedGoal(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Clear selection
            </button>
          </div>

          {activeGoal.key === "check" && (
            <form
              onSubmit={handleQuickAudit}
              className="studio-subcard flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center"
            >
              <label htmlFor="quick-audit-input" className="text-xs font-bold text-slate-700 sm:shrink-0">
                Quick Channel Audit:
              </label>
              <input
                id="quick-audit-input"
                type="text"
                value={auditHandle}
                onChange={(e) => setAuditHandle(e.target.value)}
                placeholder="Enter @handle (e.g. @influenzian)"
                className="studio-input flex-1 py-1.5 text-xs"
              />
              <button type="submit" className="studio-btn-primary shrink-0 px-4 py-2 text-xs">
                Open Channel Audit
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {activeGoal.key === "create" && (
            <form
              onSubmit={handleQuickDraft}
              className="studio-subcard flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center"
            >
              <label htmlFor="quick-draft-input" className="text-xs font-bold text-slate-700 sm:shrink-0">
                Quick Video Topic:
              </label>
              <input
                id="quick-draft-input"
                type="text"
                value={draftTopic}
                onChange={(e) => setDraftTopic(e.target.value)}
                placeholder="Enter a video topic or hook..."
                className="studio-input flex-1 py-1.5 text-xs"
              />
              <button type="submit" className="studio-btn-primary shrink-0 px-4 py-2 text-xs">
                Open Video Builder
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {activeGoal.tools.map((tool) => {
              const ToolIcon = tool.icon;
              return (
                <button
                  key={tool.tab}
                  type="button"
                  data-testid={`drill-tool-${tool.tab}`}
                  onClick={() => onNavigateTab(tool.tab, tool.section)}
                  className="studio-subcard group flex flex-col justify-between p-4 text-left hover:border-teal-400 hover:bg-white"
                >
                  <div>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <ToolIcon className="h-4 w-4" />
                    </div>
                    <h4 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-teal-800">
                      {tool.label}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{tool.desc}</p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                    Open tool
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Quiet Bottom Reference & Offline Download Strip */}
      <section className="studio-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPolicyOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-teal-800"
          >
            {policyOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            2025–2027 YPP Policy Quick Reference
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {!isStandaloneFileMode() && (
              <a
                href="./downloads/YEPP-Offline-Standalone.html"
                download="YEPP-Offline-Standalone.html"
                className="studio-btn-dashed px-3 py-1.5 text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Save Standalone HTML
              </a>
            )}
            {onOpenOfflineModal && (
              <button
                type="button"
                onClick={onOpenOfflineModal}
                className="studio-btn-secondary px-3 py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5 text-teal-700" />
                Download Offline Copy (.html / .zip)
              </button>
            )}
          </div>
        </div>

        {policyOpen && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-3 text-xs text-slate-700 sm:grid-cols-2 lg:grid-cols-4">
            <div className="studio-subcard p-3">
              <p className="font-bold text-slate-900">Inauthentic vs. Reused Content</p>
              <p className="mt-1 leading-relaxed text-slate-600">
                Avoid mass-templated videos or unedited re-clips; add distinct structure, commentary, and pacing.
              </p>
            </div>
            <div className="studio-subcard p-3">
              <p className="font-bold text-slate-900">AI &amp; Sponsor Disclosures</p>
              <p className="mt-1 leading-relaxed text-slate-600">
                Check Studio&apos;s Altered / Synthetic Media flag for realistic AI media and Paid Promotion for sponsors.
              </p>
            </div>
            <div className="studio-subcard p-3">
              <p className="font-bold text-slate-900">3-Minute Shorts</p>
              <p className="mt-1 leading-relaxed text-slate-600">
                Vertical or square Shorts can run up to 180 seconds; keep pacing tight rather than padding loops.
              </p>
            </div>
            <div className="studio-subcard p-3">
              <p className="font-bold text-slate-900">2027 Eligibility Targets</p>
              <p className="mt-1 leading-relaxed text-slate-600">
                Plan toward 8,000 long-form watch hours or 20M Shorts views alongside Shopping &amp; direct revenue.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
