import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Film,
  Home,
  LayoutDashboard,
  Menu,
  Package,
  ShieldCheck,
  Sparkles,
  Tv,
  Wand2,
  X,
} from "lucide-react";
import { api, isStandaloneFileMode } from "./api";
import { AiCoach } from "./components/AiCoach";
import { AutopilotView } from "./components/AutopilotView";
import { CommandCenter } from "./components/CommandCenter";
import { OfflineDownloadModal } from "./components/OfflineDownloadModal";
import { PageBusinessBackdrop } from "./components/PageBusinessBackdrop";
import { ProductSuite } from "./components/ProductSuite";
import { PromptStudio } from "./components/PromptStudio";
import { ResearchHub } from "./components/ResearchHub";
import { VideoStudio } from "./components/VideoStudio";
import { WelcomePage } from "./components/WelcomePage";
import { YeppAuditor } from "./components/YeppAuditor";
import { YouTubeLens } from "./components/YouTubeLens";
import {
  CREATOR_ARCHETYPES,
  type CreatorArchetype,
  type HealthResponse,
  type StudioTab,
} from "./types";

interface NavItem {
  id: StudioTab;
  label: string;
  subtitle: string;
  category: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "welcome", label: "Welcome", subtitle: "Overview & Policies", category: "Home", icon: Home },
  { id: "dashboard", label: "Command Center", subtitle: "YPP Gates & Charts", category: "Analytics", icon: LayoutDashboard },
  { id: "video", label: "Video Studio", subtitle: "3-Step Creator Flow", category: "Production", icon: Film },
  { id: "autopilot", label: "Autopilot", subtitle: "≤2/day Safe Queue", category: "Production", icon: CalendarClock },
  { id: "coach", label: "AI Coach", subtitle: "Strategy & Actions", category: "Production", icon: Bot },
  { id: "auditor", label: "YEPP! Auditor", subtitle: "7-Dim Radar & CSV", category: "YPP & Growth", icon: ShieldCheck },
  { id: "ytlens", label: "YouTube Critique", subtitle: "2026 Policy & CTR Lab", category: "YPP & Growth", icon: Tv },
  { id: "research", label: "Research Hub", subtitle: "Channels, Outliers, Trends", category: "YPP & Growth", icon: Compass },
  { id: "products", label: "Monetization", subtitle: "Shopping & Products", category: "Monetization & API", icon: Package },
  { id: "prompts", label: "AI Prompts & MCP", subtitle: "7-Platform Compiler", category: "Monetization & API", icon: Wand2 },
];

const MENU_GROUPS: Array<{
  key: string;
  label: string;
  items: StudioTab[];
}> = [
  { key: "production", label: "Production", items: ["video", "autopilot", "coach"] },
  { key: "growth", label: "YPP & Growth", items: ["auditor", "ytlens", "research"] },
  { key: "monetization", label: "Monetization & API", items: ["products", "prompts"] },
];

