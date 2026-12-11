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
import type { HealthResponse, StudioTab } from "./types";

const NAV_ITEMS: Array<{
  id: StudioTab;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "dashboard", label: "Command Center", subtitle: "Charts & YPP Runway", icon: LayoutDashboard },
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

  // Cross-tab handoffs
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
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-amber-400 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-white">YEPP!</span>
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Faceless Creator OS</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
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
                    ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 shadow-sm"
                    : "border border-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{item.label}</p>
                  <p className="truncate text-[10px] text-slate-400">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Backend Health Status Footer */}
      <div className="rounded-xl border border-slate-800 bg-[#020617]/80 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-300">Studio Engine</span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              health?.ok && !healthOffline
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health?.ok && !healthOffline ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {health?.ok && !healthOffline ? "ONLINE" : "CONNECTING"}
          </span>
        </div>
        {health ? (
          <div className="mt-2 space-y-0.5 font-mono text-[10px] text-slate-400">
            <p>v{health.version} · {health.llm_mode}</p>
            <p className="truncate">MCP: {health.mcp_endpoint}</p>
          </div>
        ) : (
          <p className="mt-1.5 text-[10px] text-slate-500">
            Proxy: /api → 127.0.0.1:8787
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#020617] text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#0f172a]/70 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-slate-800 bg-[#0f172a]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#020617]/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="rounded-lg border border-slate-800 bg-[#0f172a] p-2 text-slate-200"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-100">
            YEPP! · {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
          </span>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              health?.ok && !healthOffline ? "bg-emerald-400" : "bg-amber-400"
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
