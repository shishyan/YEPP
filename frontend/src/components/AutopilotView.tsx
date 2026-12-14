import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  Film,
  Loader2,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api, VIDEO_FORMAT_OPTIONS, VISUAL_STYLE_OPTIONS, VOICE_OPTIONS } from "../api";
import type { AutopilotSlot, VideoFormat, VisualStyle } from "../types";
import { PageHeroCard } from "./PageHeroCard";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface AutopilotViewProps {
  onOpenBuiltVideo?: (videoId: string) => void;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
}

type AutopilotTabId = "calendar" | "builder";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const AutopilotView: React.FC<AutopilotViewProps> = ({
  onOpenBuiltVideo,
  activeSection,
  onSectionChange,
}) => {
  const [localTab, setLocalTab] = useState<AutopilotTabId>("calendar");
  const activeTab = (activeSection as AutopilotTabId | undefined) ?? localTab;
  const setActiveTab = (next: AutopilotTabId) => {
    setLocalTab(next);
    onSectionChange?.(next);
  };
  const [slots, setSlots] = useState<AutopilotSlot[]>([]);
  const [channelHandle, setChannelHandle] = useState("@influenzian");
  const [niche, setNiche] = useState("Mind & AI Workflows");
  const [topics, setTopics] = useState<string[]>([
    "The 3-Layer Focus Architecture for Solo AI Builders",
    "Why Automated Workflows Fail Without Human Review Gates",
    "Compound Knowledge Systems: Turning Daily Notes into Assets",
  ]);
  const [newTopic, setNewTopic] = useState("");
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(["Mon", "Wed", "Fri"]);
  const [postTimeUtc, setPostTimeUtc] = useState("13:30");
  const [postsPerDay, setPostsPerDay] = useState<number>(1);
  const [format, setFormat] = useState<VideoFormat>("multi_scene");
  const [style, setStyle] = useState<VisualStyle>("paper_billions");
  const [voiceId, setVoiceId] = useState("am_michael");
  const [thumbNote, setThumbNote] = useState(
    "50/50 high-contrast bold typography + dramatic rim-lit subject"
  );

  const [loading, setLoading] = useState(true);
  const [scheduling, setScheduling] = useState(false);
  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    api
      .listAutopilotSlots()
      .then((data) => setSlots(data))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load autopilot slots.")
      )
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (day: string) => {
    setDaysOfWeek((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day]
    );
  };

  const addTopic = () => {
    const clean = newTopic.trim();
    if (!clean) return;
    setTopics((prev) => [...prev, clean]);
    setNewTopic("");
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topics.length === 0) {
      setError("Add at least one topic to schedule.");
      return;
    }
    setScheduling(true);
    setError(null);
    setBanner(null);
    try {
      const updated = await api.scheduleAutopilot({
        channel_handle: channelHandle.trim() || "@MyFacelessChannel",
        niche: niche.trim() || "Mind & AI Workflows",
        topics,
        days_of_week: daysOfWeek,
        post_time_utc: postTimeUtc,
        posts_per_day: Math.min(2, Math.max(1, postsPerDay)),
        format,
        style,
        voice_id: voiceId,
        thumbnail_style_note: thumbNote.trim(),
      });
      setSlots(updated);
      setBanner(`Scheduled ${topics.length} YPP-safe slot(s) with 24h human review buffer.`);
      setActiveTab("calendar");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule autopilot slots.");
    } finally {
      setScheduling(false);
    }
  };

  const nextUnbuiltSlot = useMemo(
    () => slots.find((s) => s.status !== "built") ?? null,
    [slots]
  );

  const handleBuildSlot = async (slotId: string) => {
    setBuildingId(slotId);
    setError(null);
    setBanner(null);
    try {
      const res = await api.buildAutopilotSlot(slotId);
      setSlots((prev) => prev.map((s) => (s.id === slotId ? res.slot : s)));
      setBanner(`Built "${res.video.title}" and saved to Video Studio.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to build slot.");
    } finally {
      setBuildingId(null);
    }
  };

  // Group slots by scheduled_date for calendar display
  const groupedByDate = useMemo(() => {
    const map = new Map<string, AutopilotSlot[]>();
    slots.forEach((slot) => {
      const arr = map.get(slot.scheduled_date) ?? [];
      arr.push(slot);
      map.set(slot.scheduled_date, arr);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [slots]);

  const autopilotSections: FlowSection[] = useMemo(
    () => [
      {
        id: "calendar",
        label: "Release Calendar & Cadence",
        badge: `${slots.length} Slots`,
      },
      {
        id: "builder",
        label: "Batch Topic & Schedule Builder",
        badge: `${topics.length} Topics`,
      },
    ],
    [slots.length, topics.length]
  );

  return (
    <div className="space-y-6">
      <PageHeroCard
        accent="sky_amber"
        badge="CADENCE GUARDRAIL · <= 2/DAY"
        title="YPP-Safe Release Calendar & Autopilot Queue"
        subtitle="Batch-plan upcoming releases across all creator formats with mandatory 24h human-in-the-loop review buffers and anti-farm daily caps."
        icon={CalendarClock}
        metrics={[
          { label: "Scheduled Slots", value: String(slots.length) },
          { label: "Daily Ceiling", value: "<= 2 / day" },
        ]}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Anti-Farm Guard
            </div>
            {nextUnbuiltSlot && (
              <button
                type="button"
                onClick={() => void handleBuildSlot(nextUnbuiltSlot.id)}
                disabled={buildingId !== null}
                className="studio-btn-amber"
              >
                {buildingId === nextUnbuiltSlot.id ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building…
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Build Next Slot
                  </>
                )}
              </button>
            )}
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}
      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{banner}</span>
        </div>
      )}

      <SectionFlowBar
        sections={autopilotSections}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as AutopilotTabId)}
        rightSlot={
          <span className="text-xs font-medium text-slate-500">
            24h Human Review Buffer · Max 2/day
          </span>
        }
      />

      <TriColorKpiStrip
        items={[
          {
            label: "Scheduled Release Slots",
            value: String(slots.length),
            sub: `${slots.filter((s) => s.status === "built").length} Built · ${slots.filter((s) => s.status !== "built").length} Queued`,
            color: "teal",
            pct: Math.min(100, Math.max(25, slots.length * 14)),
          },
          {
            label: "YPP Safe Daily Cap",
            value: `${postsPerDay} / 2 Max`,
            sub: "Zero Anti-Farm Spam Risk",
            color: "indigo",
            pct: postsPerDay <= 2 ? 96 : 35,
          },
          {
            label: "Human Review Buffer",
            value: "24 Hours",
            sub: "Pre-Publish Title & Thumbnail QA",
            color: "amber",
            pct: 90,
          },
        ]}
      />

      {/* TAB 2: BATCH TOPIC & SCHEDULE BUILDER */}
      {activeTab === "builder" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form onSubmit={handleSchedule} className="studio-card space-y-4 p-5 xl:col-span-7">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarClock className="h-4 w-4 text-teal-600" />
              Configure Batch Release Plan
            </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Channel</label>
              <input
                type="text"
                value={channelHandle}
                onChange={(e) => setChannelHandle(e.target.value)}
                className="studio-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Niche</label>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="studio-input"
              />
            </div>
          </div>

          {/* Topic List Builder */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Topic Queue ({topics.length})
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTopic();
                  }
                }}
                placeholder="Add topic & press Enter..."
                className="studio-input flex-1"
              />
              <button
                type="button"
                onClick={addTopic}
                className="studio-btn-secondary shrink-0 px-3"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {topics.map((t, i) => (
                <div
                  key={`${t}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-300/65 bg-white/[0.16] px-3 py-1.5 text-xs text-slate-800"
                >
                  <span className="truncate">
                    <span className="mr-1.5 font-mono font-semibold text-teal-700">{i + 1}.</span>
                    {t}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTopics((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Cadence Days */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Release Days
            </label>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => {
                const active = daysOfWeek.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? "border border-teal-600/65 bg-teal-500/[0.14] text-teal-900"
                        : "border border-slate-300/70 bg-white/[0.14] text-slate-700 hover:border-slate-400 hover:text-slate-900"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Post Time (UTC)
              </label>
              <input
                type="time"
                value={postTimeUtc}
                onChange={(e) => setPostTimeUtc(e.target.value)}
                className="studio-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Max Posts / Day (Capped ≤ 2)
              </label>
              <select
                value={postsPerDay}
                onChange={(e) => setPostsPerDay(Number(e.target.value))}
                className="studio-input"
              >
                <option value={1}>1 post / day (Recommended)</option>
                <option value={2}>2 posts / day (Hard YPP Cap)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as VideoFormat)}
              className="studio-input text-xs"
            >
              {VIDEO_FORMAT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value as VisualStyle)}
              className="studio-input text-xs"
            >
              {VISUAL_STYLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="studio-input text-xs"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={thumbNote}
            onChange={(e) => setThumbNote(e.target.value)}
            placeholder="Thumbnail art direction note"
            className="studio-input text-xs"
          />

          <button type="submit" disabled={scheduling} className="studio-btn-primary w-full py-2.5">
            {scheduling ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Allocating Safe Slots…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Queue Autopilot Schedule &amp; View Calendar
              </>
            )}
          </button>
        </form>

          {/* Right: 2025-2027 YPP Cadence & Anti-Farm Guardrails */}
          <div className="space-y-4 xl:col-span-5">
            <div className="studio-card space-y-3 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                2025–2027 Anti-Farm &amp; Cadence Guardrails
              </h3>
              <div className="space-y-2.5 text-xs text-slate-700">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                  <p className="font-semibold text-emerald-900">Hard ≤ 2 Uploads / Day Cap</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-emerald-800">
                    Exceeding 2 uploads/day on a single channel triggers July 2025 Inauthentic Content &amp; mass-production heuristics. Scheduled batches automatically cap daily slots.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-300/65 bg-white/[0.14] p-3">
                  <p className="font-semibold text-slate-900">Mandatory 24h Human Review Buffer</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Every slot enters <span className="font-mono font-semibold">ready_for_review</span> 24 hours before publish so you can verify Swap-Test hooks, Synthetic/Paid-Promo flags, and Test &amp; Compare titles.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-300/65 bg-white/[0.14] p-3">
                  <p className="font-semibold text-slate-900">Multi-Format &amp; 3-Min Shorts Fit</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Supports Long-Form &amp; On-Camera B-Roll, Shorts (≤180s), 2-Host Video Podcasts, Whiteboards, Presenter Avatars, and animated Music Visualizers.
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-[11px] text-amber-900">
                <span className="font-semibold">Batch Summary:</span> Queuing{" "}
                <span className="font-bold">{topics.length}</span> topic(s) for{" "}
                <span className="font-mono font-semibold">{channelHandle || "@MyChannel"}</span> on{" "}
                <span className="font-semibold">{daysOfWeek.join(", ")}</span> at{" "}
                <span className="font-mono font-semibold">{postTimeUtc} UTC</span> ({postsPerDay}/day).
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: RELEASE CALENDAR & CADENCE */}
      {activeTab === "calendar" && (
        <div className="studio-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Release Slot Calendar &amp; Cadence ({slots.length} Slots)
              </h2>
              <p className="text-xs text-slate-500">
                Monitor daily upload density against the ≤2/day YPP cap and trigger 1-click slot builds.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
              <button
                type="button"
                onClick={() => setActiveTab("builder")}
                className="studio-btn-secondary px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add / Edit Batch
              </button>
            </div>
          </div>

          {groupedByDate.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300/75 bg-white/[0.14] p-10 text-center text-xs text-slate-500">
              <p>No autopilot slots queued yet. Build your topic queue to populate your YPP-safe calendar.</p>
              <button
                type="button"
                onClick={() => setActiveTab("builder")}
                className="studio-btn-primary mt-3 px-4 py-2 text-xs"
              >
                Open Batch Topic &amp; Schedule Builder
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Daily Upload Density vs. 2/day Anti-Farm Cap Bar Chart (SVG) */}
              {(() => {
                const maxCount = Math.max(
                  3,
                  ...groupedByDate.map(([, daySlots]) => daySlots.length)
                );
                const svgW = 640;
                const svgH = 148;
                const padL = 36;
                const padR = 16;
                const padT = 20;
                const padB = 28;
                const chartW = svgW - padL - padR;
                const chartH = svgH - padT - padB;
                const slotCount = groupedByDate.length;
                const stepW = chartW / Math.max(1, slotCount);
                const barW = Math.min(36, Math.max(12, stepW * 0.56));
                const capY = padT + chartH - (2 / maxCount) * chartH;
                const allSafe = groupedByDate.every(([, daySlots]) => daySlots.length <= 2);

                return (
                  <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-3.5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        <BarChart3 className="h-3.5 w-3.5 text-teal-600" />
                        Daily Upload Density vs. 2/day Anti-Farm Cap
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          allSafe
                            ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                            : "border-rose-200 bg-rose-50/70 text-rose-700"
                        }`}
                      >
                        {allSafe ? "All Days ≤ 2/day Safe" : "Cap Exceeded"}
                      </span>
                    </div>

                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="h-36 w-full"
                      preserveAspectRatio="xMidYMid meet"
                    >
                      <rect x="0" y="0" width={svgW} height={svgH} fill="rgba(255,255,255,0.16)" rx="6" />
                      {/* Y-axis ticks (0, 1, 2, 3) */}
                      {[0, 1, 2, 3].map((tick) => {
                        const y = padT + chartH - (tick / maxCount) * chartH;
                        return (
                          <g key={`y-${tick}`}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={svgW - padR}
                              y2={y}
                              stroke="#e2e8f0"
                              strokeWidth="1"
                            />
                            <text
                              x={padL - 8}
                              y={y + 3}
                              textAnchor="end"
                              fill="#475569"
                              fontSize="10"
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {/* Bars per scheduled date */}
                      {groupedByDate.map(([dateStr, daySlots], idx) => {
                        const count = daySlots.length;
                        const bh = Math.max(4, (count / maxCount) * chartH);
                        const cx = padL + stepW * idx + stepW / 2;
                        const bx = cx - barW / 2;
                        const by = padT + chartH - bh;
                        const isOver = count > 2;
                        const isAtCap = count === 2;
                        const fillColor = isOver
                          ? "#e11d48"
                          : isAtCap
                          ? "#d97706"
                          : "#0d9488";
                        const shortLabel = dateStr.length >= 10 ? dateStr.slice(5) : dateStr;

                        return (
                          <g key={`bar-${dateStr}`}>
                            <rect
                              x={bx}
                              y={by}
                              width={barW}
                              height={bh}
                              rx="4"
                              fill={fillColor}
                              fillOpacity="0.9"
                            />
                            <text
                              x={cx}
                              y={by - 5}
                              textAnchor="middle"
                              fill={fillColor}
                              fontSize="10"
                              fontWeight="700"
                            >
                              {count}
                            </text>
                            <text
                              x={cx}
                              y={svgH - 8}
                              textAnchor="middle"
                              fill="#475569"
                              fontSize="9.5"
                            >
                              {shortLabel}
                            </text>
                          </g>
                        );
                      })}

                      {/* Dashed Amber/Red MAX 2/DAY YPP CAP threshold line */}
                      <line
                        x1={padL}
                        y1={capY}
                        x2={svgW - padR}
                        y2={capY}
                        stroke="#d97706"
                        strokeWidth="1.8"
                        strokeDasharray="6 4"
                      />
                      <rect
                        x={svgW - padR - 122}
                        y={capY - 17}
                        width="120"
                        height="14"
                        rx="4"
                        fill="#fffbeb"
                        stroke="#f59e0b"
                        strokeWidth="0.9"
                      />
                      <text
                        x={svgW - padR - 62}
                        y={capY - 7}
                        textAnchor="middle"
                        fill="#b45309"
                        fontSize="8.5"
                        fontWeight="700"
                      >
                        MAX 2/DAY YPP CAP
                      </text>
                    </svg>
                  </div>
                );
              })()}

              <div className="max-h-[480px] space-y-4 overflow-y-auto pr-1">
                {groupedByDate.map(([dateStr, daySlots]) => (
                <div
                  key={dateStr}
                  className="rounded-xl border border-slate-300/65 bg-white/[0.16] p-3.5"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-teal-700">
                      {dateStr}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                      {daySlots.length} / 2 daily cap
                    </span>
                  </div>

                  <div className="space-y-2">
                    {daySlots.map((slot) => {
                      const isBuilt = slot.status === "built";
                      return (
                        <div
                          key={slot.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  isBuilt
                                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                                    : slot.status === "ready_for_review"
                                    ? "border-amber-200 bg-amber-50/70 text-amber-700"
                                    : "border-slate-200 bg-slate-100 text-slate-700"
                                }`}
                              >
                                {slot.status.replace(/_/g, " ")}
                              </span>
                              <span className="font-mono text-[11px] text-slate-600">
                                {slot.scheduled_time_utc} UTC · {slot.channel_handle}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-semibold text-slate-900">
                              {slot.topic}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-600">
                              <Clock className="h-3 w-3" />
                              Review ready: {slot.review_ready_at} · {slot.format} · {slot.style}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {isBuilt && slot.video_id ? (
                              <button
                                type="button"
                                onClick={() => onOpenBuiltVideo?.(slot.video_id!)}
                                className="studio-btn-secondary px-3 py-1.5 text-xs text-teal-700"
                              >
                                <Film className="h-3.5 w-3.5" />
                                Open Video
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleBuildSlot(slot.id)}
                                disabled={buildingId !== null}
                                className="studio-btn-secondary px-3 py-1.5 text-xs"
                              >
                                {buildingId === slot.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Play className="h-3.5 w-3.5 text-teal-700" />
                                )}
                                Build Slot
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              </div>
            </div>
          )}
        </div>
      )}

      <SectionNavFooter
        sections={autopilotSections}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as AutopilotTabId)}
      />
    </div>
  );
};
