import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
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
  type NavItemDef,
} from "./navigationConfig";
import {
  CREATOR_ARCHETYPES,
  type CreatorArchetype,
  type HealthResponse,
  type StudioTab,
} from "./types";

const STRIP_ACCENT_ACTIVE: Record<NavItemDef["accentColor"], string> = {
  teal: "bg-gradient-to-r from-[#0d9488] to-emerald-600 text-white shadow-md shadow-teal-950/30",
  indigo: "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-950/30",
  amber: "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md shadow-amber-950/25",
  sky: "bg-gradient-to-r from-sky-600 to-cyan-500 text-white shadow-md shadow-sky-950/30",
  rose: "bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md shadow-rose-950/30",
};

const STRIP_ICON_IDLE: Record<NavItemDef["accentColor"], string> = {
  teal: "text-teal-300 group-hover/nav:text-teal-200",
  indigo: "text-indigo-300 group-hover/nav:text-indigo-200",
  amber: "text-amber-300 group-hover/nav:text-amber-200",
  sky: "text-sky-300 group-hover/nav:text-sky-200",
  rose: "text-rose-300 group-hover/nav:text-rose-200",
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
  const nextSeqNav = activeNavIdx < NAV_ITEMS.length - 1 ? NAV_ITEMS[activeNavIdx + 1] : null;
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
    <div className="relative flex min-h-screen bg-[#f3f6fb] text-slate-900">
      <PageBusinessBackdrop activeTab={activeTab} />

      {/* Always-Visible Desktop Left Strip Sidebar (Compact w-[84px] by default, expandable to w-64) */}
      <aside
        className={`relative z-30 hidden shrink-0 flex-col border-r border-white/15 bg-gradient-to-b from-slate-900/95 via-slate-900/95 to-teal-950/95 text-white shadow-xl backdrop-blur-xl transition-all duration-200 md:flex ${
          stripExpanded ? "w-64" : "w-[84px]"
        }`}
      >
        <div className="sticky top-0 flex h-screen flex-col justify-between py-3">
          <div className="space-y-3 px-2.5">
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
                title="YEPP! Creator OS Home"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0d9488] via-indigo-500 to-amber-400 text-white shadow-md">
                  <Sparkles className="h-5 w-5" />
                </div>
                {stripExpanded && (
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-extrabold tracking-tight text-white">YEPP!</span>
                      <span className="rounded bg-amber-300 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-slate-950">
                        v4.3
                      </span>
                    </div>
                    <p className="text-[10px] font-medium text-slate-300">Creator OS</p>
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setStripExpanded((v) => !v)}
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                title={stripExpanded ? "Collapse left strip" : "Expand left sidebar"}
                aria-label={stripExpanded ? "Collapse left strip" : "Expand left sidebar"}
              >
                {stripExpanded ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* 10 Workspace Strip Items with Hover Deep-Section Flyout */}
            <nav aria-label="Left workspace strip" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <div key={item.id} className="group/nav relative">
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex w-full items-center rounded-xl transition ${
                        stripExpanded
                          ? "gap-3 px-3 py-2 text-left"
                          : "flex-col justify-center gap-1 px-1 py-2 text-center"
                      } ${
                        active
                          ? STRIP_ACCENT_ACTIVE[item.accentColor]
                          : "text-slate-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active
                            ? item.accentColor === "amber"
                              ? "text-slate-950"
                              : "text-white"
                            : STRIP_ICON_IDLE[item.accentColor]
                        }`}
                      />
                      {stripExpanded ? (
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold">{item.label}</p>
                          <p className="truncate text-[10px] opacity-75">{item.subtitle}</p>
                        </div>
                      ) : (
                        <span className="truncate text-[10px] font-semibold tracking-tight">
                          {item.shortStripLabel}
                        </span>
                      )}
                    </button>

                    {/* Compact Strip Hover Flyout for 1-Click Direct Jump to Any Sub-Section */}
                    {!stripExpanded && (
                      <div className="pointer-events-none invisible absolute left-full top-0 z-50 pl-2 opacity-0 transition-all duration-150 group-hover/nav:pointer-events-auto group-hover/nav:visible group-hover/nav:opacity-100">
                        <div className="w-60 rounded-2xl border border-white/20 bg-slate-900/95 p-3 text-left text-white shadow-2xl backdrop-blur-xl">
                          <button
                            type="button"
                            onClick={() => handleNavigate(item.id)}
                            className="w-full text-left"
                          >
                            <p className="text-xs font-extrabold text-white">{item.label}</p>
                            <p className="text-[10px] text-slate-300">{item.subtitle}</p>
                          </button>
                          <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
                            {item.sections.map((sec, sIdx) => {
                              const secActive = active && currentSectionId === sec.id;
                              return (
                                <button
                                  key={sec.id}
                                  type="button"
                                  onClick={() => handleNavigate(item.id, sec.id)}
                                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                                    secActive
                                      ? "bg-teal-500/25 text-teal-200"
                                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                                  }`}
                                >
                                  <span className="truncate">
                                    {sIdx + 1}. {sec.label}
                                  </span>
                                  {sec.badge && (
                                    <span className="ml-1.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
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

          {/* Bottom Strip Status & Offline Action */}
          <div className="space-y-2 px-2.5">
            <div className="rounded-xl border border-white/15 bg-white/5 p-2 text-center">
              <div className="flex items-center justify-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health?.ok && !healthOffline ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                {stripExpanded ? (
                  <span className="text-[10px] font-bold text-slate-200">
                    {statusPillLabel} ENGINE READY
                  </span>
                ) : (
                  <span className="text-[9px] font-bold text-slate-300">{statusPillLabel}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOfflineModalOpen(true)}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#0d9488] to-indigo-600 px-2 py-1.5 text-[10px] font-bold text-white transition hover:opacity-95"
                title="Download Portable Offline App"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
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
          <aside className="relative z-10 flex h-full w-72 flex-col justify-between overflow-y-auto bg-slate-900/95 p-4 text-white backdrop-blur-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-white">YEPP! v4.3 Menu</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                  aria-label="Close mobile menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-2">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <div key={item.id} className="rounded-xl border border-white/10 bg-white/5 p-2">
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs font-bold ${
                          active ? STRIP_ACCENT_ACTIVE[item.accentColor] : "text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                      <div className="mt-1.5 flex flex-wrap gap-1 pl-1">
                        {item.sections.map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => handleNavigate(item.id, sec.id)}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              active && currentSectionId === sec.id
                                ? "bg-teal-400/25 text-teal-200"
                                : "bg-white/10 text-slate-300"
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
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0d9488] to-indigo-600 px-3 py-2 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" />
              Download Offline Studio
            </button>
          </aside>
        </div>
      )}

      {/* Main Translucent Layer Over 30% Business Backdrop */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-transparent">
        {/* Top Bar with Brand + 4 Executive Mega-Menus */}
        <header
          ref={headerRef}
          className="sticky top-0 z-40 border-b border-white/75 bg-white/[0.74] shadow-sm backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200/90 bg-white/80 p-2 text-teal-700 md:hidden"
                aria-label="Open mobile navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => handleNavigate("welcome", "overview")}
                className="flex items-center gap-2.5 text-left"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#0d9488] via-indigo-600 to-amber-500 text-white shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                      YEPP!
                    </span>
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200">
                      CREATOR OS
                    </span>
                  </div>
                  <p className="hidden text-[10px] font-medium text-slate-500 xl:block">
                    Universal YouTube &amp; 2027 YPP Studio
                  </p>
                </div>
              </button>
            </div>

            {/* 4 Executive Top Bar Mega-Menus */}
            <nav aria-label="Top navigation menu" className="hidden items-center gap-1 lg:flex">
              {TOP_MEGA_GROUPS.map((group) => {
                const isGroupActive = group.items.includes(activeTab);
                const isOpen = openDropdown === group.key;
                const activeGroupStyle =
                  group.accent === "teal"
                    ? "bg-teal-50/90 text-teal-800 ring-1 ring-teal-200"
                    : group.accent === "indigo"
                      ? "bg-indigo-50/90 text-indigo-800 ring-1 ring-indigo-200"
                      : group.accent === "rose"
                        ? "bg-rose-50/90 text-rose-800 ring-1 ring-rose-200"
                        : "bg-amber-50/90 text-amber-800 ring-1 ring-amber-200";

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
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        isGroupActive || isOpen
                          ? activeGroupStyle
                          : "text-slate-700 hover:bg-white/80 hover:text-slate-950"
                      }`}
                    >
                      {group.label}
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {isOpen && (
                      <div className="absolute left-0 top-full z-50 w-[520px] pt-2">
                        <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-2xl shadow-slate-900/15 backdrop-blur-xl sm:grid-cols-2">
                          {group.items.map((itemId) => {
                            const item = NAV_ITEMS.find((n) => n.id === itemId);
                            if (!item) return null;
                            const Icon = item.icon;
                            const selected = activeTab === item.id;
                            return (
                              <div
                                key={item.id}
                                className={`rounded-xl border p-2.5 transition ${
                                  selected
                                    ? "border-teal-300 bg-teal-50/60"
                                    : "border-slate-200/80 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/30"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleNavigate(item.id)}
                                  className="flex w-full items-center gap-2.5 text-left"
                                >
                                  <div
                                    className={`rounded-lg p-1.5 ${
                                      selected
                                        ? "bg-teal-600 text-white"
                                        : "bg-white text-indigo-700 shadow-sm"
                                    }`}
                                  >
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
                                <div className="mt-2 flex flex-wrap gap-1 border-t border-slate-200/80 pt-2">
                                  {item.sections.map((sec) => {
                                    const isSec = selected && currentSectionId === sec.id;
                                    return (
                                      <button
                                        key={sec.id}
                                        type="button"
                                        data-testid={`mega-jump-${item.id}-${sec.id}`}
                                        onClick={() => handleNavigate(item.id, sec.id)}
                                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                                          isSec
                                            ? "bg-indigo-600 text-white"
                                            : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-teal-50 hover:text-teal-800"
                                        }`}
                                      >
                                        {sec.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Right: Channel Archetype Selector + Offline & Studio Buttons */}
            <div className="flex items-center gap-2">
              <select
                value={archetype}
                onChange={(e) => handleChangeArchetype(e.target.value as CreatorArchetype)}
                aria-label="Channel Archetype"
                className="hidden rounded-lg border border-slate-300/80 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none md:block"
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
                <Download className="h-3.5 w-3.5 text-amber-600" />
                <span className="hidden sm:inline">Offline App</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("video", "brief")}
                className="studio-btn-primary hidden px-3.5 py-1.5 text-xs sm:inline-flex"
              >
                Create Video
              </button>
            </div>
          </div>
        </header>

        {/* Slim Context Sub-Bar: Direct 1-Click Sub-Section Pills + Back / Next */}
        <div className="border-b border-white/70 bg-white/[0.62] backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!backAvailable}
                onClick={handleGoBack}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-white/85 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-indigo-400 hover:text-indigo-800 disabled:cursor-not-allowed disabled:opacity-40"
                title="Go back (Alt+Left)"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <span className="hidden text-xs font-extrabold text-slate-800 sm:inline">
                {activeNav.label}
              </span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
            </div>

            {/* Active Workspace Sub-Sections in 1 Click */}
            <div className="flex flex-1 flex-wrap items-center gap-1.5">
              {activeNav.sections.map((sec, idx) => {
                const isActiveSec = currentSectionId === sec.id;
                const activeClasses = [
                  "bg-[#0d9488] text-white shadow-sm",
                  "bg-indigo-600 text-white shadow-sm",
                  "bg-amber-500 text-slate-950 shadow-sm",
                ][idx % 3];
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleNavigate(activeTab, sec.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      isActiveSec
                        ? activeClasses
                        : "border border-slate-200/80 bg-white/75 text-slate-700 hover:border-indigo-300 hover:bg-white"
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>

            {nextSeqNav ? (
              <button
                type="button"
                onClick={() => handleNavigate(nextSeqNav.id)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                <span className="hidden sm:inline">Next: {nextSeqNav.label}</span>
                <span className="sm:hidden">Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate("welcome", "overview")}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-teal-300 bg-teal-50/90 px-2.5 py-1 text-xs font-semibold text-teal-800"
              >
                Home
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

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

          {/* Bottom Page-to-Page Navigation Footer */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/85 bg-white/[0.70] px-4 py-3 shadow-sm ring-1 ring-slate-900/[0.06] backdrop-blur-md">
            <button
              type="button"
              disabled={!prevSeqNav}
              onClick={() => prevSeqNav && handleNavigate(prevSeqNav.id)}
              className="studio-btn-secondary px-3.5 py-1.5 text-xs disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {prevSeqNav ? `Previous: ${prevSeqNav.label}` : "Start of Studio"}
            </button>
            <span className="text-[11px] font-semibold text-slate-600">
              Page {activeNavIdx + 1} of {NAV_ITEMS.length} · {activeNav.label}
            </span>
            <button
              type="button"
              onClick={() => handleNavigate(nextSeqNav ? nextSeqNav.id : "welcome")}
              className="studio-btn-primary px-4 py-1.5 text-xs"
            >
              {nextSeqNav ? `Next: ${nextSeqNav.label}` : "Back to Welcome"}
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
