import React from "react";
import { twMerge } from "tailwind-merge";
import TopographicOverlay from "../TopographicOverlay";

export function Card({
  children,
  className,
  decoration,
  decorationColor = "lime",
  showContour = false,
  surface = "dark" // "dark" | "white"
}) {
  const decorationColorMap = {
    lime: {
      top: "border-t-4 border-t-lime-400",
      left: "border-l-4 border-l-lime-400",
      right: "border-r-4 border-r-lime-400",
      bottom: "border-b-4 border-b-lime-400",
    },
    emerald: {
      top: "border-t-4 border-t-emerald-400",
      left: "border-l-4 border-l-emerald-400",
      right: "border-r-4 border-r-emerald-400",
      bottom: "border-b-4 border-b-emerald-400",
    },
    amber: {
      top: "border-t-4 border-t-amber-400",
      left: "border-l-4 border-l-amber-400",
      right: "border-r-4 border-r-amber-400",
      bottom: "border-b-4 border-b-amber-400",
    },
    rose: {
      top: "border-t-4 border-t-rose-400",
      left: "border-l-4 border-l-rose-400",
      right: "border-r-4 border-r-rose-400",
      bottom: "border-b-4 border-b-rose-400",
    },
    red: {
      top: "border-t-4 border-t-rose-400",
      left: "border-l-4 border-l-rose-400",
      right: "border-r-4 border-r-rose-400",
      bottom: "border-b-4 border-b-rose-400",
    },
  };
  const activeColor = decorationColorMap[decorationColor] || decorationColorMap.lime;
  const decorationClass = decoration ? activeColor[decoration] : null;

  const isWhite = surface === "white";

  return (
    <div
      className={twMerge(
        "relative rounded-[28px] sm:rounded-[32px] transition-all duration-200 overflow-hidden",
        isWhite
          ? "bg-white text-neutral-900 border border-neutral-200/90 shadow-2xl p-6 sm:p-8 lg:p-9"
          : "bg-[#0D1B10]/90 backdrop-blur-xl border border-white/10 text-slate-100 shadow-2xl p-5 sm:p-6 lg:p-8 hover:border-lime-500/30",
        decorationClass,
        className
      )}
    >
      {showContour && <TopographicOverlay className={isWhite ? "opacity-10" : "opacity-25"} />}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function Metric({ children, className }) {
  return (
    <p className={twMerge("text-2xl sm:text-3xl font-bold tracking-tight font-mono text-white", className)}>
      {children}
    </p>
  );
}

export function Text({ children, className }) {
  return (
    <p className={twMerge("text-xs font-mono uppercase tracking-[0.12em] text-emerald-300/70", className)}>
      {children}
    </p>
  );
}

export function Title({ children, className }) {
  return (
    <h3 className={twMerge("text-lg sm:text-xl font-semibold tracking-tight text-white flex items-center gap-2.5", className)}>
      {children}
    </h3>
  );
}

export function Subtitle({ children, className }) {
  return (
    <p className={twMerge("text-xs text-emerald-200/60 mt-1.5 leading-relaxed font-normal", className)}>
      {children}
    </p>
  );
}
