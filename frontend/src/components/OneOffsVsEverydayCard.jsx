import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { Sparkles, ArrowRight } from 'lucide-react';

export function OneOffsVsEverydayCard({ split, onOpenReceipts }) {
  if (!split) return null;

  return (
    <Card showContour={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-lime-400" />
          <h3 className="text-sm font-bold text-white">One-Offs vs. Everyday</h3>
        </div>
        <ScopeBadge scope="FILTERED PERIOD" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60">
            Everyday Baseline
          </div>
          <div className="text-lg font-bold font-mono text-white mt-0.5">
            ${split.everydayTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-emerald-300 font-mono">
            {split.everydayPct}% &bull; {split.everydayCount} txs
          </div>
        </div>
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60">
            One-Offs &amp; Life Moments
          </div>
          <div className="text-lg font-bold font-mono text-amber-300 mt-0.5">
            ${split.oneOffTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-amber-300/80 font-mono">
            {split.oneOffPct}% &bull; {split.oneOffCount} txs
          </div>
        </div>
      </div>

      <div className="mt-3 h-2.5 w-full rounded-full bg-white/10 overflow-hidden flex">
        <div className="h-full bg-emerald-400" style={{ width: `${split.everydayPct}%` }} />
        <div className="h-full bg-amber-400" style={{ width: `${split.oneOffPct}%` }} />
      </div>

      {onOpenReceipts && (
        <div className="mt-3 flex justify-end">
          <button
            onClick={onOpenReceipts}
            className="inline-flex items-center gap-1 text-xs font-mono text-lime-400 hover:underline cursor-pointer"
          >
            <span>Tag Life Moments in Receipts</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <IntentionCue text="Separates recurring daily habits from rare life moments ($450+ or tagged in Receipts) so a single flight or move doesn't feel like lifestyle creep." />
    </Card>
  );
}
