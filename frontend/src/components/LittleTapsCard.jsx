import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { Coffee } from 'lucide-react';

export function LittleTapsCard({ littleTaps }) {
  if (!littleTaps) return null;

  return (
    <Card showContour={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Coffee className="w-4 h-4 text-lime-400" />
          <h3 className="text-sm font-bold text-white">Little Taps, Big Total (&lt;$25)</h3>
        </div>
        <ScopeBadge scope="FILTERED PERIOD" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="text-[10px] font-mono uppercase text-emerald-200/60">Small Taps</div>
          <div className="text-lg font-bold font-mono text-white mt-0.5">{littleTaps.count}</div>
          <div className="text-[11px] font-mono text-emerald-300">{littleTaps.pctOfTotal}% of spend</div>
        </div>
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="text-[10px] font-mono uppercase text-emerald-200/60">Monthly Avg</div>
          <div className="text-lg font-bold font-mono text-lime-400 mt-0.5">
            ${littleTaps.monthlyAvg.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] font-mono text-emerald-200/60">under $25 each</div>
        </div>
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="text-[10px] font-mono uppercase text-emerald-200/60">Annualized</div>
          <div className="text-lg font-bold font-mono text-amber-300 mt-0.5">
            ${littleTaps.annualized.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] font-mono text-emerald-200/60">per year pace</div>
        </div>
      </div>

      {littleTaps.topMerchants.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60">
            Top Frequent Small-Tap Spots
          </div>
          {littleTaps.topMerchants.map((m) => (
            <div key={m.payee} className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-white/5">
              <div className="truncate pr-2">
                <span className="text-white font-medium">{m.payee}</span>
                <span className="text-emerald-200/60 font-mono ml-2">({m.count}x · avg ${m.avg})</span>
              </div>
              <span className="font-mono font-bold text-lime-300 flex-shrink-0">
                ${m.total.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
          ))}
        </div>
      )}

      <IntentionCue text="Highlights purchases under $25 — coffee, snacks, transit, and quick taps — annualized so tiny habits are easy to spot." />
    </Card>
  );
}
