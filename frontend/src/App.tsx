import React, { useEffect, useState } from "react";
import {
  Bot,
  CalendarClock,
  Compass,
  Film,
  LayoutDashboard,
  Menu,
  Package,
  ShieldCheck,
  Sparkles,
  Tv,
  Wand2,
  X,
} from "lucide-react";
import { api } from "./api";
import { AiCoach } from "./components/AiCoach";
import { AutopilotView } from "./components/AutopilotView";
import { CommandCenter } from "./components/CommandCenter";
import { ProductSuite } from "./components/ProductSuite";
import { PromptStudio } from "./components/PromptStudio";
import { ResearchHub } from "./components/ResearchHub";
import { VideoStudio } from "./components/VideoStudio";
import { YeppAuditor } from "./components/YeppAuditor";
import { YouTubeLens } from "./components/YouTubeLens";
import type { HealthResponse, StudioTab } from "./types";

const NAV_ITEMS: Array<{
  id: StudioTab;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "dashboard", label: "Command Center", subtitle: "Charts & YPP Gates", icon: LayoutDashboard },
  { id: "ytlens", label: "YouTube Critique", subtitle: "Reviewer & CTR Lab", icon: Tv },
  { id: "video", label: "Video Studio", subtitle: "Canvas, Audio & PNG", icon: Film },
  { id: "auditor", label: "YEPP! Auditor", subtitle: "7-Dim Radar & CSV", icon: ShieldCheck },
  { id: "research", label: "Research Hub", subtitle: "Niches, Outliers, Trends", icon: Compass },
  { id: "coach", label: "AI Coach", subtitle: "Strategy & Actions", icon: Bot },
  { id: "autopilot", label: "Autopilot", subtitle: "≤2/day Safe Queue", icon: CalendarClock },
  { id: "products", label: "Digital Products", subtitle: "Funnels & Store Spy", icon: Package },
  { id: "prompts", label: "AI Prompts & MCP", subtitle: "7-Platform Compiler", icon: Wand2 },
];

export function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthOffline, setHealthOffline] = useState(false);

  const [remixTopic, setRemixTopic] = useState<string | null>(null);
  const [focusVideoId, setFocusVideoId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const checkHealth = () => {
      api
        .health()
        .then((res) => {
          if (mounted) {
            setHealth(res);
            setHealthOffline(false);
          }
        })
        .catch(() => {
          if (mounted) setHealthOffline(true);
        });
    };
    checkHealth();
    const timer = setInterval(checkHealth, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  const handleSelectTab = (tab: StudioTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  const handleRemixToVideo = (topic: string) => {
    setRemixTopic(topic);
    setActiveTab("video");
  };

  const handleOpenBuiltVideo = (videoId: string) => {
    setFocusVideoId(videoId);
    setActiveTab("video");
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 text-white">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-teal-700 shadow-lg shadow-black/15">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-white">YEPP!</span>
                <span className="rounded bg-amber-300 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-teal-950">
                  v2.5
                </span>
              </div>
              <p className="text-[11px] font-medium text-teal-100">Faceless Creator OS</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-teal-100 hover:bg-white/15 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  active
                    ? "bg-white text-teal-950 shadow-md shadow-black/10"
                    : "text-teal-50/95 hover:bg-white/15 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-teal-600" : "text-emerald-200"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold">{item.label}</p>
                  <p
                    className={`truncate text-[10px] ${
                      active ? "text-teal-700" : "text-teal-100/80"
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Frosted Studio Engine Status Footer */}
      <div className="rounded-xl border border-white/20 bg-white/10 p-3 text-xs backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white">Studio Engine</span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
              health?.ok && !healthOffline
                ? "bg-emerald-300 text-teal-950"
                : "bg-amber-300 text-teal-950"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health?.ok && !healthOffline ? "bg-teal-900" : "bg-amber-900"
              }`}
            />
            {health?.ok && !healthOffline ? "ONLINE" : "CONNECTING"}
          </span>
        </div>
        {health ? (
          <div className="mt-2 space-y-0.5 font-mono text-[10px] text-teal-50">
            <p>v{health.version} · {health.llm_mode}</p>
            <p className="truncate text-teal-100/85">MCP: {health.mcp_endpoint}</p>
          </div>
        ) : (
          <p className="mt-1.5 text-[10px] text-teal-100/80">
            Proxy: /api → 127.0.0.1:8787
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#fafafa] text-slate-900">
      {/* Desktop Colorful Teal-Green Left Sidebar */}
      <aside className="hidden w-64 shrink-0 bg-gradient-to-b from-[#0d9488] via-[#0f766e] to-[#065f46] shadow-xl shadow-teal-950/15 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 bg-gradient-to-b from-[#0d9488] via-[#0f766e] to-[#065f46]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main #fafafa Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#fafafa]">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-700"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">
            YEPP! · {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
          </span>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              health?.ok && !healthOffline ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {activeTab === "dashboard" && (
            <CommandCenter
              onNavigateTab={handleSelectTab}
              onRemixToVideo={handleRemixToVideo}
            />
          )}
          {activeTab === "ytlens" && (
            <YouTubeLens
              onNavigateTab={handleSelectTab}
              onRemixToVideo={handleRemixToVideo}
            />
          )}
          {activeTab === "video" && (
            <VideoStudio
              remixTopic={remixTopic}
              onRemixConsumed={() => setRemixTopic(null)}
              focusVideoId={focusVideoId}
              onFocusVideoConsumed={() => setFocusVideoId(null)}
            />
          )}
          {activeTab === "auditor" && <YeppAuditor />}
          {activeTab === "research" && (
            <ResearchHub onRemixToVideo={handleRemixToVideo} />
          )}
          {activeTab === "coach" && (
            <AiCoach onNavigateTab={(tab) => setActiveTab(tab)} />
          )}
          {activeTab === "autopilot" && (
            <AutopilotView onOpenBuiltVideo={handleOpenBuiltVideo} />
          )}
          {activeTab === "products" && <ProductSuite />}
          {activeTab === "prompts" && (
            <PromptStudio mcpEndpoint={health?.mcp_endpoint} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
