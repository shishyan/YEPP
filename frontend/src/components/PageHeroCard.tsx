import React from "react";

export type HeroAccent =
  | "teal_amber"
  | "emerald_indigo"
  | "teal_coral"
  | "sky_amber"
  | "indigo_teal"
  | "emerald_amber"
  | "coral_teal"
  | "sky_orange"
  | "amber_teal"
  | "violet_teal";

export interface PageHeroMetric {
  label: string;
  value: string;
}

export interface PageHeroCardProps {
  accent?: HeroAccent;
  badge: string;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  metrics?: PageHeroMetric[];
  rightSlot?: React.ReactNode;
}

export const PageHeroCard: React.FC<PageHeroCardProps> = ({
  badge,
  title,
  subtitle,
  icon: Icon,
  metrics,
  rightSlot,
}) => {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-white/75 border-l-[3px] border-l-teal-600/80 bg-white/[0.34] p-5 shadow-[0_8px_30px_rgb(15,23,42,0.07),inset_0_1px_0_rgb(255,255,255,0.82)] ring-1 ring-slate-900/[0.08] backdrop-blur-[5px] backdrop-saturate-150 transition-colors">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/[0.38] text-teal-700 ring-1 ring-slate-900/[0.07]">
            <Icon className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full border border-dashed border-slate-500/60 bg-white/[0.30] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
              {badge}
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {title}
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-700 sm:text-sm">
              {subtitle}
            </p>
          </div>
        </div>

        {(metrics?.length || rightSlot) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {metrics?.map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-white/75 bg-white/[0.30] px-3 py-1.5 text-left text-slate-800 ring-1 ring-slate-900/[0.06]"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  {m.label}
                </p>
                <p className="text-xs font-extrabold text-slate-900">{m.value}</p>
              </div>
            ))}
            {rightSlot}
          </div>
        )}
      </div>
    </section>
  );
};
