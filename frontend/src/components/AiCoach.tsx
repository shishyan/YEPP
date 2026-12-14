import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Loader2,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { api } from "../api";
import type { CoachMessage } from "../types";
import { OriginalityCompoundingChart } from "./ComplementaryCharts";
import { PageHeroCard } from "./PageHeroCard";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface AiCoachProps {
  onNavigateTab?: (tab: "video" | "auditor" | "research" | "autopilot" | "products", section?: string) => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

const STARTER_PROMPTS = [
  "Create a 3-minute Paper Billions video on why solo AI operators outperform 10-person teams",
  "Audit @influenzian for YPP safety and identify top remediation steps",
  "Find high-multiplier outlier video angles in Personal Finance & AI",
  "Schedule 4 YPP-safe autopilot slots on Mon & Wed at 13:30 UTC",
  "Generate a $29 Digital Planner product for AI-assisted solopreneurs",
];

const COACH_SECTIONS: FlowSection[] = [
  { id: "chat", label: "Strategy Chat & Action Cards" },
  { id: "trajectory", label: "90-Day Originality Trajectory", badge: "Chart 3" },
];

export const AiCoach: React.FC<AiCoachProps> = ({
  onNavigateTab,
  activeSection,
  onSectionChange,
}) => {
  const [localSection, setLocalSection] = useState<string>("chat");
  const section = activeSection ?? localSection;
  const setSection = (next: string) => {
    setLocalSection(next);
    onSectionChange?.(next);
  };
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [input, setInput] = useState("");
  const [executeImmediately, setExecuteImmediately] = useState(false);
  const [sending, setSending] = useState(false);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    api
      .getCoachHistory()
      .then((hist) => setMessages(hist))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load coach history.")
      );
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;
    if (!textOverride) setInput("");
    setError(null);

    const optimisticUser: CoachMessage = {
      id: `local-${Date.now()}`,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const reply = await api.sendCoachChat(content, executeImmediately);
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Coach request failed.");
    } finally {
      setSending(false);
    }
  };

  const handleRunAction = async (msg: CoachMessage) => {
    if (!msg.action_card || executingId) return;
    setExecutingId(msg.id);
    setError(null);
    try {
      const res = await api.executeCoachAction(
        msg.action_card.action_type,
        msg.action_card.payload
      );
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id && m.action_card
            ? {
                ...m,
                action_card: {
                  ...m.action_card,
                  executed: true,
                  result_summary: res.result_summary,
                },
              }
            : m
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to execute action card.");
    } finally {
      setExecutingId(null);
    }
  };

  const getTargetTab = (actionType: string) => {
    switch (actionType) {
      case "create_video":
      case "create_character":
        return "video" as const;
      case "audit_channel":
        return "auditor" as const;
      case "find_outliers":
        return "research" as const;
      case "schedule_autopilot":
        return "autopilot" as const;
      case "create_product":
        return "products" as const;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      <PageHeroCard
        accent="indigo_teal"
        badge="EXECUTIVE CO-PILOT"
        title="YEPP! AI Strategy Coach & Originality Playbook"
        subtitle="Turn strategy questions into 1-click studio actions, and track why your unique voice outperforms copycat trends over 90 days."
        icon={Bot}
        rightSlot={
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow-sm">
            <input
              type="checkbox"
              checked={executeImmediately}
              onChange={(e) => setExecuteImmediately(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            <Zap className="h-3.5 w-3.5 text-amber-600" />
            Auto-Execute Cards
          </label>
        }
      />

      <SectionFlowBar sections={COACH_SECTIONS} activeId={section} onChange={setSection} />

      <TriColorKpiStrip
        items={[
          {
            label: "Active Co-Pilot Directives",
            value: "1-Click Cards",
            sub: "Auto-Routes to Studio, Auditor & Queue",
            color: "teal",
            pct: 92,
          },
          {
            label: "90-Day Authentic Edge",
            value: "3.4x Curve",
            sub: "Multi-Rail Compounding vs. Copycat Cliff",
            color: "indigo",
            pct: 88,
          },
          {
            label: "Day-45 Human Review",
            value: "Originality First",
            sub: "Zero Generic Slop & Zero Reused Flags",
            color: "amber",
            pct: 95,
          },
        ]}
      />

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50/80 px-4 py-2 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {section === "chat" && (
        <div className="space-y-4">
          {/* Starter Prompt Chips */}
          <div className="flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="rounded-full border border-white/90 bg-white/85 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-teal-500/50 hover:bg-teal-50/80 hover:text-teal-800"
              >
                <Sparkles className="mr-1 inline h-3 w-3 text-teal-600" />
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div
            ref={scrollRef}
            className="studio-card h-[430px] space-y-4 overflow-y-auto p-4 sm:p-5"
          >
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                <Bot className="mb-3 h-10 w-10 text-teal-600/80" />
                <p className="text-sm font-semibold text-slate-800">
                  Your Universal YouTube Co-Pilot is Ready
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Pick a starter prompt above or ask the coach to build videos, audit channels, inspect outliers, or launch digital products.
                </p>
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const targetTab = msg.action_card
                ? getTargetTab(msg.action_card.action_type)
                : null;
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-2xl space-y-2.5 rounded-2xl px-4 py-3 text-sm ${
                      isUser
                        ? "bg-teal-600 text-white shadow-sm"
                        : "bg-slate-50/90 text-slate-800 ring-1 ring-slate-200"
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                    {msg.action_card && (
                      <div className="rounded-xl border border-amber-200 bg-white p-3.5 text-slate-800 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800">
                              {msg.action_card.action_type.replace(/_/g, " ")}
                            </span>
                            <h4 className="mt-1 text-xs font-bold text-slate-900">
                              {msg.action_card.label}
                            </h4>
                          </div>

                          {msg.action_card.executed ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Executed
                              </span>
                              {targetTab && onNavigateTab && (
                                <button
                                  type="button"
                                  onClick={() => onNavigateTab(targetTab)}
                                  className="studio-btn-secondary px-2.5 py-1 text-xs"
                                >
                                  Open Tab
                                </button>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRunAction(msg)}
                              disabled={executingId === msg.id}
                              className="studio-btn-amber px-3 py-1.5 text-xs"
                            >
                              {executingId === msg.id ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Running…
                                </>
                              ) : (
                                <>
                                  <Play className="h-3.5 w-3.5" />
                                  Run Now
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <p className="mt-1.5 text-xs text-slate-600">{msg.action_card.summary}</p>

                        {msg.action_card.result_summary && (
                          <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-800">
                            {msg.action_card.result_summary}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                Coach is drafting strategy &amp; executable action card…
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="studio-card flex items-center gap-2 p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask YEPP! Coach to plan, audit, remix, or schedule..."
              className="studio-input border-0 bg-transparent focus:ring-0"
            />
            <button type="submit" disabled={sending || !input.trim()} className="studio-btn-primary">
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      )}

      {section === "trajectory" && (
        <div className="space-y-5">
          <OriginalityCompoundingChart />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Express Your Own Perspective",
                desc: "Time is priceless — spend it building your own distinct lens rather than cloning trending creators.",
                bar: "from-teal-500 to-emerald-500",
                titleCls: "text-teal-800",
                iconCls: "text-teal-600",
              },
              {
                title: "2. Survive Day-45 Manual YPP Checks",
                desc: "Transformative scripts and varied scenes clear July 2025 Inauthentic Content reviews cleanly.",
                bar: "from-indigo-500 to-violet-500",
                titleCls: "text-indigo-800",
                iconCls: "text-indigo-600",
              },
              {
                title: "3. Own Multiple Income Rails",
                desc: "Pair AdSense watch-hours with Shopping Affiliates, Live Jewels, and portable digital products.",
                bar: "from-amber-400 to-orange-500",
                titleCls: "text-amber-800",
                iconCls: "text-amber-600",
              },
            ].map((card) => (
              <div key={card.title} className="studio-card overflow-hidden p-4">
                <div className={`-mx-4 -mt-4 mb-3 h-1 bg-gradient-to-r ${card.bar}`} />
                <p className={`flex items-center gap-1.5 text-xs font-extrabold ${card.titleCls}`}>
                  <ShieldCheck className={`h-4 w-4 ${card.iconCls}`} />
                  {card.title}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <SectionNavFooter sections={COACH_SECTIONS} activeId={section} onChange={setSection} />
    </div>
  );
};
