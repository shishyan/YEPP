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

/**
 * Quiet context strip: section tabs are already rendered once in App.tsx's Context Sub-Bar,
 * so this renders ONLY when rightSlot carries active telemetry/actions for the current section.
 */
export const SectionFlowBar: React.FC<SectionFlowBarProps> = ({
  sections,
  activeId,
  rightSlot,
}) => {
  if (!rightSlot) return null;
  const idx = sections.findIndex((s) => s.id === activeId);
  const currentLabel = idx >= 0 ? sections[idx]?.label : sections[0]?.label ?? "";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-white bg-gradient-to-b from-white/[0.88] to-slate-50/[0.74] px-3.5 py-2 text-xs text-slate-700 shadow-[0_4px_14px_-2px_rgba(15,23,42,0.08),0_1px_2px_rgba(15,23,42,0.05),0_0_0_1px_rgba(15,23,42,0.05)] backdrop-blur-sm">
      <span className="font-medium text-slate-700">
        {idx >= 0 ? `Step ${idx + 1} of ${sections.length} · ` : ""}
        <span className="font-semibold text-slate-900">{currentLabel}</span>
      </span>
      <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>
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
    <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-white bg-gradient-to-b from-white/[0.90] to-slate-50/[0.76] px-4 py-3 shadow-[0_8px_22px_-4px_rgba(15,23,42,0.10),0_2px_6px_rgba(15,23,42,0.06),0_0_0_1px_rgba(15,23,42,0.055)] backdrop-blur-md">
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
        <div />
      )}
      <span className="text-[11px] font-semibold text-slate-600">
        Step {idx + 1} of {sections.length} · {sections[idx].label}
      </span>
      {next ? (
        <button
          type="button"
          onClick={() => onChange(next.id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600/50 bg-teal-500/[0.08] px-3.5 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-500/[0.15]"
        >
          Next: {next.label}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onChange(sections[0].id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600/50 bg-teal-500/[0.08] px-3.5 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-500/[0.15]"
        >
          Review Step 1: {sections[0].label}
        </button>
      )}
    </div>
  );
};
