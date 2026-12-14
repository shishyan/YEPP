import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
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
  buildDefaultSections,
  buildHashRoute,
  NAV_ITEMS,
  parseHashRoute,
  TOP_MEGA_GROUPS,
} from "./navigationConfig";
import {
  CREATOR_ARCHETYPES,
  type CreatorArchetype,
  type HealthResponse,
  type StudioTab,
} from "./types";

const SIDEBAR_ICON_SHADE =
  "[filter:drop-shadow(0_2px_3px_rgba(2,6,23,0.55))_drop-shadow(0_1px_1px_rgba(2,6,23,0.35))]";

const SIDEBAR_ICON_COLORS: Record<StudioTab, string> = {
  welcome: "text-amber-300",
  auditor: "text-cyan-200",
  ytlens: "text-orange-300",
  dashboard: "text-sky-200",
  video: "text-rose-300",
  autopilot: "text-violet-200",
  prompts: "text-pink-200",
  research: "text-sky-300",
  coach: "text-yellow-300",
  products: "text-amber-200",
};

export function App() {
  const [initialRoute] = useState(() => parseHashRoute());
  const [activeTab, setActiveTab] = useState<StudioTab>(initialRoute.tab);
  const [activeSections, setActiveSections] = useState<Record<StudioTab, string>>(() => {
    const base = buildDefaultSections();
    if (initialRoute.section) {
      base[initialRoute.tab] = initialRoute.section;
    }
    return base;
  });
  const [navHistory, setNavHistory] = useState<Array<{ tab: StudioTab; section: string }>>([]);
  const [stripExpanded, setStripExpanded] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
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
      const route = parseHashRoute();
      setActiveTab(route.tab);
      if (route.section) {
        setActiveSections((prev) => ({ ...prev, [route.tab]: route.section as string }));
      }
      setOpenDropdown(null);
      setMobileDrawerOpen(false);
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

  const handleNavigate = (tab: StudioTab, sectionId?: string) => {
    const navMeta = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0];
    const targetSec = sectionId ?? activeSections[tab] ?? navMeta.sections[0]?.id ?? "overview";
    const curSec = activeSections[activeTab];

    if (tab !== activeTab || targetSec !== curSec) {
      setNavHistory((prev) => [...prev.slice(-16), { tab: activeTab, section: curSec }]);
      try {
        window.history.pushState(
          { tab, section: targetSec },
          "",
          buildHashRoute(tab, targetSec)
        );
      } catch {
        // ignore in restricted file:// sandboxes
      }
    }
    setActiveTab(tab);
    setActiveSections((prev) => ({ ...prev, [tab]: targetSec }));
    setOpenDropdown(null);
    setMobileDrawerOpen(false);
    if (tab !== activeTab) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const activeNavIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((n) => n.id === activeTab)
  );
  const activeNav = NAV_ITEMS[activeNavIdx] ?? NAV_ITEMS[0];
  const currentSectionId = activeSections[activeTab] ?? activeNav.sections[0]?.id ?? "";
  const prevSeqNav = activeNavIdx > 0 ? NAV_ITEMS[activeNavIdx - 1] : null;
  const backAvailable = navHistory.length > 0 || prevSeqNav !== null;

  const handleGoBack = () => {
    if (navHistory.length > 0) {
      const last = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      setActiveTab(last.tab);
      setActiveSections((prev) => ({ ...prev, [last.tab]: last.section }));
      try {
        window.history.replaceState(
          { tab: last.tab, section: last.section },
          "",
          buildHashRoute(last.tab, last.section)
        );
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (prevSeqNav) {
      handleNavigate(prevSeqNav.id);
    }
  };

  const handleRemixToVideo = (topic: string) => {
    setRemixTopic(topic);
    handleNavigate("video", "brief");
  };

  const handleOpenBuiltVideo = (videoId: string) => {
    setFocusVideoId(videoId);
    handleNavigate("video", "stage");
  };

  const statusPillLabel =
    isStandaloneFileMode() || !isOnline || health?.llm_mode === "browser-local"
      ? "OFFLINE"
      : health?.ok && !healthOffline
        ? "ONLINE"
        : "LOCAL";

  return (
    <div className="relative flex min-h-screen bg-[#fafafa] text-slate-900">
      <PageBusinessBackdrop activeTab={activeTab} />

      {/* Pure Teal -> Green Gradient Desktop Left Strip Sidebar with Bare Shaded Colored Icons */}
      <aside
        className={`relative z-30 hidden shrink-0 flex-col border-r border-teal-950/30 bg-[#065f46] text-white shadow-xl transition-all duration-200 md:flex ${
          stripExpanded ? "w-64" : "w-[84px]"
        }`}
      >
        <div className="sticky top-0 flex h-screen flex-col justify-between bg-[linear-gradient(180deg,#0d9488_0%,#0f766e_40%,#15803d_76%,#065f46_100%)] py-3">
          <div className="space-y-2.5 px-2.5">
            {/* Strip Brand & Expand Toggle */}
            <div
              className={`flex items-center ${
                stripExpanded ? "justify-between px-1" : "flex-col gap-2"
              }`}
            >
              <button
                type="button"
                onClick={() => handleNavigate("welcome", "overview")}
                className="flex items-center gap-2.5 text-left"
                title="YEPP! Home"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center text-amber-300">
                  <Sparkles className={`h-6 w-6 ${SIDEBAR_ICON_SHADE}`} />
                </div>
                {stripExpanded && (
                  <div>
                    <span className="text-sm font-extrabold tracking-tight text-white">YEPP!</span>
                    <p className="text-[10px] font-medium text-teal-100/80">YouTube Toolkit</p>
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setStripExpanded((v) => !v)}
                className="rounded-lg p-1.5 text-white/85 transition hover:scale-105 hover:text-white"
                title={stripExpanded ? "Collapse left strip" : "Expand left sidebar"}
                aria-label={stripExpanded ? "Collapse left strip" : "Expand left sidebar"}
              >
                {stripExpanded ? (
                  <PanelLeftClose className={`h-4 w-4 ${SIDEBAR_ICON_SHADE}`} />
                ) : (
                  <PanelLeftOpen className={`h-4 w-4 ${SIDEBAR_ICON_SHADE}`} />
                )}
              </button>
            </div>

            {/* 10 Grouped Workspace Strip Items (Start | Check | Create | Grow) */}
            <nav aria-label="Left workspace strip" className="space-y-0.5">
              {NAV_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const startsGroup = idx > 0 && NAV_ITEMS[idx - 1].category !== item.category;
                return (
                  <div
                    key={item.id}
                    className={`group/nav relative ${
                      startsGroup ? "mt-1.5 border-t border-white/15 pt-1.5" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex w-full items-center rounded-xl transition ${
                        stripExpanded
                          ? "gap-3 px-3 py-1.5 text-left"
                          : "flex-col justify-center gap-1 px-1 py-1.5 text-center"
                      } ${
                        active
                          ? "border-l-[3px] border-amber-300 bg-white/[0.12] text-white"
                          : "text-white/90 hover:bg-white/[0.08] hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 shrink-0 transition-transform duration-150 group-hover/nav:scale-110 ${
                          active ? "scale-110" : ""
                        } ${SIDEBAR_ICON_COLORS[item.id]} ${SIDEBAR_ICON_SHADE}`}
                      />
                      {stripExpanded ? (
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold [text-shadow:0_1px_2px_rgba(2,6,23,0.45)]">{item.label}</p>
                          <p className="truncate text-[10px] text-white/80">{item.subtitle}</p>
                        </div>
                      ) : (
                        <span className="truncate text-[10px] font-semibold tracking-tight [text-shadow:0_1px_2px_rgba(2,6,23,0.45)]">
                          {item.shortStripLabel}
                        </span>
                      )}
                    </button>

                    {/* Compact Strip Hover Flyout for Direct Jump to Any Sub-Section */}
                    {!stripExpanded && (
                      <div className="pointer-events-none invisible absolute left-full top-0 z-50 pl-2 opacity-0 transition-all duration-150 group-hover/nav:pointer-events-auto group-hover/nav:visible group-hover/nav:opacity-100">
                        <div className="w-60 rounded-2xl border border-white/25 bg-[linear-gradient(180deg,#0d9488_0%,#0f766e_40%,#15803d_76%,#065f46_100%)] p-3 text-left text-white shadow-2xl backdrop-blur-xl">
                          <button
                            type="button"
                            onClick={() => handleNavigate(item.id)}
                            className="flex w-full items-center gap-2.5 text-left"
                          >
                            <Icon className={`h-5 w-5 shrink-0 ${SIDEBAR_ICON_COLORS[item.id]} ${SIDEBAR_ICON_SHADE}`} />
                            <div>
                              <p className="text-xs font-extrabold text-white">{item.label}</p>
                              <p className="text-[10px] text-white/85">{item.subtitle}</p>
                            </div>
                          </button>
                          <div className="mt-2.5 space-y-1 border-t border-white/15 pt-2">
                            {item.sections.map((sec, sIdx) => {
                              const secActive = active && currentSectionId === sec.id;
                              return (
                                <button
                                  key={sec.id}
                                  type="button"
                                  onClick={() => handleNavigate(item.id, sec.id)}
                                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                                    secActive
                                      ? "bg-white/20 text-white"
                                      : "text-white/90 hover:bg-white/[0.12] hover:text-white"
                                  }`}
                                >
                                  <span className="truncate">
                                    {sIdx + 1}. {sec.label}
                                  </span>
                                  {sec.badge && (
                                    <span className="ml-1.5 rounded border border-white/25 bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                                      {sec.badge}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Bottom Strip Status & Dashed Offline Action */}
          <div className="space-y-2 px-2.5">
            <div className="border-t border-white/20 pt-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health?.ok && !healthOffline ? "bg-lime-300" : "bg-amber-300"
                  }`}
                />
                {stripExpanded ? (
                  <span className="text-[10px] font-semibold text-white/95">
                    {statusPillLabel} READY
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold text-white/90">{statusPillLabel}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOfflineModalOpen(true)}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/35 bg-transparent px-2 py-1.5 text-[10px] font-semibold text-white/95 transition hover:border-amber-300/80 hover:bg-white/10 hover:text-white"
                title="Download Offline Copy"
              >
                <Download className={`h-4 w-4 shrink-0 text-cyan-200 ${SIDEBAR_ICON_SHADE}`} />
                {stripExpanded && <span>Offline App</span>}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col justify-between overflow-y-auto bg-[linear-gradient(180deg,#0d9488_0%,#0f766e_40%,#15803d_76%,#065f46_100%)] p-4 text-white backdrop-blur-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-white">YEPP! Menu</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-lg p-1 text-white/85 hover:bg-white/15 hover:text-white"
                  aria-label="Close mobile menu"
                >
                  <X className={`h-5 w-5 ${SIDEBAR_ICON_SHADE}`} />
                </button>
              </div>
              <nav className="space-y-2">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <div key={item.id} className="rounded-xl border border-white/15 bg-white/[0.08] p-2">
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs font-bold ${
                          active ? "border-l-[3px] border-amber-300 bg-white/[0.14] text-white" : "text-white/95"
                        }`}
                      >
                        <Icon className={`h-5 w-5 shrink-0 ${SIDEBAR_ICON_COLORS[item.id]} ${SIDEBAR_ICON_SHADE}`} />
                        <span className="[text-shadow:0_1px_2px_rgba(2,6,23,0.45)]">{item.label}</span>
                      </button>
                      <div className="mt-1.5 flex flex-wrap gap-1 pl-1">
                        {item.sections.map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => handleNavigate(item.id, sec.id)}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              active && currentSectionId === sec.id
                                ? "bg-white/20 text-white"
                                : "bg-white/10 text-white/85"
                            }`}
                          >
                            {sec.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                setOfflineModalOpen(true);
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/35 bg-transparent px-3 py-2 text-xs font-bold text-white/95 hover:border-amber-300/80 hover:bg-white/10 hover:text-white"
            >
              <Download className={`h-4 w-4 text-cyan-200 ${SIDEBAR_ICON_SHADE}`} />
              Download Offline Copy
            </button>
          </aside>
        </div>
      )}

      {/* Main Milky Translucent Layer Over #fafafa Canvas */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-transparent">
        {/* Strong-Shadow Single Sticky Top Bar */}
        <header
          ref={headerRef}
          className="sticky top-0 z-40 border-b border-slate-200/95 bg-white/[0.96] shadow-[0_8px_26px_-4px_rgba(15,23,42,0.18),0_3px_8px_-1px_rgba(15,23,42,0.11)] backdrop-blur-xl"
        >
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300/80 bg-white p-2 text-teal-800 md:hidden"
                aria-label="Open mobile navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => handleNavigate("welcome", "overview")}
                className="flex items-center gap-2 text-left"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-teal-600/30 bg-teal-50 text-teal-800">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="text-base font-extrabold tracking-tight text-slate-900">
                  YEPP!
                </span>
              </button>
            </div>

            {/* Center: Goal Dropdowns on Start Screen OR Inline Drill-Down Breadcrumbs + Step Pills Inside Any Tool */}
            {activeTab === "welcome" ? (
              <nav aria-label="Top navigation menu" className="hidden items-center gap-1 lg:flex">
                {TOP_MEGA_GROUPS.map((group) => {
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
                        data-testid={`mega-trigger-${group.key}`}
                        onClick={() => setOpenDropdown(group.key)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          isGroupActive || isOpen
                            ? "border-teal-600/45 bg-teal-50 text-teal-900"
                            : "border-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950"
                        }`}
                      >
                        {group.label}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>

                      {isOpen && (
                        <div className="absolute left-0 top-full z-50 w-[480px] pt-2">
                          <div className="grid grid-cols-1 gap-2 rounded-2xl border-2 border-white bg-white/95 p-3 shadow-2xl shadow-slate-900/15 backdrop-blur-xl sm:grid-cols-2">
                            {group.items.map((itemId) => {
                              const item = NAV_ITEMS.find((n) => n.id === itemId);
                              if (!item) return null;
                              const Icon = item.icon;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleNavigate(item.id)}
                                  className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-left transition hover:border-teal-400 hover:bg-teal-50/50"
                                >
                                  <div className="rounded-lg bg-white p-1.5 text-teal-700 shadow-sm">
                                    <Icon className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-extrabold text-slate-900">
                                      {item.label}
                                    </p>
                                    <p className="truncate text-[10px] text-slate-500">
                                      {item.subtitle}
                                    </p>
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
            ) : (
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleNavigate("welcome", "overview")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-teal-500 hover:bg-teal-50 hover:text-teal-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Start
                </button>
                {backAvailable && navHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:text-slate-900"
                    title="Previous tool"
                  >
                    Back
                  </button>
                )}
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-xs font-extrabold text-slate-900">{activeNav.label}</span>
                {activeNav.sections.length > 1 && (
                  <>
                    <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
                    <div className="flex flex-wrap items-center gap-1">
                      {activeNav.sections.map((sec) => {
                        const isActiveSec = currentSectionId === sec.id;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => handleNavigate(activeTab, sec.id)}
                            className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                              isActiveSec
                                ? "border-teal-600/60 bg-teal-50 font-semibold text-teal-900"
                                : "border-transparent font-medium text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                            }`}
                          >
                            {sec.label}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Right: Channel Archetype Selector + Offline Copy */}
            <div className="flex items-center gap-2">
              <select
                value={archetype}
                onChange={(e) => handleChangeArchetype(e.target.value as CreatorArchetype)}
                aria-label="Channel Archetype"
                className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none md:block"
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
                className="studio-btn-dashed inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
                title="Download Offline Copy"
              >
                <Download className="h-3.5 w-3.5 text-slate-600" />
                <span className="hidden sm:inline">Offline App</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {activeTab === "welcome" && (
            <WelcomePage
              archetype={archetype}
              onChangeArchetype={handleChangeArchetype}
              onNavigateTab={(t, sec) => handleNavigate(t, sec)}
              onRemixToVideo={handleRemixToVideo}
              onOpenOfflineModal={() => setOfflineModalOpen(true)}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("welcome", sec)}
            />
          )}
          {activeTab === "dashboard" && (
            <CommandCenter
              archetype={archetype}
              onNavigateTab={(t, sec) => handleNavigate(t, sec)}
              onRemixToVideo={handleRemixToVideo}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("dashboard", sec)}
            />
          )}
          {activeTab === "ytlens" && (
            <YouTubeLens
              archetype={archetype}
              onNavigateTab={(t, sec) => handleNavigate(t, sec)}
              onRemixToVideo={handleRemixToVideo}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("ytlens", sec)}
            />
          )}
          {activeTab === "video" && (
            <VideoStudio
              remixTopic={remixTopic}
              onRemixConsumed={() => setRemixTopic(null)}
              focusVideoId={focusVideoId}
              onFocusVideoConsumed={() => setFocusVideoId(null)}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("video", sec)}
            />
          )}
          {activeTab === "auditor" && (
            <YeppAuditor
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("auditor", sec)}
            />
          )}
          {activeTab === "research" && (
            <ResearchHub
              onRemixToVideo={handleRemixToVideo}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("research", sec)}
            />
          )}
          {activeTab === "coach" && (
            <AiCoach
              onNavigateTab={(tab) => handleNavigate(tab)}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("coach", sec)}
            />
          )}
          {activeTab === "autopilot" && (
            <AutopilotView
              onOpenBuiltVideo={handleOpenBuiltVideo}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("autopilot", sec)}
            />
          )}
          {activeTab === "products" && (
            <ProductSuite
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("products", sec)}
            />
          )}
          {activeTab === "prompts" && (
            <PromptStudio
              mcpEndpoint={health?.mcp_endpoint}
              activeSection={currentSectionId}
              onSectionChange={(sec) => handleNavigate("prompts", sec)}
            />
          )}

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
