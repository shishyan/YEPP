import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

export interface FlowSection {
  id: string;
  label: string;
  hint?: string;
  badge?: string;
}

interface SectionFlowBarProps {
  sections: FlowSection[];
  activeId: string;
  onChange: (id: string) => void;
  rightSlot?: React.ReactNode;
}

export const SectionFlowBar: React.FC<SectionFlowBarProps> = ({
  sections,
  activeId,
  onChange,
  rightSlot,
}) => {
  const idx = sections.findIndex((s) => s.id === activeId);
  const prev = idx > 0 ? sections[idx - 1] : null;
  const next = idx >= 0 && idx < sections.length - 1 ? sections[idx + 1] : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/90 bg-white/85 p-2 shadow-sm ring-1 ring-slate-900/[0.06] backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-1.5">
        {sections.map((sec, sIdx) => {
          const active = sec.id === activeId;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onChange(sec.id)}
              className={`group flex items-center gap-2 rounded-xl px-3.5 py-2 text-left text-xs font-semibold transition ${
                active
                  ? "bg-gradient-to-r from-[#0d9488] to-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100/90 hover:text-slate-900"
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 text-slate-700 group-hover:bg-teal-100 group-hover:text-teal-800"
                }`}
              >
                {sIdx + 1}
              </span>
              <span>{sec.label}</span>
              {sec.badge && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-teal-50 text-teal-700"
                  }`}
                >
                  {sec.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 px-1">
        {rightSlot}
        {sections.length > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!prev}
              onClick={() => prev && onChange(prev.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-teal-400 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              title={prev ? `Back to ${prev.label}` : "First section"}
            >
              <ArrowLeft className="h-3 w-3" />
              Prev
            </button>
            <button
              type="button"
              disabled={!next}
              onClick={() => next && onChange(next.id)}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
              title={next ? `Continue to ${next.label}` : "Last section"}
            >
              Next
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface SectionNavFooterProps {
  sections: FlowSection[];
  activeId: string;
  onChange: (id: string) => void;
}

export const SectionNavFooter: React.FC<SectionNavFooterProps> = ({
  sections,
  activeId,
  onChange,
}) => {
  const idx = sections.findIndex((s) => s.id === activeId);
  if (idx === -1) return null;
  const prev = idx > 0 ? sections[idx - 1] : null;
  const next = idx < sections.length - 1 ? sections[idx + 1] : null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-sm ring-1 ring-slate-900/[0.06] backdrop-blur-md">
      {prev ? (
        <button
          type="button"
          onClick={() => onChange(prev.id)}
          className="studio-btn-secondary px-3.5 py-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back: {prev.label}
        </button>
      ) : (
        <span className="text-xs font-medium text-slate-400">
          Section 1 of {sections.length}
        </span>
      )}

      <span className="hidden text-xs font-medium text-slate-500 sm:inline">
        Step {idx + 1} of {sections.length}
      </span>

      {next ? (
        <button
          type="button"
          onClick={() => onChange(next.id)}
          className="studio-btn-primary px-4 py-1.5 text-xs"
        >
          Next: {next.label}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ) : (
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
          All Sections Reviewed
        </span>
      )}
    </div>
  );
};
