import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  History,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { api } from "../api";
import type { YppAuditReport } from "../types";

const PRESET_HANDLES = [
  "@guru-kula-desam",
  "@TamilDailyLife",
  "@karmicgenie",
  "@influenzian",
];

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function getRiskStyle(riskTier: string) {
  if (riskTier.toLowerCase().includes("low")) {
    return {
      badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
      bar: "bg-emerald-500",
      icon: ShieldCheck,
    };
  }
  if (riskTier.toLowerCase().includes("moderate")) {
    return {
      badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
      bar: "bg-amber-500",
      icon: AlertTriangle,
    };
  }
  return {
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    bar: "bg-rose-500",
    icon: ShieldAlert,
  };
}

export const YeppAuditor: React.FC = () => {
  const [handleOrUrl, setHandleOrUrl] = useState("@influenzian");
  const [useLiveYtdlp, setUseLiveYtdlp] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<YppAuditReport | null>(null);
  const [history, setHistory] = useState<YppAuditReport[]>([]);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    api
      .listAudits()
      .then((list) => {
        setHistory(list);
        if (list.length > 0) setReport(list[0]);
      })
      .catch(() => {});
  }, []);

  const runAudit = async (target?: string) => {
    const query = (target ?? handleOrUrl).trim();
    if (!query) return;
    setHandleOrUrl(query);
    setRunning(true);
    setError(null);
    try {
      const res = await api.runAudit({
        handle_or_url: query,
        use_live_ytdlp: useLiveYtdlp,
      });
      setReport(res);
      setHistory((prev) => [res, ...prev.filter((r) => r.id !== res.id)]);
      setCheckedItems({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit failed.");
    } finally {
      setRunning(false);
    }
  };

  const risk = report ? getRiskStyle(report.risk_tier) : null;
  const RiskIcon = risk?.icon ?? ShieldCheck;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-100">
          YEPP! 7-Dimension Compliance & Performance Auditor
        </h1>
        <p className="text-sm text-slate-400">
          Inspect any YouTube @handle against the 7 YPP authenticity & repetitious-content dimensions, median velocity, and remediation priorities.
        </p>
      </div>

      {/* Audit Input Bar */}
      <div className="studio-card p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAudit();
          }}
          className="flex flex-col gap-3 md:flex-row md:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={handleOrUrl}
              onChange={(e) => setHandleOrUrl(e.target.value)}
              placeholder="Enter @handle or https://youtube.com/@channel"
              className="studio-input pl-9"
              required
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700/80 bg-[#020617]/70 px-3 py-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={useLiveYtdlp}
              onChange={(e) => setUseLiveYtdlp(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            Live yt-dlp scan
          </label>

          <button type="submit" disabled={running} className="studio-btn-primary shrink-0">
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auditing Channel…
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Run 7-Dim Audit
              </>
            )}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500">Quick Presets:</span>
            {PRESET_HANDLES.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => void runAudit(h)}
                className="rounded-md border border-slate-800 bg-[#020617]/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
              >
                {h}
              </button>
            ))}
          </div>

          {history.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <History className="h-3.5 w-3.5" />
              <select
                value={report?.id ?? ""}
                onChange={(e) => {
                  const found = history.find((item) => item.id === e.target.value);
                  if (found) setReport(found);
                }}
                className="rounded-md border border-slate-700 bg-[#020617] px-2 py-1 text-xs text-slate-200"
              >
                {history.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.channel_handle} ({item.overall_score.toFixed(1)}/10)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {report ? (
        <div className="space-y-6">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card flex items-center justify-between gap-4 p-5 lg:col-span-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {report.channel_handle} · {report.source.replace(/_/g, " ")}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-slate-100">
                    {report.overall_score.toFixed(1)}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">/ 10.0</span>
                </div>
                {risk && (
                  <span
                    className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${risk.badge}`}
                  >
                    <RiskIcon className="h-3.5 w-3.5" />
                    {report.risk_tier}
                  </span>
                )}
              </div>

              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke={
                      report.overall_score >= 7.5
                        ? "#10b981"
                        : report.overall_score >= 5.5
                        ? "#f59e0b"
                        : "#f43f5e"
                    }
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${(report.overall_score / 10) * 263.89} 263.89`}
                  />
                </svg>
                <span className="absolute text-sm font-bold text-slate-100">
                  {Math.round(report.overall_score * 10)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Videos Analyzed</p>
                <p className="mt-1 text-2xl font-bold text-slate-100">
                  {report.total_videos_analyzed}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {report.long_form_count} Long · {report.shorts_count} Shorts
                </p>
              </div>
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Median Views</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">
                  {formatNumber(report.median_views)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Baseline per upload</p>
              </div>
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Average Views</p>
                <p className="mt-1 text-2xl font-bold text-amber-400">
                  {formatNumber(report.avg_views)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Mean across sample</p>
              </div>
              <div className="studio-card p-4">
                <p className="text-xs text-slate-400">Pass Dimensions</p>
                <p className="mt-1 text-2xl font-bold text-slate-100">
                  {report.dimensions.filter((d) => d.status === "pass").length}/
                  {report.dimensions.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">TubeShield 7-pt check</p>
              </div>
            </div>
          </div>

          {/* 7-Dimension Scorecard Bars */}
          <div className="studio-card p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-100">
              7-Dimension TubeShield YPP Scorecard
            </h2>
            <div className="space-y-4">
              {report.dimensions.map((dim) => {
                const pct = Math.min(100, Math.round((dim.score / dim.max_score) * 100));
                const barColor =
                  dim.status === "pass"
                    ? "bg-emerald-500"
                    : dim.status === "warn"
                    ? "bg-amber-500"
                    : "bg-rose-500";
                const statusPill =
                  dim.status === "pass"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : dim.status === "warn"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-rose-500/15 text-rose-300";
                return (
                  <div
                    key={dim.key}
                    className="rounded-xl border border-slate-800 bg-[#020617]/70 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">{dim.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusPill}`}
                        >
                          {dim.status}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-200">
                        {dim.score.toFixed(1)} / {dim.max_score.toFixed(0)}
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs md:grid-cols-2">
                      <p className="text-slate-300">
                        <span className="font-semibold text-slate-400">Finding: </span>
                        {dim.finding}
                      </p>
                      <p className="text-emerald-300/90">
                        <span className="font-semibold text-emerald-400">Fix: </span>
                        {dim.recommendation}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Good vs Bad */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card border-emerald-500/20 p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <ThumbsUp className="h-4 w-4" />
                The Good — What&apos;s Working
              </h3>
              <ul className="space-y-2">
                {report.whats_working.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-emerald-500/5 px-3 py-2 text-xs text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="studio-card border-amber-500/20 p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-300">
                <ThumbsDown className="h-4 w-4" />
                The Bad — Needs Attention
              </h3>
              <ul className="space-y-2">
                {report.needs_attention.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-amber-500/5 px-3 py-2 text-xs text-slate-200"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Top 3 Winners + Remediation Checklist */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card p-5 lg:col-span-6">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Award className="h-4 w-4 text-amber-400" />
                Top 3 Winners
              </h3>
              <div className="space-y-2.5">
                {report.top_winners.slice(0, 3).map((w, i) => (
                  <div
                    key={w.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#020617]/70 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-[11px] font-bold text-amber-300">
                          #{i + 1}
                        </span>
                        <p className="truncate text-xs font-semibold text-slate-100">{w.title}</p>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {w.is_short ? "Short" : "Long-Form"} · {Math.round(w.duration_sec)}s
                        {w.contains_synthetic_media ? " · AI Disclosed" : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-400">
                        {formatNumber(w.views)}
                      </p>
                      <p className="text-[10px] text-slate-500">views</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="studio-card p-5 lg:col-span-6">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
                <ClipboardCheck className="h-4 w-4 text-emerald-400" />
                Remediation Checklist
              </h3>
              <div className="space-y-2">
                {report.remediation_checklist.map((task, idx) => {
                  const key = `${report.id}-${idx}`;
                  const done = !!checkedItems[key];
                  return (
                    <label
                      key={key}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition ${
                        done
                          ? "border-emerald-500/30 bg-emerald-500/10 text-slate-400 line-through"
                          : "border-slate-800 bg-[#020617]/70 text-slate-200 hover:border-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="mt-0.5 h-4 w-4 accent-emerald-500"
                      />
                      <span>{task}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="studio-card p-10 text-center text-sm text-slate-400">
          Enter any YouTube @handle above and run your 7-dimension TubeShield YPP audit.
        </div>
      )}
    </div>
  );
};
