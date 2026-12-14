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
import { PageHeroCard } from "./PageHeroCard";
import { SectionFlowBar, SectionNavFooter, type FlowSection } from "./SectionFlowBar";
import { TriColorKpiStrip } from "./TriColorKpiStrip";

interface PromptStudioProps {
  mcpEndpoint?: string;
  activeSection?: string;
  onSectionChange?: (sec: string) => void;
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
  { id: "faceless_video", label: "Video Script & Original Scenes" },
  { id: "digital_product", label: "Digital Product & Funnel" },
  { id: "thumbnail_poster", label: "Movie-Poster Thumbnail" },
  { id: "channel_automation", label: "YPP-Safe Channel Automation" },
  { id: "ugc_ad", label: "UGC Product Hook & Ad" },
];

const PROMPT_SECTIONS: FlowSection[] = [
  { id: "compiler", label: "7-Platform Prompt Compiler" },
  { id: "mcp", label: "Local MCP Server Setup", badge: "8 Tools" },
];

type McpClientTab = "claude" | "cursor" | "antigravity";

export const PromptStudio: React.FC<PromptStudioProps> = ({
  mcpEndpoint,
  activeSection,
  onSectionChange,
}) => {
  const [localSection, setLocalSection] = useState<string>("compiler");
  const section = activeSection ?? localSection;
  const setSection = (next: string) => {
    setLocalSection(next);
    onSectionChange?.(next);
  };
  const [platform, setPlatform] = useState<PromptPlatform>("claude");
  const [goal, setGoal] = useState<PromptGoal>("faceless_video");
  const [topic, setTopic] = useState("How Creators Express Authentic Perspectives & Survive YPP 2027");
  const [tone, setTone] = useState("Clear, original, insightful, zero CTA");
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
      <PageHeroCard
        accent="violet_teal"
        badge="DEVELOPER & AI PROTOCOLS"
        title="7-Platform AI Prompt Compiler & Local MCP Server"
        subtitle="Compile platform-native prompts for Claude, ChatGPT, Gemini, NotebookLM, Google Flow, Antigravity & Make.com — or connect YEPP! locally via MCP."
        icon={Wand2}
        metrics={[
          { label: "Platforms", value: "7 Supported" },
          { label: "MCP Protocol", value: "8 Tools" },
        ]}
      />

      <SectionFlowBar sections={PROMPT_SECTIONS} activeId={section} onChange={setSection} />

      <TriColorKpiStrip
        items={[
          {
            label: "Supported Platforms",
            value: "7 Targets",
            sub: "Claude, ChatGPT, Gemini, NotebookLM, Flow & Make",
            color: "teal",
            pct: 100,
          },
          {
            label: "Native Creator Goals",
            value: "5 Modes",
            sub: "Scripts, Thumbnails, Funnels, Autopilot & UGC",
            color: "indigo",
            pct: 90,
          },
          {
            label: "MCP Server Protocol",
            value: "8 Live Tools",
            sub: "Streamable HTTP Bridge for IDEs & Agents",
            color: "amber",
            pct: 95,
          },
        ]}
      />

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50/70 px-4 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {section === "compiler" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form onSubmit={handleCompile} className="studio-card space-y-4 p-5 xl:col-span-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Wand2 className="h-4 w-4 text-teal-600" />
              Prompt Specification
            </h2>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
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
                          ? "border-teal-600/60 bg-teal-500/[0.10] text-teal-900"
                          : "border-slate-300/65 bg-white/[0.14] text-slate-700 hover:border-slate-400 hover:bg-white/[0.24]"
                      }`}
                    >
                      <span className="font-semibold">{p.label}</span>
                      <span className={`text-[10px] ${active ? "text-teal-700" : "text-slate-500"}`}>
                        {p.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Goal</label>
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
                <label className="mb-1 block text-xs font-medium text-slate-700">Aspect Ratio</label>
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
              <label className="mb-1 block text-xs font-medium text-slate-700">Topic / Subject</label>
              <textarea
                rows={2}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="studio-input"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tone &amp; Guardrails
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

          <div className="studio-card p-5 xl:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-amber-600" />
                <h2 className="text-sm font-semibold text-slate-900">Compiled Prompt Output</h2>
              </div>
              {result && (
                <button
                  type="button"
                  onClick={() => copyText("prompt", result.compiled_prompt)}
                  className="studio-btn-secondary px-3 py-1 text-xs"
                >
                  {copiedKey === "prompt" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-teal-600" /> Copied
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
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-300/65 bg-white/[0.18] p-4 font-mono text-xs leading-relaxed text-slate-800">
                  {result.compiled_prompt}
                </pre>
                {result.usage_notes.length > 0 && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.08] p-3">
                    <p className="mb-1.5 text-xs font-semibold text-amber-900">Platform Usage Notes</p>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {result.usage_notes.map((n, idx) => (
                        <li key={idx}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300/80 bg-white/[0.14] p-8 text-center text-xs text-slate-500">
                Select any of the 7 platforms and click Compile Prompt to generate tailored system/tool instructions.
              </div>
            )}
          </div>
        </div>
      )}

      {section === "mcp" && (
        <div className="studio-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Plug className="h-4 w-4 text-teal-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Connect YEPP! MCP Server</h3>
                <p className="font-mono text-[11px] font-medium text-teal-700">{resolvedMcpUrl}</p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-slate-300/70 bg-white/[0.16] p-0.5">
              {(["antigravity", "claude", "cursor"] as McpClientTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMcpTab(tab)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold capitalize transition ${
                    mcpTab === tab
                      ? "border-teal-600/60 bg-teal-500/[0.12] text-teal-900"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5 text-slate-500" />
              {mcpConfigs[mcpTab].title}
            </span>
            <button
              type="button"
              onClick={() => copyText("mcp", mcpConfigs[mcpTab].snippet)}
              className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800"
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

          <pre className="overflow-auto rounded-xl border border-slate-300/65 bg-white/[0.18] p-3.5 font-mono text-xs text-slate-800">
            {mcpConfigs[mcpTab].snippet}
          </pre>
          <p className="mt-2 text-[11px] text-slate-500">
            File path: <code className="font-semibold text-slate-700">{mcpConfigs[mcpTab].pathHint}</code>
          </p>
        </div>
      )}

      <SectionNavFooter sections={PROMPT_SECTIONS} activeId={section} onChange={setSection} />
    </div>
  );
};
