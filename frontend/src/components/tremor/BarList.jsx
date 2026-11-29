import React from "react";
import { twMerge } from "tailwind-merge";

export function BarList({
  data = [],
  valueFormatter = (val) => "$" + Number(val).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  color = "lime",
  showPercentage = true,
  className,
}) {
  if (!data || data.length === 0) return <div className="text-emerald-200/50 text-sm py-4 text-center font-mono">No data available</div>;

  const maxValue = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const totalValue = data.reduce((acc, item) => acc + (Number(item.value) || 0), 0);

  const barColorMap = {
    lime: "bg-lime-400/20 group-hover:bg-lime-400/30",
    emerald: "bg-emerald-500/20 group-hover:bg-emerald-500/30",
    blue: "bg-blue-500/20 group-hover:bg-blue-500/30",
    violet: "bg-violet-500/20 group-hover:bg-violet-500/30",
    amber: "bg-amber-500/20 group-hover:bg-amber-500/30",
    rose: "bg-rose-500/20 group-hover:bg-rose-500/30",
  };

  return (
    <div className={twMerge("space-y-2.5 w-full", className)}>
      {data.map((item, idx) => {
        const val = Number(item.value) || 0;
        const widthPct = Math.max(Math.round((val / maxValue) * 100), 2);
        const sharePct = totalValue > 0 ? ((val / totalValue) * 100).toFixed(1) : 0;

        return (
          <div key={item.name + idx} className="group relative flex items-center justify-between py-1.5 px-3 rounded-xl hover:bg-white/5 transition-all">
            {/* Background progress bar */}
            <div
              className="absolute left-0 top-0 bottom-0 rounded-xl transition-all duration-500 opacity-25"
              style={{
                width: widthPct + "%",
                backgroundColor: item.barHexColor || undefined,
              }}
            >
              {!item.barHexColor && <div className={twMerge("w-full h-full rounded-xl", barColorMap[color] || barColorMap.lime)} />}
            </div>

            {/* Label and Subtitle */}
            <div className="relative z-10 flex items-center gap-2.5 max-w-[68%] min-w-0 pr-2">
              <span className="flex-shrink-0 w-5 text-xs text-emerald-400/60 font-mono text-right">{idx + 1}.</span>
              <div className="truncate">
                <span className="text-sm font-semibold text-slate-100 group-hover:text-white transition-colors truncate block">
                  {item.name}
                </span>
                {item.subtitle && (
                  <span className="text-xs text-emerald-200/50 block truncate font-mono">{item.subtitle}</span>
                )}
              </div>
            </div>

            {/* Values */}
            <div className="relative z-10 flex items-center gap-2.5 flex-shrink-0 font-mono">
              {showPercentage && (
                <span className="text-xs text-emerald-300/60">
                  {sharePct}%
                </span>
              )}
              <span className="text-sm font-bold text-white tracking-tight">
                {valueFormatter(val)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
