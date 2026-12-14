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
  { border: string; track: string; fill: string }
> = {
  teal: {
    border: "border-white",
    track: "bg-slate-300/45",
    fill: "bg-[#0d9488]",
  },
  indigo: {
    border: "border-white",
    track: "bg-slate-300/45",
    fill: "bg-[#4f46e5]",
  },
  amber: {
    border: "border-white",
    track: "bg-slate-300/45",
    fill: "bg-[#d97706]",
  },
  sky: {
    border: "border-white",
    track: "bg-slate-300/45",
    fill: "bg-slate-500",
  },
  rose: {
    border: "border-rose-200",
    track: "bg-rose-200/50",
    fill: "bg-rose-500",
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
            className={`relative overflow-hidden rounded-xl border-2 ${pal.border} bg-gradient-to-b from-white/[0.92] to-slate-50/[0.78] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_8px_20px_-4px_rgba(15,23,42,0.11),0_16px_32px_-10px_rgba(15,23,42,0.08),0_0_0_1px_rgba(15,23,42,0.055)] backdrop-blur-md transition-all hover:from-white/[0.97] hover:to-white/[0.88] hover:shadow-[0_2px_4px_rgba(15,23,42,0.08),0_12px_26px_-4px_rgba(15,23,42,0.14),0_0_0_1px_rgba(13,148,136,0.20)]`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              {item.label}
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
              {item.value}
            </p>
            <p className="mt-1 truncate text-[11px] font-medium text-slate-700">
              {item.sub}
            </p>
            {typeof item.pct === "number" && (
              <div className={`mt-2.5 h-1 w-full overflow-hidden rounded-full ${pal.track}`}>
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