function readTabFromHash(): StudioTab {
  if (typeof window === "undefined") return "welcome";
  const h = window.location.hash.replace(/^#\/?/, "").trim() as StudioTab;
  return NAV_ITEMS.some((n) => n.id === h) ? h : "welcome";
}

export function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>(() => readTabFromHash());
  const [navHistory, setNavHistory] = useState<StudioTab[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false); // Hidden by default
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [archetype, setArchetype] = useState<CreatorArchetype>(() => {
    try {
      const saved = localStorage.getItem("yepp_creator_archetype") as CreatorArchetype | null;
      if (saved && CREATOR_ARCHETYPES.some((a) => a.id === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return "on_camera_educator";
  });
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthOffline, setHealthOffline] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<
    (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }) | null
  >(null);

  const [remixTopic, setRemixTopic] = useState<string | null>(null);
  const [focusVideoId, setFocusVideoId] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(
        e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
      );
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const handleChangeArchetype = (next: CreatorArchetype) => {
    setArchetype(next);
    try {
      localStorage.setItem("yepp_creator_archetype", next);
    } catch {
      // ignore
    }
  };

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

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(readTabFromHash());
      setOpenDropdown(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        window.history.back();
      } else if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        window.history.forward();
      }
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleSelectTab = (tab: StudioTab) => {
    if (tab !== activeTab) {
      setNavHistory((prev) => [...prev.slice(-14), activeTab]);
      try {
        window.history.pushState({ tab }, "", `#${tab}`);
      } catch {
        // ignore in restricted file:// sandboxes
      }
    }
    setActiveTab(tab);
    setOpenDropdown(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeNavIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((n) => n.id === activeTab)
  );
  const prevSeqNav = activeNavIdx > 0 ? NAV_ITEMS[activeNavIdx - 1] : null;
  const nextSeqNav = activeNavIdx < NAV_ITEMS.length - 1 ? NAV_ITEMS[activeNavIdx + 1] : null;
  const backTargetTab = navHistory.length > 0 ? navHistory[navHistory.length - 1] : prevSeqNav?.id ?? null;

  const handleGoBack = () => {
    if (navHistory.length > 0) {
      const target = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      setActiveTab(target);
      try {
        window.history.replaceState({ tab: target }, "", `#${target}`);
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (prevSeqNav) {
      handleSelectTab(prevSeqNav.id);
    }
  };

  const handleRemixToVideo = (topic: string) => {
    setRemixTopic(topic);
    handleSelectTab("video");
  };

  const handleOpenBuiltVideo = (videoId: string) => {
    setFocusVideoId(videoId);
    handleSelectTab("video");
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 text-white">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => handleSelectTab("welcome")}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-teal-700 shadow-lg shadow-black/15">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-white">YEPP!</span>
                <span className="rounded bg-amber-300 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-teal-950">
                  v4.0
                </span>
              </div>
              <p className="text-[11px] font-medium text-teal-100">Universal YouTube OS</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-teal-100 hover:bg-white/15 hover:text-white"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                  active
                    ? "bg-white text-teal-950 shadow-md shadow-black/10"
                    : "text-teal-50/95 hover:bg-white/15 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-teal-600" : "text-emerald-200"}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold">{item.label}</p>
                  <p className={`truncate text-[10px] ${active ? "text-teal-700" : "text-teal-100/80"}`}>
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl border border-white/20 bg-white/10 p-3 text-xs backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white">Studio Engine</span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
              health?.ok && !healthOffline ? "bg-emerald-300 text-teal-950" : "bg-amber-300 text-teal-950"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${health?.ok && !healthOffline ? "bg-teal-900" : "bg-amber-900"}`} />
            {isStandaloneFileMode() || !isOnline || health?.llm_mode === "browser-local"
              ? "OFFLINE READY"
              : health?.ok && !healthOffline
                ? "ONLINE"
                : "LOCAL MODE"}
          </span>
        </div>
        {health ? (
          <div className="mt-2 space-y-0.5 font-mono text-[10px] text-teal-50">
            <p>v{health.version} · {health.llm_mode}</p>
            <p className="truncate text-teal-100/85">
              {isStandaloneFileMode() ? "Portable HTML Local Engine" : `MCP: ${health.mcp_endpoint}`}
            </p>
          </div>
        ) : (
          <p className="mt-1.5 text-[10px] text-teal-100/80">Local Browser Workspace</p>
        )}
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            setOfflineModalOpen(true);
          }}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/20 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/30"
        >
          <Download className="h-3.5 w-3.5" />
          Download Offline App
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-[#fafafa] text-slate-900">
      <PageBusinessBackdrop activeTab={activeTab} />

      {/* Collapsible Desktop Teal-Green Sidebar (Hidden by Default) */}
      {sidebarOpen && (
        <aside className="relative z-20 hidden w-64 shrink-0 bg-gradient-to-b from-[#0d9488] via-[#0f766e] to-[#065f46] shadow-xl shadow-teal-950/15 lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 h-full w-72 bg-gradient-to-b from-[#0d9488] via-[#0f766e] to-[#065f46]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-transparent">
        <header ref={headerRef} className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
            {/* Left: Intuitive Menu Icon + Brand */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2 text-teal-700 transition hover:border-teal-500/50 hover:bg-teal-50"
                title={sidebarOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-label={sidebarOpen ? "Close navigation menu" : "Open navigation menu"}
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>

              <button
                type="button"
                onClick={() => handleSelectTab("welcome")}
                className="flex items-center gap-2.5 text-left"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0d9488] to-emerald-600 text-white shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-extrabold tracking-tight text-slate-900">YEPP!</span>
                    <span className="rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-700 ring-1 ring-teal-200">
                      CREATOR OS
                    </span>
                  </div>
                  <p className="hidden text-[10px] font-medium text-slate-500 sm:block">
                    Universal YouTube Creator &amp; YPP OS
                  </p>
                </div>
              </button>
            </div>

            {/* Center: Business Dropdown Menu Bar */}
            <nav className="hidden items-center gap-1 lg:flex">
              <button
                type="button"
                onClick={() => handleSelectTab("welcome")}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  activeTab === "welcome" ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                Welcome
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab("dashboard")}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  activeTab === "dashboard" ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                Command Center
              </button>

              {MENU_GROUPS.map((group) => {
                const isGroupActive = group.items.includes(activeTab);
                const isOpen = openDropdown === group.key;
                return (
                  <div
                    key={group.key}
                    className="relative"
                    onMouseEnter={() => setOpenDropdown(group.key)}
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(isOpen ? null : group.key)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        isGroupActive || isOpen ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {group.label}
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>

                    {isOpen && (
                      <div className="absolute left-0 top-full z-50 w-64 pt-1.5">
                        <div className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
                          {group.items.map((itemId) => {
                            const item = NAV_ITEMS.find((n) => n.id === itemId);
                            if (!item) return null;
                            const Icon = item.icon;
                            const selected = activeTab === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectTab(item.id)}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                                  selected ? "bg-teal-50 text-teal-900" : "text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <div className={`rounded-lg p-1.5 ${selected ? "bg-teal-600 text-white" : "bg-slate-100 text-teal-700"}`}>
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold">{item.label}</p>
                                  <p className="text-[10px] text-slate-500">{item.subtitle}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Right: Channel Archetype Selector + Action CTAs */}
            <div className="flex items-center gap-2">
              <select
                value={archetype}
                onChange={(e) => handleChangeArchetype(e.target.value as CreatorArchetype)}
                aria-label="Channel Archetype"
                className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none md:block"
              >
                {CREATOR_ARCHETYPES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.shortLabel}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOfflineModalOpen(true)}
                className="studio-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                title="Download YEPP! for 100% offline use or install PWA"
              >
                <Download className="h-3.5 w-3.5 text-teal-600" />
                <span className="hidden sm:inline">Offline App</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab("auditor")}
                className="studio-btn-secondary hidden px-3 py-1.5 text-xs xl:inline-flex"
              >
                Audit Channel
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab("video")}
                className="studio-btn-primary hidden px-3.5 py-1.5 text-xs sm:inline-flex"
              >
                Launch Studio
              </button>
            </div>
          </div>
        </header>

        {/* Quick Intuitive Back / Workspace Pill Rail / Next Bar */}
        <div className="border-b border-slate-200/70 bg-white/75 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-2 sm:px-6">
            <button
              type="button"
              disabled={!backTargetTab}
              onClick={handleGoBack}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-teal-400 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              title="Go back (Alt+Left)"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <div className="flex flex-1 items-center gap-1.5 overflow-x-auto px-1 py-0.5">
              {NAV_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const active = item.id === activeTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "bg-gradient-to-r from-[#0d9488] to-emerald-600 text-white shadow-sm"
                        : "border border-slate-200/80 bg-white/80 text-slate-600 hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-800"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{idx + 1}. {item.label}</span>
                  </button>
                );
              })}
            </div>

            {nextSeqNav ? (
              <button
                type="button"
                onClick={() => handleSelectTab(nextSeqNav.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-500"
                title={`Next workspace: ${nextSeqNav.label}`}
              >
                <span className="hidden sm:inline">Next: {nextSeqNav.label}</span>
                <span className="sm:hidden">Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectTab("welcome")}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800"
              >
                Home
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Inner Tool Breadcrumb Bar */}
        {activeTab !== "welcome" && (
          <div className="border-b border-slate-200/60 bg-white/60 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-1.5 text-xs sm:px-6">
              <div className="flex items-center gap-1.5 text-slate-500">
                <button type="button" onClick={() => handleSelectTab("welcome")} className="font-semibold text-teal-700 hover:underline">
                  Home
                </button>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span>{activeNav.category}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-bold text-slate-900">{activeNav.label}</span>
              </div>
              <span className="hidden text-[11px] text-slate-500 sm:inline">{activeNav.subtitle}</span>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {/* tabs */}
          {activeTab === "welcome" && (
            <WelcomePage
              archetype={archetype}
              onChangeArchetype={handleChangeArchetype}
              onNavigateTab={handleSelectTab}
              onRemixToVideo={handleRemixToVideo}
              onOpenOfflineModal={() => setOfflineModalOpen(true)}
            />
          )}
          {activeTab === "dashboard" && (
            <CommandCenter
              archetype={archetype}
              onNavigateTab={handleSelectTab}
              onRemixToVideo={handleRemixToVideo}
            />
          )}
          {activeTab === "ytlens" && (
            <YouTubeLens
              archetype={archetype}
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
          {activeTab === "research" && <ResearchHub onRemixToVideo={handleRemixToVideo} />}
          {activeTab === "coach" && <AiCoach onNavigateTab={(tab) => handleSelectTab(tab)} />}
          {activeTab === "autopilot" && <AutopilotView onOpenBuiltVideo={handleOpenBuiltVideo} />}
          {activeTab === "products" && <ProductSuite />}
          {activeTab === "prompts" && <PromptStudio mcpEndpoint={health?.mcp_endpoint} />}

          {/* Bottom Intuitive Page-to-Page Navigation Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-sm ring-1 ring-slate-900/[0.06] backdrop-blur-md">
            <button
              type="button"
              disabled={!prevSeqNav}
              onClick={() => prevSeqNav && handleSelectTab(prevSeqNav.id)}
              className="studio-btn-secondary px-3.5 py-1.5 text-xs disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {prevSeqNav ? `Previous Page: ${prevSeqNav.label}` : "Start of Workspace"}
            </button>
            <span className="text-[11px] font-semibold text-slate-500">
              Page {activeNavIdx + 1} of {NAV_ITEMS.length} · {activeNav.label}
            </span>
            <button
              type="button"
              onClick={() => handleSelectTab(nextSeqNav ? nextSeqNav.id : "welcome")}
              className="studio-btn-primary px-4 py-1.5 text-xs"
            >
              {nextSeqNav ? `Next Page: ${nextSeqNav.label}` : "Back to Welcome"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </main>
      </div>
      <OfflineDownloadModal
        open={offlineModalOpen}
        onClose={() => setOfflineModalOpen(false)}
        isOnline={isOnline}
        installPrompt={installPrompt}
        onInstallTriggered={() => setInstallPrompt(null)}
      />
    </div>
  );
}

export default App;
