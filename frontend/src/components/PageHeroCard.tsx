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

const ACCENT_MAP: Record<
  HeroAccent,
  { bar: string; badgeBg: string; iconBg: string; glow: string }
> = {
  teal_amber: {
    bar: "from-[#0d9488] via-indigo-500 to-amber-400",
    badgeBg: "bg-teal-50/90 text-teal-800 ring-teal-200",
    iconBg: "from-[#0d9488] to-indigo-600",
    glow: "bg-amber-200/35",
  },
  emerald_indigo: {
    bar: "from-emerald-600 via-indigo-500 to-amber-400",
    badgeBg: "bg-indigo-50/90 text-indigo-800 ring-indigo-200",
    iconBg: "from-emerald-600 to-indigo-700",
    glow: "bg-indigo-200/35",
  },
  teal_coral: {
    bar: "from-[#0d9488] via-indigo-500 to-rose-400",
    badgeBg: "bg-teal-50/90 text-teal-800 ring-teal-200",
    iconBg: "from-[#0d9488] to-indigo-600",
    glow: "bg-rose-200/30",
  },
  sky_amber: {
    bar: "from-sky-600 via-indigo-500 to-amber-400",
    badgeBg: "bg-sky-50/90 text-sky-800 ring-sky-200",
    iconBg: "from-sky-600 to-indigo-600",
    glow: "bg-amber-200/30",
  },
  indigo_teal: {
    bar: "from-indigo-600 via-teal-500 to-amber-400",
    badgeBg: "bg-indigo-50/90 text-indigo-800 ring-indigo-200",
    iconBg: "from-indigo-600 to-teal-600",
    glow: "bg-teal-200/35",
  },
  emerald_amber: {
    bar: "from-emerald-600 via-indigo-500 to-amber-500",
    badgeBg: "bg-emerald-50/90 text-emerald-800 ring-emerald-200",
    iconBg: "from-emerald-600 to-indigo-600",
    glow: "bg-amber-200/30",
  },
  coral_teal: {
    bar: "from-rose-500 via-amber-400 to-[#0d9488]",
    badgeBg: "bg-rose-50/90 text-rose-800 ring-rose-200",
    iconBg: "from-rose-500 to-indigo-600",
    glow: "bg-teal-200/35",
  },
  sky_orange: {
    bar: "from-sky-600 via-indigo-500 to-amber-500",
    badgeBg: "bg-sky-50/90 text-sky-800 ring-sky-200",
    iconBg: "from-sky-600 to-indigo-600",
    glow: "bg-orange-200/30",
  },
  amber_teal: {
    bar: "from-amber-500 via-indigo-500 to-teal-600",
    badgeBg: "bg-amber-50/90 text-amber-800 ring-amber-200",
    iconBg: "from-amber-500 to-indigo-600",
    glow: "bg-teal-200/30",
  },
  violet_teal: {
    bar: "from-indigo-600 via-teal-500 to-amber-400",
    badgeBg: "bg-indigo-50/90 text-indigo-800 ring-indigo-200",
    iconBg: "from-indigo-600 to-teal-600",
    glow: "bg-emerald-200/30",
  },
};

const METRIC_CHIP_THEMES = [
  "border-teal-200/80 bg-teal-50/75 text-teal-800",
  "border-indigo-200/80 bg-indigo-50/75 text-indigo-800",
  "border-amber-200/80 bg-amber-50/75 text-amber-800",
];

export interface PageHeroMetric {
  label: string;
  value: string;
}

export interface PageHeroCardProps {
  accent: HeroAccent;
  badge: string;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  metrics?: PageHeroMetric[];
  rightSlot?: React.ReactNode;
}

export const PageHeroCard: React.FC<PageHeroCardProps> = ({
  accent,
  badge,
  title,
  subtitle,
  icon: Icon,
  metrics,
  rightSlot,
}) => {
  const pal = ACCENT_MAP[accent];

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/85 bg-white/[0.70] shadow-[0_8px_32px_rgb(15,23,42,0.06)] ring-1 ring-slate-900/[0.08] backdrop-blur-md">
      <div className={`h-1.5 w-full bg-gradient-to-r ${pal.bar}`} />
      <div className={`pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl ${pal.glow}`} />

      <div className="relative flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${pal.iconBg}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ring-1 ${pal.badgeBg}`}>
              {badge}
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {title}
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              {subtitle}
            </p>
          </div>
        </div>

        {(metrics?.length || rightSlot) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:justify-end">
            {metrics?.map((m, i) => (
              <div
                key={m.label}
                className={`rounded-xl border px-3 py-2 text-left shadow-sm backdrop-blur-sm ${
                  METRIC_CHIP_THEMES[i % METRIC_CHIP_THEMES.length]
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                  {m.label}
                </p>
                <p className="text-xs font-extrabold">{m.value}</p>
              </div>
            ))}
            {rightSlot}
          </div>
        )}
      </div>
    </section>
  );
};
