import React from "react";

export type KpiAccent = "teal" | "indigo" | "amber" | "sky" | "rose";

export interface TriColorKpiItem {
  label: string;
  value: string;
  sub: string;
  color: KpiAccent;
  pct?: number;
}

const KPI_COLORS: Record<
  KpiAccent,
  { bar: string; val: string; pill: string; track: string; fill: string }
> = {
  teal: {
    bar: "bg-[#0d9488]",
    val: "text-[#0f766e]",
    pill: "bg-teal-50/90 text-teal-800 ring-teal-200",
    track: "bg-teal-100/80",
    fill: "bg-gradient-to-r from-[#0d9488] to-emerald-500",
  },
  indigo: {
    bar: "bg-[#4f46e5]",
    val: "text-indigo-700",
    pill: "bg-indigo-50/90 text-indigo-800 ring-indigo-200",
    track: "bg-indigo-100/80",
    fill: "bg-gradient-to-r from-indigo-600 to-violet-500",
  },
  amber: {
    bar: "bg-[#f59e0b]",
    val: "text-amber-700",
    pill: "bg-amber-50/90 text-amber-800 ring-amber-200",
    track: "bg-amber-100/80",
    fill: "bg-gradient-to-r from-amber-500 to-orange-500",
  },
  sky: {
    bar: "bg-[#0284c7]",
    val: "text-sky-700",
    pill: "bg-sky-50/90 text-sky-800 ring-sky-200",
    track: "bg-sky-100/80",
    fill: "bg-gradient-to-r from-sky-600 to-cyan-500",
  },
  rose: {
    bar: "bg-[#e11d48]",
    val: "text-rose-700",
    pill: "bg-rose-50/90 text-rose-800 ring-rose-200",
    track: "bg-rose-100/80",
    fill: "bg-gradient-to-r from-rose-600 to-orange-500",
  },
};

export const TriColorKpiStrip: React.FC<{
  items: TriColorKpiItem[];
}> = ({ items }) => {
  const colsClass =
    items.length <= 3
      ? "grid-cols-1 sm:grid-cols-3"
      : "grid-cols-2 lg:grid-cols-4";

  return (
    <div className={`grid gap-3.5 ${colsClass}`}>
      {items.map((item) => {
        const pal = KPI_COLORS[item.color];
        return (
          <div
            key={item.label}
            className="relative overflow-hidden rounded-2xl border border-white/85 bg-white/[0.66] p-4 shadow-[0_6px_24px_rgb(15,23,42,0.05)] ring-1 ring-slate-900/[0.06] backdrop-blur-md transition hover:bg-white/[0.76]"
          >
            <div className={`absolute inset-x-0 top-0 h-1 ${pal.bar}`} />
            <div className="flex items-start justify-between gap-2 pt-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {item.label}
              </p>
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${pal.bar}`}
              />
            </div>
            <p className={`mt-1.5 text-2xl font-extrabold tracking-tight ${pal.val}`}>
              {item.value}
            </p>
            <p className="mt-1 truncate text-[11px] font-semibold text-slate-600">
              {item.sub}
            </p>
            {typeof item.pct === "number" && (
              <div className={`mt-2.5 h-1.5 w-full overflow-hidden rounded-full ${pal.track}`}>
                <div
                  className={`h-full rounded-full ${pal.fill}`}
                  style={{ width: `${Math.min(100, Math.max(4, item.pct))}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
