import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionBanner } from './ScopeBadge';
import { ArrowRight } from 'lucide-react';

export function OneOffsVsEverydayCard({ split, onOpenReceipts }) {
  if (!split) return null;

  const combined = Math.round((split.everydayTotal || 0) + (split.oneOffTotal || 0));
  const topOneOffs = split.topOneOffs || [];

  return (
    <Card showContour={false} className="p-5 sm:p-6 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-[17px] font-bold text-white tracking-tight">One-Offs vs. Everyday</h3>
            <p className="text-xs text-emerald-200/70 mt-0.5">
              Keep big life moments separate from normal habits
            </p>
          </div>
          <ScopeBadge scope="FILTERED PERIOD" />
        </div>

        <IntentionBanner text="A flight home or dentist bill isn’t a bad habit. Tag big moments so your normal month stays clear." />

        {/* Split Bar Header + Progress Bar */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-white font-bold">
              Period Total: ${combined.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </span>
            <span className="text-emerald-300 font-semibold">
              Everyday: ${Math.round(split.everydayTotal || 0).toLocaleString('en-US')} ({Math.round(split.everydayPct || 0)}%)
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/[0.08] overflow-hidden flex gap-[3px]">
            <div
              className="h-full bg-emerald-400 rounded-l-full transition-all duration-500"
              style={{ width: `${split.everydayPct}%` }}
              title={`Everyday: $${Math.round(split.everydayTotal || 0).toLocaleString()}`}
            />
            <div
              className="h-full bg-indigo-400 rounded-r-full transition-all duration-500"
              style={{ width: `${split.oneOffPct}%` }}
              title={`One-Offs: $${Math.round(split.oneOffTotal || 0).toLocaleString()}`}
            />
          </div>
        </div>

        {/* Top One-Off / Life Moment Rows */}
        {topOneOffs.length > 0 && (
          <div className="mt-4 space-y-2">
            {topOneOffs.slice(0, 3).map((tx, idx) => (
              <div
                key={tx.id || idx}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-colors flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-emerald-100 font-medium truncate">
                  {tx.payee || tx.merchantName || 'One-Off Outlay'}
                </span>
                <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-400/15 text-indigo-300 border border-indigo-400/30 whitespace-nowrap flex-shrink-0">
                    Life Moment
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                    ${Math.round(Number(tx.amount) || 0).toLocaleString('en-US')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {onOpenReceipts && (
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[11px] font-mono text-emerald-200/60 tabular-nums whitespace-nowrap">
            {split.oneOffCount} life moments &bull; {split.everydayCount} everyday txs
          </span>
          <button
            onClick={onOpenReceipts}
            className="inline-flex items-center gap-1 font-mono text-lime-400 hover:underline cursor-pointer whitespace-nowrap flex-shrink-0"
          >
            <span>Tag Life Moments in Receipts</span>
            <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
          </button>
        </div>
      )}
    </Card>
  );
}
