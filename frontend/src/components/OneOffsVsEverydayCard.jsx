import React from 'react';
import { Card } from './tremor/Card';
import { ArrowRight } from 'lucide-react';

export function OneOffsVsEverydayCard({ split, onOpenReceipts }) {
  if (!split) return null;

  const combined = Math.round((split.everydayTotal || 0) + (split.oneOffTotal || 0));
  const topOneOffs = split.topOneOffs || [];

  return (
    <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">One-Offs vs. Everyday</h3>
            <p className="text-xs text-emerald-200/70 mt-0.5">
              Keep big life moments separate from normal habits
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
            How to read this: A flight home or dentist bill isn&apos;t a bad habit. Tag big moments so your normal month stays clear.
          </span>
        </div>

        {/* Split Bar Header + Progress Bar */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-white font-bold">
              Period Total: ${combined.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </span>
            <span className="text-emerald-300 font-semibold">
              Everyday: ${Math.round(split.everydayTotal || 0).toLocaleString('en-US')} ({Math.round(split.everydayPct || 0)}%)
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden flex">
            <div
              className="h-full bg-emerald-400 transition-all duration-500"
              style={{ width: `${split.everydayPct}%` }}
              title={`Everyday: $${Math.round(split.everydayTotal || 0).toLocaleString()}`}
            />
            <div
              className="h-full bg-indigo-400 transition-all duration-500"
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
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-emerald-100 font-medium truncate">
                  {tx.payee || tx.merchantName || 'One-Off Outlay'}
                </span>
                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-400/15 text-indigo-300 border border-indigo-400/30">
                    Life Moment
                  </span>
                  <span className="font-mono font-bold text-white">
                    ${Math.round(Number(tx.amount) || 0).toLocaleString('en-US')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {onOpenReceipts && (
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
          <span className="text-[11px] font-mono text-emerald-200/60">
            {split.oneOffCount} life moments &bull; {split.everydayCount} everyday txs
          </span>
          <button
            onClick={onOpenReceipts}
            className="inline-flex items-center gap-1 font-mono text-lime-400 hover:underline cursor-pointer"
          >
            <span>Tag Life Moments in Receipts</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </Card>
  );
}
