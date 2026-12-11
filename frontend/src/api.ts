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
  { value: "multi_scene", label: "Multi-Scene Story", hint: "16:9 layered chapters & dynamic cuts" },
  { value: "shorts", label: "Vertical Shorts", hint: "9:16 crisp karaoke & rapid hooks" },
  { value: "whiteboard", label: "Whiteboard Sketch", hint: "Progressive hand-drawn ink strokes" },
  { value: "animated_podcast", label: "Animated Podcast", hint: "2-host split audio-reactive waves" },
  { value: "ai_avatar", label: "AI Avatar Narrator", hint: "Character-locked presenter stage" },
  { value: "single_scene", label: "Single-Scene Deep Dive", hint: "Continuous atmospheric explainer" },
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
  health: () => request<HealthResponse>("/api/health"),

  // Videos
  listVideos: () => request<VideoProject[]>("/api/videos"),
  createVideo: (payload: VideoCreateRequest) =>
    request<VideoProject>("/api/videos", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteVideo: (id: string) =>
    request<{ deleted: boolean }>(`/api/videos/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  // Characters
  listCharacters: () => request<CharacterRecord[]>("/api/characters"),
  createCharacter: (payload: CharacterCreateRequest) =>
    request<CharacterRecord>("/api/characters", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // YEPP! Auditor
  runAudit: (payload: YppAuditRequest) =>
    request<YppAuditReport>("/api/yepp/audit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listAudits: () => request<YppAuditReport[]>("/api/yepp/audits"),

  // Research Hub
  findFacelessChannels: (params: {
    niche?: string;
    min_subs?: number | string;
    format?: string;
    q?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.niche) qs.set("niche", params.niche);
    if (params.min_subs !== undefined && params.min_subs !== "") {
      qs.set("min_subs", String(params.min_subs));
    }
    if (params.format) qs.set("format", params.format);
    if (params.q) qs.set("q", params.q);
    return request<FacelessChannelEntry[]>(`/api/research/faceless?${qs.toString()}`);
  },
  findOutliers: (params: { niche?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params.niche) qs.set("niche", params.niche);
    if (params.q) qs.set("q", params.q);
    return request<OutlierEntry[]>(`/api/research/outliers?${qs.toString()}`);
  },
  findTrends: (query: string) => {
    const qs = new URLSearchParams({ query });
    return request<TrendResponse>(`/api/research/trends?${qs.toString()}`);
  },

  // AI Coach
  getCoachHistory: () => request<CoachMessage[]>("/api/coach/history"),
  sendCoachChat: (message: string, executeImmediately: boolean) =>
    request<CoachMessage>("/api/coach/chat", {
      method: "POST",
      body: JSON.stringify({ message, execute_immediately: executeImmediately }),
    }),
  executeCoachAction: (action_type: string, payload: Record<string, unknown>) =>
    request<{ ok: boolean; result_summary: string; data: unknown }>("/api/coach/execute", {
      method: "POST",
      body: JSON.stringify({ action_type, payload }),
    }),

  // Autopilot
  listAutopilotSlots: () => request<AutopilotSlot[]>("/api/autopilot/slots"),
  scheduleAutopilot: (payload: AutopilotScheduleRequest) =>
    request<AutopilotSlot[]>("/api/autopilot/schedule", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  buildAutopilotSlot: (slotId: string) =>
    request<{ slot: AutopilotSlot; video: VideoProject }>(
      `/api/autopilot/slots/${encodeURIComponent(slotId)}/build`,
      { method: "POST" }
    ),

  // Digital Products & Store Analyzer
  listProducts: () => request<DigitalProductRecord[]>("/api/products"),
  createProduct: (payload: DigitalProductRequest) =>
    request<DigitalProductRecord>("/api/products", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  analyzeStore: (store_name_or_url: string, niche: string) =>
    request<StoreAnalysisResponse>("/api/products/analyze-store", {
      method: "POST",
      body: JSON.stringify({ store_name_or_url, niche }),
    }),

  // AI Prompts
  generatePrompt: (payload: PromptGenerateRequest) =>
    request<PromptGenerateResponse>("/api/prompts/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
