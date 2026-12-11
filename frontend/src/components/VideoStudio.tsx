import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Film,
  Loader2,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { api, VIDEO_FORMAT_OPTIONS, VISUAL_STYLE_OPTIONS, VOICE_OPTIONS } from "../api";
import type { CharacterRecord, VideoFormat, VideoProject, VisualStyle } from "../types";
import { CanvasVideoPlayer } from "./CanvasVideoPlayer";

interface VideoStudioProps {
  remixTopic?: string | null;
  onRemixConsumed?: () => void;
  focusVideoId?: string | null;
  onFocusVideoConsumed?: () => void;
}

export const VideoStudio: React.FC<VideoStudioProps> = ({
  remixTopic,
  onRemixConsumed,
  focusVideoId,
  onFocusVideoConsumed,
}) => {
  const [videos, setVideos] = useState<VideoProject[]>([]);
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [activeVideo, setActiveVideo] = useState<VideoProject | null>(null);

  // Video form state
  const [topic, setTopic] = useState("How Compound Focus Beats Raw Talent in the AI Era");
  const [format, setFormat] = useState<VideoFormat>("multi_scene");
  const [style, setStyle] = useState<VisualStyle>("paper_billions");
  const [durationMinutes, setDurationMinutes] = useState<number>(3.0);
  const [voiceId, setVoiceId] = useState("am_michael");
  const [characterId, setCharacterId] = useState<string>("");
  const [customScript, setCustomScript] = useState("");
  const [showCustomScript, setShowCustomScript] = useState(false);
  const [enforceZeroCta, setEnforceZeroCta] = useState(true);

  const [loadingList, setLoadingList] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Character Vault drawer state
  const [vaultOpen, setVaultOpen] = useState(false);
  const [charName, setCharName] = useState("");
  const [charRole, setCharRole] = useState("Lead Strategist & Narrator");
  const [charDna, setCharDna] = useState("");
  const [charStyle, setCharStyle] = useState<VisualStyle>("paper_billions");
  const [charVoice, setCharVoice] = useState("am_michael");
  const [charPalette, setCharPalette] = useState("#10b981, #f59e0b, #0f172a");
  const [creatingChar, setCreatingChar] = useState(false);

  const loadAll = async () => {
    setLoadingList(true);
    try {
      const [vList, cList] = await Promise.all([api.listVideos(), api.listCharacters()]);
      setVideos(vList);
      setCharacters(cList);
      if (vList.length > 0 && !activeVideo) {
        setActiveVideo(vList[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load studio projects.");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (remixTopic) {
      setTopic(remixTopic);
      onRemixConsumed?.();
    }
  }, [remixTopic, onRemixConsumed]);

  useEffect(() => {
    if (focusVideoId) {
      const found = videos.find((v) => v.id === focusVideoId);
      if (found) {
        setActiveVideo(found);
        onFocusVideoConsumed?.();
      } else {
        api
          .listVideos()
          .then((list) => {
            setVideos(list);
            const match = list.find((v) => v.id === focusVideoId);
            if (match) setActiveVideo(match);
          })
          .finally(() => onFocusVideoConsumed?.());
      }
    }
  }, [focusVideoId, videos, onFocusVideoConsumed]);

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const created = await api.createVideo({
        topic: topic.trim(),
        format,
        style,
        duration_minutes: durationMinutes,
        voice_id: voiceId,
        character_id: characterId || null,
        custom_script: showCustomScript && customScript.trim() ? customScript.trim() : null,
        enforce_zero_cta: enforceZeroCta,
      });
      setVideos((prev) => [created, ...prev]);
      setActiveVideo(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to synthesize video project.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteVideo = async (id: string) => {
    try {
      await api.deleteVideo(id);
      const next = videos.filter((v) => v.id !== id);
      setVideos(next);
      if (activeVideo?.id === id) {
        setActiveVideo(next[0] ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project.");
    }
  };

  const handleCreateCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!charName.trim() || !charDna.trim()) return;
    setCreatingChar(true);
    setError(null);
    try {
      const palette = charPalette
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      const created = await api.createCharacter({
        name: charName.trim(),
        role: charRole.trim() || "Narrator / Host",
        visual_dna: charDna.trim(),
        palette: palette.length > 0 ? palette : ["#10b981", "#f59e0b", "#0f172a"],
        style: charStyle,
        voice_id: charVoice,
      });
      setCharacters((prev) => [created, ...prev]);
      setCharacterId(created.id);
      setCharName("");
      setCharDna("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save character.");
    } finally {
      setCreatingChar(false);
    }
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            Faceless Video Studio
          </h1>
          <p className="text-sm text-slate-400">
            Synthesize YPP-compliant multi-scene films, Shorts, whiteboards & animated podcasts with live 60fps Canvas preview.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVaultOpen(true)}
          className="studio-btn-secondary border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
        >
          <Users className="h-4 w-4" />
          Character Vault ({characters.length})
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-rose-300 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Grid: Builder + Active Stage */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Generator Form + Project Queue */}
        <div className="space-y-5 xl:col-span-4">
          <form onSubmit={handleCreateVideo} className="studio-card space-y-4 p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                New Video Blueprint
              </h2>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                Zero-CTA Guard
              </span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Topic or Hook
              </label>
              <textarea
                rows={2}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Why Micro-SaaS Workflows Replace 10-Person Agencies in 2026"
                className="studio-input resize-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as VideoFormat)}
                  className="studio-input"
                >
                  {VIDEO_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Visual Style</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value as VisualStyle)}
                  className="studio-input"
                >
                  {VISUAL_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Duration ({durationMinutes.toFixed(1)} min)
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={15}
                  step={0.5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(parseFloat(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer accent-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Voice Profile</label>
                <select
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                  className="studio-input"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Character DNA Anchor (Optional)
              </label>
              <select
                value={characterId}
                onChange={(e) => setCharacterId(e.target.value)}
                className="studio-input"
              >
                <option value="">No locked character (Dynamic stage)</option>
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={enforceZeroCta}
                  onChange={(e) => setEnforceZeroCta(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-emerald-500"
                />
                Enforce Zero-CTA YPP Rule
              </label>
              <button
                type="button"
                onClick={() => setShowCustomScript((v) => !v)}
                className="text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                {showCustomScript ? "Hide custom script" : "+ Custom script"}
              </button>
            </div>

            {showCustomScript && (
              <textarea
                rows={4}
                value={customScript}
                onChange={(e) => setCustomScript(e.target.value)}
                placeholder="Paste your narration paragraphs here (split across scenes automatically)..."
                className="studio-input font-mono text-xs"
              />
            )}

            <button type="submit" disabled={creating} className="studio-btn-primary w-full py-2.5">
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Synthesizing Scenes & Timeline…
                </>
              ) : (
                <>
                  <Film className="h-4 w-4" />
                  Generate Video Project
                </>
              )}
            </button>
          </form>

          {/* Saved Projects List */}
          <div className="studio-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-200">
                Studio Projects ({videos.length})
              </h3>
              {loadingList && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </div>

            {videos.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                No projects yet. Generate your first faceless video above.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {videos.map((v) => {
                  const selected = activeVideo?.id === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => setActiveVideo(v)}
                      className={`group flex cursor-pointer items-start justify-between gap-2 rounded-lg border p-2.5 transition ${
                        selected
                          ? "border-emerald-500/60 bg-emerald-500/10"
                          : "border-slate-800 bg-[#020617]/60 hover:border-slate-700"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-100">{v.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {v.aspect_ratio} · {v.format.replace(/_/g, " ")} ·{" "}
                          {Math.round(v.duration_sec)}s
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteVideo(v.id);
                        }}
                        className="rounded p-1 text-slate-500 opacity-60 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                        title="Delete project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Canvas Player + Pre-Flight + Scenes */}
        <div className="space-y-5 xl:col-span-8">
          {activeVideo ? (
            <>
              <CanvasVideoPlayer project={activeVideo} />

              {/* Pre-Flight YPP Safety & Metadata */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="studio-card space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      YPP Pre-Flight Safety Check
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        activeVideo.preflight.zero_cta_passed
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      Swap Uniqueness: {activeVideo.preflight.swap_test_uniqueness_score}/10
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-[#020617]/70 px-3 py-2">
                      <span className="text-slate-300">Zero-CTA Purity</span>
                      {activeVideo.preflight.zero_cta_passed ? (
                        <span className="flex items-center gap-1 font-semibold text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Passed
                        </span>
                      ) : (
                        <span className="font-semibold text-rose-400">
                          {activeVideo.preflight.zero_cta_violations.length} violation(s)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-[#020617]/70 px-3 py-2">
                      <span className="text-slate-300">Title Hygiene</span>
                      <span
                        className={`font-semibold ${
                          activeVideo.preflight.title_hygiene_ok
                            ? "text-emerald-400"
                            : "text-amber-400"
                        }`}
                      >
                        {activeVideo.preflight.title_hygiene_ok ? "Clean & Search-Ready" : "Review Title"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-[#020617]/70 px-3 py-2">
                      <span className="text-slate-300">Synthetic Media Disclosure</span>
                      <span className="font-semibold text-amber-300">
                        {activeVideo.preflight.synthetic_disclosure_required
                          ? "Check Altered Content box"
                          : "Not required"}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {activeVideo.preflight.duration_diversity_note}
                    </p>
                  </div>
                </div>

                {/* Thumbnail Prompt & YouTube Metadata */}
                <div className="studio-card space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                      <Palette className="h-4 w-4 text-amber-400" />
                      Movie-Poster Thumbnail & SEO
                    </h3>
                    <button
                      type="button"
                      onClick={() => copyText("thumb", activeVideo.thumbnail_prompt)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                    >
                      {copiedKey === "thumb" ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy Prompt
                        </>
                      )}
                    </button>
                  </div>
                  <p className="rounded-lg border border-slate-800 bg-[#020617]/80 p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
                    {activeVideo.thumbnail_prompt}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">YouTube Description</span>
                    <button
                      type="button"
                      onClick={() => copyText("desc", activeVideo.description)}
                      className="text-xs text-slate-300 hover:text-emerald-400"
                    >
                      {copiedKey === "desc" ? "Copied!" : "Copy description"}
                    </button>
                  </div>
                  <p className="line-clamp-3 text-xs text-slate-400">{activeVideo.description}</p>
                </div>
              </div>

              {/* Scene Timeline Cards */}
              <div className="studio-card p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-100">
                  Scene Breakdown ({activeVideo.scenes.length} Scenes)
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {activeVideo.scenes.map((scene) => (
                    <div
                      key={scene.index}
                      className="rounded-xl border border-slate-800 bg-[#020617]/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-emerald-400">
                          Scene {scene.index + 1} · {scene.title}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                          {scene.start_sec.toFixed(1)}s–{scene.end_sec.toFixed(1)}s
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                        {scene.narration}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="rounded bg-slate-800/90 px-2 py-0.5 text-slate-400">
                          {scene.motion_vector}
                        </span>
                        <span className="rounded bg-slate-800/90 px-2 py-0.5 text-slate-400">
                          {scene.geometry_kind}
                        </span>
                        {scene.transient_stamp && (
                          <span className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300">
                            Stamp: {scene.transient_stamp}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="studio-card flex min-h-[460px] flex-col items-center justify-center p-8 text-center">
              <Film className="mb-3 h-10 w-10 text-emerald-500/60" />
              <h3 className="text-base font-semibold text-slate-200">
                Ready to Synthesize Your Next Faceless Video
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Enter a topic on the left, pick a visual style and format, and click Generate Video Project to launch the live 60fps Canvas preview & Colab L4 render pack.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Character Vault Drawer */}
      {vaultOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-[#0f172a] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-emerald-400" />
                <div>
                  <h2 className="text-sm font-bold text-slate-100">Character DNA Vault</h2>
                  <p className="text-xs text-slate-400">
                    Lock recurring presenters with deterministic seeds & palettes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVaultOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <form onSubmit={handleCreateCharacter} className="space-y-3 rounded-xl border border-slate-800 bg-[#020617]/70 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <Plus className="h-3.5 w-3.5" /> Mint New Character
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={charName}
                    onChange={(e) => setCharName(e.target.value)}
                    placeholder="Character Name"
                    className="studio-input"
                    required
                  />
                  <input
                    type="text"
                    value={charRole}
                    onChange={(e) => setCharRole(e.target.value)}
                    placeholder="Role (e.g., Host)"
                    className="studio-input"
                  />
                </div>
                <textarea
                  rows={2}
                  value={charDna}
                  onChange={(e) => setCharDna(e.target.value)}
                  placeholder="Visual DNA: e.g., Warm minimalist paper-cut mentor in emerald coat, round glasses, clean silhouette"
                  className="studio-input"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={charStyle}
                    onChange={(e) => setCharStyle(e.target.value as VisualStyle)}
                    className="studio-input"
                  >
                    {VISUAL_STYLE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={charVoice}
                    onChange={(e) => setCharVoice(e.target.value)}
                    className="studio-input"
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
                  value={charPalette}
                  onChange={(e) => setCharPalette(e.target.value)}
                  placeholder="Hex Palette (#10b981, #f59e0b, #0f172a)"
                  className="studio-input font-mono text-xs"
                />
                <button type="submit" disabled={creatingChar} className="studio-btn-primary w-full">
                  {creatingChar ? "Saving Character…" : "Save to Character Vault"}
                </button>
              </form>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Saved Characters ({characters.length})
                </h3>
                {characters.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-xl border border-slate-800 bg-[#020617]/80 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-100">{ch.name}</p>
                        <p className="text-xs text-emerald-400">
                          {ch.role} · seed #{ch.seed}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCharacterId(ch.id);
                          setVoiceId(ch.voice_id);
                          setStyle(ch.style);
                          setVaultOpen(false);
                        }}
                        className="studio-btn-secondary px-2.5 py-1 text-xs"
                      >
                        Bind to Video
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-slate-300">{ch.visual_dna}</p>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      {ch.palette.map((hex, i) => (
                        <span
                          key={`${ch.id}-pal-${i}`}
                          className="inline-block h-4 w-4 rounded-full border border-slate-700"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                      <span className="ml-2 text-[11px] text-slate-400">
                        {ch.style} · {ch.voice_id}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
