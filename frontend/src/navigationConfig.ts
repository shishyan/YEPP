import React from "react";
import {
  Bot,
  CalendarClock,
  Compass,
  Film,
  Home,
  LayoutDashboard,
  Package,
  ShieldCheck,
  Tv,
  Wand2,
} from "lucide-react";
import type { StudioTab } from "./types";

export interface NavSectionDef {
  id: string;
  label: string;
  badge?: string;
}

export interface NavItemDef {
  id: StudioTab;
  label: string;
  shortStripLabel: string;
  subtitle: string;
  category: string;
  accentColor: "teal" | "indigo" | "amber" | "sky" | "rose";
  icon: React.FC<{ className?: string }>;
  sections: NavSectionDef[];
}

export const NAV_ITEMS: NavItemDef[] = [
  {
    id: "welcome",
    label: "Start",
    shortStripLabel: "Start",
    subtitle: "Choose what to work on",
    category: "Start",
    accentColor: "teal",
    icon: Home,
    sections: [
      { id: "overview", label: "Start" },
    ],
  },
  {
    id: "auditor",
    label: "Channel Audit",
    shortStripLabel: "Audit",
    subtitle: "Check @channel YPP risk",
    category: "Check",
    accentColor: "teal",
    icon: ShieldCheck,
    sections: [
      { id: "scorecard", label: "1. Summary" },
      { id: "charts", label: "2. Upload Charts" },
      { id: "breakdown", label: "3. 7-Dim Details & CSV" },
    ],
  },
  {
    id: "ytlens",
    label: "Pre-Upload Check",
    shortStripLabel: "Check",
    subtitle: "Policy, title & retention",
    category: "Check",
    accentColor: "rose",
    icon: Tv,
    sections: [
      { id: "policy", label: "2026 Policy Check" },
      { id: "packaging", label: "Packaging & Home Feed" },
      { id: "retention", label: "Hook & Retention" },
      { id: "verdict", label: "Reviewer Verdict" },
    ],
  },
  {
    id: "dashboard",
    label: "YPP Progress",
    shortStripLabel: "Metrics",
    subtitle: "Thresholds & forecast",
    category: "Check",
    accentColor: "indigo",
    icon: LayoutDashboard,
    sections: [
      { id: "gates", label: "YPP Tiers & Revenue" },
      { id: "charts", label: "Forecast & Niche" },
      { id: "simulator", label: "Runway Simulator" },
    ],
  },
  {
    id: "video",
    label: "Video Builder",
    shortStripLabel: "Studio",
    subtitle: "Script, scenes & preview",
    category: "Create",
    accentColor: "amber",
    icon: Film,
    sections: [
      { id: "brief", label: "1. Brief & Script" },
      { id: "stage", label: "2. Scene Preview" },
      { id: "packaging", label: "3. Title & Auto-Dub" },
    ],
  },
  {
    id: "autopilot",
    label: "Upload Schedule",
    shortStripLabel: "Schedule",
    subtitle: "Safe release calendar",
    category: "Create",
    accentColor: "sky",
    icon: CalendarClock,
    sections: [
      { id: "calendar", label: "Release Calendar" },
      { id: "builder", label: "Batch Schedule Builder" },
    ],
  },
  {
    id: "prompts",
    label: "Prompt Builder",
    shortStripLabel: "Prompts",
    subtitle: "Claude, Gemini & Flow",
    category: "Create",
    accentColor: "indigo",
    icon: Wand2,
    sections: [
      { id: "compiler", label: "Prompt Compiler" },
      { id: "mcp", label: "Local MCP Setup", badge: "8 Tools" },
    ],
  },
  {
    id: "research",
    label: "Niche Research",
    shortStripLabel: "Research",
    subtitle: "Channels, outliers & trends",
    category: "Grow",
    accentColor: "amber",
    icon: Compass,
    sections: [
      { id: "channels", label: "Channel Benchmarks" },
      { id: "outliers", label: "Outlier Angles" },
      { id: "trends", label: "Rising Trends" },
    ],
  },
  {
    id: "coach",
    label: "Strategy Q&A",
    shortStripLabel: "Coach",
    subtitle: "Questions & next steps",
    category: "Grow",
    accentColor: "indigo",
    icon: Bot,
    sections: [
      { id: "chat", label: "Ask & Action Steps" },
      { id: "trajectory", label: "90-Day Trajectory" },
    ],
  },
  {
    id: "products",
    label: "Revenue & Products",
    shortStripLabel: "Revenue",
    subtitle: "Guides & store funnel",
    category: "Grow",
    accentColor: "amber",
    icon: Package,
    sections: [
      { id: "builder", label: "Product Builder" },
      { id: "funnel", label: "Shopping & Funnel" },
    ],
  },
];

export const TOP_MEGA_GROUPS: Array<{
  key: string;
  label: string;
  accent: "teal" | "indigo" | "amber" | "rose";
  items: StudioTab[];
}> = [
  { key: "check", label: "1. Check YPP", accent: "teal", items: ["auditor", "ytlens", "dashboard"] },
  { key: "create", label: "2. Create Videos", accent: "indigo", items: ["video", "autopilot", "prompts"] },
  { key: "grow", label: "3. Ideas & Revenue", accent: "amber", items: ["research", "coach", "products"] },
];

export function buildDefaultSections(): Record<StudioTab, string> {
  const out = {} as Record<StudioTab, string>;
  for (const item of NAV_ITEMS) {
    out[item.id] = item.sections[0]?.id ?? "overview";
  }
  return out;
}

export function parseHashRoute(): { tab: StudioTab; section: string | null } {
  if (typeof window === "undefined") return { tab: "welcome", section: null };
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  if (!raw) return { tab: "welcome", section: null };
  const [tabPart, secPart] = raw.split("/");
  const item = NAV_ITEMS.find((n) => n.id === (tabPart as StudioTab));
  if (!item) return { tab: "welcome", section: null };
  const validSec =
    secPart && item.sections.some((s) => s.id === secPart) ? secPart : null;
  return { tab: item.id, section: validSec };
}

export function buildHashRoute(tab: StudioTab, section?: string | null): string {
  return section ? `#${tab}/${section}` : `#${tab}`;
}
