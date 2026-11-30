import React from 'react';
import { Card } from './tremor/Card';

export function LittleTapsCard({ littleTaps }) {
  if (!littleTaps) return null;

  const clusters = littleTaps.clusters || [];
  const topMerchants = littleTaps.topMerchants || [];
  const hasClusters = clusters.length > 0;

  return (
    <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Little Taps, Big Total</h3>
            <p className="text-xs text-emerald-200/75 font-mono mt-0.5">
              {littleTaps.count} quick buys under $25 = ${littleTaps.annualized.toLocaleString('en-US', { maximumFractionDigits: 0 })}/yr annualized
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
            WORKS NOW
          </span>
        </div>

        {/* INTENTION Callout */}
        <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-100/80 leading-relaxed flex items-start gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime-400 flex-shrink-0 mt-0.5">
            INTENTION
          </span>
          <span>
            How to read this: Tap-to-pay makes $8 feel invisible. Here&apos;s what quick buys actually add up to over a full year.
          </span>
        </div>

        {/* 3 KPI Stats */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div>
            <div className="text-[11px] text-emerald-200/65">This Month</div>
            <div className="text-xl sm:text-2xl font-black font-mono text-white mt-0.5">
              ${Math.round(littleTaps.thisMonthTotal || littleTaps.monthlyAvg || 0).toLocaleString('en-US')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-emerald-200/65">Yearly Pace</div>
            <div className="text-xl sm:text-2xl font-black font-mono text-sky-400 mt-0.5">
              ${Math.round(littleTaps.annualized || 0).toLocaleString('en-US')}/yr
            </div>
          </div>
          <div>
            <div className="text-[11px] text-emerald-200/65">Avg Tap</div>
            <div className="text-xl sm:text-2xl font-black font-mono text-white mt-0.5">
              ${(littleTaps.avgTap || 0).toFixed(2)}
            </div>
          </div>
        </div>

        {/* Habit Cluster Rows */}
        <div className="mt-4 space-y-2">
          {hasClusters
            ? clusters.map((c) => (
                <div
                  key={c.label}
                  className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-emerald-100 font-medium truncate">
                    {c.label} ({c.count} taps)
                  </span>
                  <span className="font-mono font-bold text-white flex-shrink-0">
                    ${Math.round(c.monthlyAvg).toLocaleString('en-US')}/mo &middot; ${Math.round(c.annualized).toLocaleString('en-US')}/yr
                  </span>
                </div>
              ))
            : topMerchants.slice(0, 3).map((m) => (
                <div
                  key={m.payee}
                  className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-emerald-100 font-medium truncate">
                    {m.payee} ({m.count} taps)
                  </span>
                  <span className="font-mono font-bold text-white flex-shrink-0">
                    ${Math.round(m.total).toLocaleString('en-US')} &middot; avg ${m.avg}
                  </span>
                </div>
              ))}
        </div>
      </div>
    </Card>
  );
}
