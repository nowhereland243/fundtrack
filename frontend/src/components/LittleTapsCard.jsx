import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionBanner } from './ScopeBadge';

export function LittleTapsCard({ littleTaps }) {
  if (!littleTaps) return null;

  const clusters = littleTaps.clusters || [];
  const topMerchants = littleTaps.topMerchants || [];
  const hasClusters = clusters.length > 0;
  const skip2PerWeekYr = Math.round((littleTaps.avgTap || 0) * 104);

  return (
    <Card showContour={false} className="p-4 sm:p-6 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-[17px] font-bold text-white tracking-tight">Little Taps, Big Total</h3>
            <p className="text-xs text-emerald-200/75 font-mono mt-0.5 tabular-nums">
              {littleTaps.count} quick buys under $25 = ${littleTaps.annualized.toLocaleString('en-US', { maximumFractionDigits: 0 })}/yr annualized
            </p>
          </div>
          <ScopeBadge scope="FILTERED PERIOD" />
        </div>

        <IntentionBanner text="Tap-to-pay makes $8 feel invisible. Here’s what your quick buys actually add up to over a full year." />

        {/* 3 KPI Stats */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Monthly Avg</div>
            <div className="text-base sm:text-xl xl:text-2xl font-black font-mono text-white mt-0.5 tabular-nums whitespace-nowrap">
              ${Math.round(littleTaps.monthlyAvg || littleTaps.thisMonthTotal || 0).toLocaleString('en-US')}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Yearly Pace</div>
            <div className="text-base sm:text-xl xl:text-2xl font-black font-mono text-sky-400 mt-0.5 tabular-nums whitespace-nowrap">
              ${Math.round(littleTaps.annualized || 0).toLocaleString('en-US')}/yr
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Avg Tap</div>
            <div className="text-base sm:text-xl xl:text-2xl font-black font-mono text-white mt-0.5 tabular-nums whitespace-nowrap">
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
                  className="px-3 sm:px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-colors flex items-center justify-between gap-2 text-[11px] sm:text-xs"
                >
                  <span className="text-emerald-100 font-medium truncate min-w-0">
                    {c.label} ({c.count} taps)
                  </span>
                  <span className="font-mono font-bold text-white flex-shrink-0 tabular-nums whitespace-nowrap">
                    ${Math.round(c.monthlyAvg).toLocaleString('en-US')}/mo &middot; ${Math.round(c.annualized).toLocaleString('en-US')}/yr
                  </span>
                </div>
              ))
            : topMerchants.slice(0, 3).map((m) => (
                <div
                  key={m.payee}
                  className="px-3 sm:px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-colors flex items-center justify-between gap-2 text-[11px] sm:text-xs"
                >
                  <span className="text-emerald-100 font-medium truncate min-w-0">
                    {m.payee} ({m.count} taps)
                  </span>
                  <span className="font-mono font-bold text-white flex-shrink-0 tabular-nums whitespace-nowrap">
                    ${Math.round(m.total).toLocaleString('en-US')} &middot; avg ${m.avg}
                  </span>
                </div>
              ))}
        </div>
      </div>

      {skip2PerWeekYr > 0 && (
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono text-emerald-200/70 tabular-nums">
          <span>Easy win: skip 2 average taps/week</span>
          <strong className="text-lime-400 whitespace-nowrap">Frees ~${skip2PerWeekYr.toLocaleString('en-US')}/yr</strong>
        </div>
      )}
    </Card>
  );
}
