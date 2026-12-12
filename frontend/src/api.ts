import { browserEngine } from "./browserEngine";
import type {
  AutopilotScheduleRequest,
  AutopilotSlot,
  CharacterCreateRequest,
  CharacterRecord,
  CoachMessage,
  DigitalProductRecord,
  DigitalProductRequest,
  FacelessChannelEntry,
  HealthResponse,
  OutlierEntry,
  PromptGenerateRequest,
  PromptGenerateResponse,
  StoreAnalysisResponse,
  TrendResponse,
  VideoCreateRequest,
  VideoFormat,
  VideoProject,
  VisualStyle,
  YppAuditReport,
  YppAuditRequest,
} from "./types";

let backendLivePromise: Promise<boolean> | null = null;

export function isStandaloneFileMode(): boolean {
  return (
    typeof window !== "undefined" &&
    (window.location.protocol === "file:" ||
      Boolean((window as unknown as { __YEPP_STANDALONE_OFFLINE__?: boolean }).__YEPP_STANDALONE_OFFLINE__))
  );
}

async function isBackendLive(): Promise<boolean> {
  if (isStandaloneFileMode()) {
    return false;
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return false;
  }
  if (!backendLivePromise) {
    backendLivePromise = (async () => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 1200);
        const res = await fetch("./api/health", { signal: ctrl.signal });
        clearTimeout(timer);
        const ct = res.headers.get("content-type") || "";
        return res.ok && ct.includes("application/json");
      } catch {
        return false;
      }
    })();
  }
  return backendLivePromise;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") {
        message = body.detail;
      } else if (Array.isArray(body?.detail)) {
        message = body.detail
          .map((d: { msg?: string; loc?: unknown[] }) => d?.msg ?? JSON.stringify(d))
          .join("; ");
      } else if (typeof body?.message === "string") {
        message = body.message;
      }
    } catch {
      const txt = await res.text().catch(() => "");
      if (txt) message = txt;
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const VOICE_OPTIONS = [
  { id: "am_michael", label: "Michael (Warm Strategic Narrator)" },
  { id: "am_adam", label: "Adam (Technical & Direct)" },
  { id: "am_fenrir", label: "Fenrir (Deep Cinematic Storyteller)" },
  { id: "bf_emma", label: "Emma (Crisp Documentary)" },
  { id: "af_bella", label: "Bella (Conversational Coach)" },
  { id: "ta_shishyan", label: "ShishyanTM (Tamil Classical 0.84x)" },
];

export const VIDEO_FORMAT_OPTIONS: Array<{ value: VideoFormat; label: string; hint: string }> = [
  { value: "multi_scene", label: "Long-Form & On-Camera B-Roll", hint: "16:9 layered chapters & dynamic cuts" },
  { value: "shorts", label: "Shorts & 3-Min Vertical (<=180s)", hint: "9:16 crisp karaoke & rapid hooks" },
  { value: "whiteboard", label: "Whiteboard & Visual Essay", hint: "Progressive hand-drawn ink strokes" },
  { value: "animated_podcast", label: "2-Host Video Podcast", hint: "Split-screen interview & waveforms" },
  { value: "ai_avatar", label: "Presenter / Avatar Teleprompter", hint: "Character-locked presenter stage" },
  { value: "single_scene", label: "Music & Ambient Visualizer", hint: "Continuous atmospheric or lyrical loop" },
];

export const VISUAL_STYLE_OPTIONS: Array<{ value: VisualStyle; label: string; accent: string }> = [
  { value: "paper_billions", label: "Paper Billions (Vibrant 2D)", accent: "#f59e0b" },
  { value: "cinematic_noir", label: "Cinematic Noir", accent: "#eab308" },
  { value: "watercolor_storybook", label: "Watercolor Storybook", accent: "#38bdf8" },
  { value: "slate_blueprint", label: "Slate Blueprint", accent: "#10b981" },
  { value: "anime_cel", label: "Anime Cel", accent: "#f43f5e" },
  { value: "whiteboard_sketch", label: "Whiteboard Sketch", accent: "#0f172a" },
  { value: "3d_diorama", label: "3D Diorama", accent: "#a855f7" },
];

export function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const api = {
  health: async () =>
    (await isBackendLive()) ? request<HealthResponse>("/api/health") : browserEngine.health(),

  // Videos
  listVideos: async () =>
    (await isBackendLive()) ? request<VideoProject[]>("/api/videos") : browserEngine.listVideos(),
  createVideo: async (payload: VideoCreateRequest) =>
    (await isBackendLive())
      ? request<VideoProject>("/api/videos", { method: "POST", body: JSON.stringify(payload) })
      : browserEngine.createVideo(payload),
  deleteVideo: async (id: string) =>
    (await isBackendLive())
      ? request<{ deleted: boolean }>(`/api/videos/${encodeURIComponent(id)}`, { method: "DELETE" })
      : browserEngine.deleteVideo(id),

  // Characters
  listCharacters: async () =>
    (await isBackendLive()) ? request<CharacterRecord[]>("/api/characters") : browserEngine.listCharacters(),
  createCharacter: async (payload: CharacterCreateRequest) =>
    (await isBackendLive())
      ? request<CharacterRecord>("/api/characters", { method: "POST", body: JSON.stringify(payload) })
      : browserEngine.createCharacter(payload),

  // YEPP! Auditor
  runAudit: async (payload: YppAuditRequest) =>
    (await isBackendLive())
      ? request<YppAuditReport>("/api/yepp/audit", { method: "POST", body: JSON.stringify(payload) })
      : browserEngine.runAudit(payload),
  listAudits: async () =>
    (await isBackendLive()) ? request<YppAuditReport[]>("/api/yepp/audits") : browserEngine.listAudits(),

  // Research Hub
  findFacelessChannels: async (params: {
    niche?: string;
    min_subs?: number | string;
    format?: string;
    q?: string;
  }) => {
    if (!(await isBackendLive())) return browserEngine.findFacelessChannels(params);
    const qs = new URLSearchParams();
    if (params.niche) qs.set("niche", params.niche);
    if (params.min_subs !== undefined && params.min_subs !== "") {
      qs.set("min_subs", String(params.min_subs));
    }
    if (params.format) qs.set("format", params.format);
    if (params.q) qs.set("q", params.q);
    return request<FacelessChannelEntry[]>(`/api/research/faceless?${qs.toString()}`);
  },
  findOutliers: async (params: { niche?: string; q?: string }) => {
    if (!(await isBackendLive())) return browserEngine.findOutliers(params);
    const qs = new URLSearchParams();
    if (params.niche) qs.set("niche", params.niche);
    if (params.q) qs.set("q", params.q);
    return request<OutlierEntry[]>(`/api/research/outliers?${qs.toString()}`);
  },
  findTrends: async (query: string) => {
    if (!(await isBackendLive())) return browserEngine.findTrends(query);
    const qs = new URLSearchParams({ query });
    return request<TrendResponse>(`/api/research/trends?${qs.toString()}`);
  },

  // AI Coach
  getCoachHistory: async () =>
    (await isBackendLive()) ? request<CoachMessage[]>("/api/coach/history") : browserEngine.getCoachHistory(),
  sendCoachChat: async (message: string, executeImmediately: boolean) =>
    (await isBackendLive())
      ? request<CoachMessage>("/api/coach/chat", {
          method: "POST",
          body: JSON.stringify({ message, execute_immediately: executeImmediately }),
        })
      : browserEngine.sendCoachChat(message, executeImmediately),
  executeCoachAction: async (action_type: string, payload: Record<string, unknown>) =>
    (await isBackendLive())
      ? request<{ ok: boolean; result_summary: string; data: unknown }>("/api/coach/execute", {
          method: "POST",
          body: JSON.stringify({ action_type, payload }),
        })
      : browserEngine.executeCoachAction(action_type, payload),

  // Autopilot
  listAutopilotSlots: async () =>
    (await isBackendLive()) ? request<AutopilotSlot[]>("/api/autopilot/slots") : browserEngine.listAutopilotSlots(),
  scheduleAutopilot: async (payload: AutopilotScheduleRequest) =>
    (await isBackendLive())
      ? request<AutopilotSlot[]>("/api/autopilot/schedule", { method: "POST", body: JSON.stringify(payload) })
      : browserEngine.scheduleAutopilot(payload),
  buildAutopilotSlot: async (slotId: string) =>
    (await isBackendLive())
      ? request<{ slot: AutopilotSlot; video: VideoProject }>(
          `/api/autopilot/slots/${encodeURIComponent(slotId)}/build`,
          { method: "POST" }
        )
      : browserEngine.buildAutopilotSlot(slotId),

  // Digital Products & Store Analyzer
  listProducts: async () =>
    (await isBackendLive()) ? request<DigitalProductRecord[]>("/api/products") : browserEngine.listProducts(),
  createProduct: async (payload: DigitalProductRequest) =>
    (await isBackendLive())
      ? request<DigitalProductRecord>("/api/products", { method: "POST", body: JSON.stringify(payload) })
      : browserEngine.createProduct(payload),
  analyzeStore: async (store_name_or_url: string, niche: string) =>
    (await isBackendLive())
      ? request<StoreAnalysisResponse>("/api/products/analyze-store", {
          method: "POST",
          body: JSON.stringify({ store_name_or_url, niche }),
        })
      : browserEngine.analyzeStore(store_name_or_url, niche),

  // AI Prompts
  generatePrompt: async (payload: PromptGenerateRequest) =>
    (await isBackendLive())
      ? request<PromptGenerateResponse>("/api/prompts/generate", {
          method: "POST",
          body: JSON.stringify(payload),
        })
      : browserEngine.generatePrompt(payload),

  // Offline Workspace Portability
  exportWorkspace: () => browserEngine.exportWorkspaceSnapshot(),
  importWorkspace: (rawJson: string) => browserEngine.importWorkspaceSnapshot(rawJson),
};
