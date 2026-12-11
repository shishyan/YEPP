import React, { useState } from "react";
import {
  Check,
  Copy,
  Cpu,
  Loader2,
  Plug,
  Sparkles,
  Terminal,
  Wand2,
} from "lucide-react";
import { api } from "../api";
import type { PromptGenerateResponse, PromptGoal, PromptPlatform } from "../types";

interface PromptStudioProps {
  mcpEndpoint?: string;
}

const PLATFORMS: Array<{ id: PromptPlatform; label: string; badge: string }> = [
  { id: "claude", label: "Claude", badge: "XML / Opus" },
  { id: "chatgpt", label: "ChatGPT", badge: "System + JSON" },
  { id: "gemini", label: "Gemini", badge: "Multimodal" },
  { id: "notebooklm", label: "NotebookLM", badge: "Source Briefing" },
  { id: "google_flow", label: "Google Flow", badge: "nano-pro / Veo" },
  { id: "antigravity", label: "Antigravity", badge: "Agent Runbook" },
  { id: "make_com", label: "Make.com", badge: "Webhook JSON" },
];

const GOALS: Array<{ id: PromptGoal; label: string }> = [
  { id: "faceless_video", label: "Faceless Video Script & Scenes" },
  { id: "digital_product", label: "Digital Product & Funnel" },
  { id: "thumbnail_poster", label: "Movie-Poster Thumbnail" },
  { id: "channel_automation", label: "YPP-Safe Channel Automation" },
  { id: "ugc_ad", label: "UGC Product Hook & Ad" },
];

type McpClientTab = "claude" | "cursor" | "antigravity";

export const PromptStudio: React.FC<PromptStudioProps> = ({ mcpEndpoint }) => {
  const [platform, setPlatform] = useState<PromptPlatform>("claude");
  const [goal, setGoal] = useState<PromptGoal>("faceless_video");
  const [topic, setTopic] = useState("How AI Solopreneurs Build High-Retention Explainer Channels");
  const [tone, setTone] = useState("Clear, insightful, zero fluff, zero CTA");
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16" | "1:1">("16:9");
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<PromptGenerateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [mcpTab, setMcpTab] = useState<McpClientTab>("antigravity");

  const resolvedMcpUrl =
    mcpEndpoint && mcpEndpoint.startsWith("http")
      ? mcpEndpoint
      : `${typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1:8787"}${
          mcpEndpoint || "/mcp"
        }`;

  const mcpConfigs: Record<McpClientTab, { title: string; pathHint: string; snippet: string }> = {
    claude: {
      title: "Claude Desktop (claude_desktop_config.json)",
      pathHint: "~/.config/Claude/claude_desktop_config.json",
      snippet: JSON.stringify(
        {
          mcpServers: {
            yepp: {
              command: "npx",
              args: ["-y", "mcp-remote", resolvedMcpUrl],
            },
          },
        },
        null,
        2
      ),
    },
    cursor: {
      title: "Cursor IDE (.cursor/mcp.json)",
      pathHint: ".cursor/mcp.json",
      snippet: JSON.stringify(
        {
          mcpServers: {
            yepp: {
              url: resolvedMcpUrl,
            },
          },
        },
        null,
        2
      ),
    },
    antigravity: {
      title: "Antigravity MCP Config (~/.gemini/antigravity/mcp_config.json)",
      pathHint: "~/.gemini/antigravity/mcp_config.json",
      snippet: JSON.stringify(
        {
          mcpServers: {
            "yepp-studio": {
              serverUrl: resolvedMcpUrl,
              transport: "streamable-http",
            },
          },
        },
        null,
        2
      ),
    },
  };

  const handleCompile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await api.generatePrompt({
        platform,
        goal,
        topic: topic.trim(),
        tone: tone.trim(),
        aspect_ratio: aspectRatio,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prompt compilation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-100">
          7-Platform AI Prompt Compiler & MCP Server
        </h1>
        <p className="text-sm text-slate-400">
          Compile platform-native prompts for Claude, ChatGPT, Gemini, NotebookLM, Google Flow, Antigravity & Make.com—or connect YEPP! directly via MCP.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Prompt Compiler */}
        <form onSubmit={handleCompile} className="studio-card space-y-4 p-5 xl:col-span-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Wand2 className="h-4 w-4 text-emerald-400" />
            Prompt Specification
          </h2>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Target Platform (7 Supported)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PLATFORMS.map((p) => {
                const active = platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlatform(p.id)}
                    className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                        : "border-slate-800 bg-[#020617]/75 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span className="font-semibold">{p.label}</span>
                    <span className="text-[10px] text-slate-400">{p.badge}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Goal</label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as PromptGoal)}
                className="studio-input"
              >
                {GOALS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Aspect Ratio
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as "16:9" | "9:16" | "1:1")}
                className="studio-input"
              >
                <option value="16:9">16:9 Widescreen</option>
                <option value="9:16">9:16 Vertical Shorts</option>
                <option value="1:1">1:1 Square / Post</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Topic / Subject</label>
            <textarea
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="studio-input"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Tone & Guardrails
            </label>
            <input
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="studio-input"
            />
          </div>

          <button type="submit" disabled={generating} className="studio-btn-primary w-full py-2.5">
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Compiling Native Prompt…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Compile Prompt
              </>
            )}
          </button>
        </form>

        {/* Right: Compiled Output + MCP Setup */}
        <div className="space-y-5 xl:col-span-7">
          <div className="studio-card p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-semibold text-slate-100">
                  Compiled Prompt Output
                </h2>
              </div>
              {result && (
                <button
                  type="button"
                  onClick={() => copyText("prompt", result.compiled_prompt)}
                  className="studio-btn-secondary px-3 py-1 text-xs"
                >
                  {copiedKey === "prompt" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Prompt
                    </>
                  )}
                </button>
              )}
            </div>

            {result ? (
              <div className="space-y-3">
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#020617] p-4 font-mono text-xs leading-relaxed text-emerald-200">
                  {result.compiled_prompt}
                </pre>
                {result.usage_notes.length > 0 && (
                  <div className="rounded-xl border border-slate-800 bg-[#020617]/75 p-3">
                    <p className="mb-1.5 text-xs font-semibold text-amber-300">
                      Platform Usage Notes
                    </p>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {result.usage_notes.map((n, idx) => (
                        <li key={idx}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                Select any of the 7 platforms and click Compile Prompt to generate tailored system/tool instructions.
              </div>
            )}
          </div>

          {/* MCP Setup Snippet Card */}
          <div className="studio-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Connect YEPP! MCP Server
                  </h3>
                  <p className="font-mono text-[11px] text-emerald-400">{resolvedMcpUrl}</p>
                </div>
              </div>

              <div className="inline-flex rounded-lg border border-slate-800 bg-[#020617] p-0.5">
                {(["antigravity", "claude", "cursor"] as McpClientTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setMcpTab(tab)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition ${
                      mcpTab === tab
                        ? "bg-emerald-500 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5" />
                {mcpConfigs[mcpTab].title}
              </span>
              <button
                type="button"
                onClick={() => copyText("mcp", mcpConfigs[mcpTab].snippet)}
                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300"
              >
                {copiedKey === "mcp" ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy JSON
                  </>
                )}
              </button>
            </div>

            <pre className="overflow-auto rounded-xl border border-slate-800 bg-[#020617] p-3.5 font-mono text-xs text-slate-200">
              {mcpConfigs[mcpTab].snippet}
            </pre>
            <p className="mt-2 text-[11px] text-slate-500">
              File path: <code className="text-slate-300">{mcpConfigs[mcpTab].pathHint}</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
