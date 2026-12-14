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
    label: "Welcome",
    shortStripLabel: "Home",
    subtitle: "Overview, 8 Channels & Policies",
    category: "Home",
    accentColor: "teal",
    icon: Home,
    sections: [
      { id: "overview", label: "Overview", badge: "Start" },
      { id: "channels", label: "8 Channel Types" },
      { id: "policies", label: "2026 Policies", badge: "New" },
      { id: "suite", label: "Full Platform" },
    ],
  },
  {
    id: "dashboard",
    label: "Command Center",
    shortStripLabel: "Metrics",
    subtitle: "YPP Gates, Forecast & Simulator",
    category: "Analytics",
    accentColor: "indigo",
    icon: LayoutDashboard,
    sections: [
      { id: "gates", label: "YPP Tiers & Revenue Rails", badge: "2027 Ready" },
      { id: "charts", label: "Forecast & Niche Quadrant" },
      { id: "simulator", label: "Runway & Anti-Farm Simulator" },
    ],
  },
  {
    id: "video",
    label: "Video Studio",
    shortStripLabel: "Studio",
    subtitle: "Brief, Stage Player & Packaging",
    category: "Production",
    accentColor: "amber",
    icon: Film,
    sections: [
      { id: "brief", label: "1. Brief, Format & Script" },
      { id: "stage", label: "2. Stage Player & Timeline" },
      { id: "packaging", label: "3. Packaging & Auto-Dub" },
    ],
  },
  {
    id: "autopilot",
    label: "Autopilot",
    shortStripLabel: "Queue",
    subtitle: "≤2/day Safe Release Calendar",
    category: "Production",
    accentColor: "sky",
    icon: CalendarClock,
    sections: [
      { id: "calendar", label: "Release Calendar & Cadence" },
      { id: "builder", label: "Batch Topic & Schedule Builder" },
    ],
  },
  {
    id: "coach",
    label: "AI Coach",
    shortStripLabel: "Coach",
    subtitle: "Action Chat & 90d Trajectory",
    category: "Production",
    accentColor: "indigo",
    icon: Bot,
    sections: [
      { id: "chat", label: "Strategy Chat & Action Cards" },
      { id: "trajectory", label: "90-Day Originality Trajectory", badge: "Chart 3" },
    ],
  },
  {
    id: "auditor",
    label: "YEPP! Auditor",
    shortStripLabel: "Audit",
    subtitle: "7-Dim Radar, Charts & CSV",
    category: "YPP & Growth",
    accentColor: "teal",
    icon: ShieldCheck,
    sections: [
      { id: "scorecard", label: "Scorecard & Reviewer Lens" },
      { id: "charts", label: "Upload & Reach Charts" },
      { id: "breakdown", label: "Action Plan & CSV Audit" },
    ],
  },
  {
    id: "ytlens",
    label: "YouTube Critique",
    shortStripLabel: "Critique",
    subtitle: "2026 Policy, Packaging & Retention",
    category: "YPP & Growth",
    accentColor: "rose",
    icon: Tv,
    sections: [
      { id: "policy", label: "2026 Policy Check" },
      { id: "packaging", label: "Packaging & Home Feed" },
      { id: "retention", label: "Hook & Retention" },
      { id: "verdict", label: "Human Reviewer Verdict" },
    ],
  },
  {
    id: "research",
    label: "Research Hub",
    shortStripLabel: "Research",
    subtitle: "Channels, Outliers & Trends",
    category: "YPP & Growth",
    accentColor: "amber",
    icon: Compass,
    sections: [
      { id: "channels", label: "Channel & Niche Discovery" },
      { id: "outliers", label: "Outlier Angles" },
      { id: "trends", label: "Rising Trends Comparator" },
    ],
  },
  {
    id: "products",
    label: "Monetization",
    shortStripLabel: "Revenue",
    subtitle: "Products, Shopping & Waterfall",
    category: "Monetization & API",
    accentColor: "amber",
    icon: Package,
    sections: [
      { id: "builder", label: "Asset Builder & Live Preview" },
      { id: "funnel", label: "Shopping & Funnel Analyzer" },
    ],
  },
  {
    id: "prompts",
    label: "AI Prompts & MCP",
    shortStripLabel: "Prompts",
    subtitle: "7-Platform Compiler & MCP",
    category: "Monetization & API",
    accentColor: "indigo",
    icon: Wand2,
    sections: [
      { id: "compiler", label: "7-Platform Prompt Compiler" },
      { id: "mcp", label: "Local MCP Server Setup", badge: "8 Tools" },
    ],
  },
];

export const TOP_MEGA_GROUPS: Array<{
  key: string;
  label: string;
  accent: "teal" | "indigo" | "amber" | "rose";
  items: StudioTab[];
}> = [
  { key: "overview", label: "Overview & Analytics", accent: "teal", items: ["welcome", "dashboard"] },
  { key: "production", label: "Production Studio", accent: "indigo", items: ["video", "autopilot", "coach"] },
  { key: "policy", label: "YPP & Policy Lab", accent: "rose", items: ["auditor", "ytlens"] },
  { key: "monetization", label: "Research & Revenue", accent: "amber", items: ["research", "products", "prompts"] },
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
