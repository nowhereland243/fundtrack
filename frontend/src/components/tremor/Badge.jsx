import React from "react";
import { twMerge } from "tailwind-merge";

export function Badge({ children, color = "emerald", className, size = "sm" }) {
  const colorMap = {
    lime: "bg-lime-400/15 text-lime-400 border-lime-400/35 font-mono",
    mint: "bg-[#EBF5EC] text-emerald-900 border-[#CBE5CE] font-medium",
    pine: "bg-[#162816] text-white border-white/20 font-medium",
    emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 font-mono",
    blue: "bg-blue-500/15 text-blue-300 border-blue-500/30 font-mono",
    indigo: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30 font-mono",
    violet: "bg-violet-500/15 text-violet-300 border-violet-500/30 font-mono",
    amber: "bg-amber-500/15 text-amber-300 border-amber-500/30 font-mono",
    rose: "bg-rose-500/15 text-rose-300 border-rose-500/30 font-mono",
    slate: "bg-slate-800/80 text-slate-300 border-slate-700/80 font-mono",
    cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30 font-mono",
    red: "bg-red-500/15 text-red-300 border-red-500/30 font-mono",
  };

  const sizeMap = {
    xs: "px-2 py-0.5 text-[10px]",
    sm: "px-2.5 py-0.5 text-[11px]",
    md: "px-3 py-1 text-xs",
  };

  return (
    <span
      className={twMerge(
        "inline-flex items-center gap-1.5 font-medium rounded-full border whitespace-nowrap leading-none transition-colors",
        colorMap[color] || colorMap.emerald,
        sizeMap[size] || sizeMap.sm,
        className
      )}
    >
      {children}
    </span>
  );
}
