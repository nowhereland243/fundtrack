import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { HeartPulse, Shield, SlidersHorizontal } from 'lucide-react';

export function MoneyPulseAndCushionCard({
  moneyPulse,
  safetyCushion,
  onOpenProfileModal,
}) {
  if (!moneyPulse && !safetyCushion) {
    return (
      <Card showContour={false} className="p-5 sm:p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-lime-400" />
              <h3 className="text-sm font-bold text-white">Money Pulse &amp; Safety Cushion</h3>
            </div>
            <ScopeBadge scope="LIVE · TODAY" />
          </div>
          <p className="text-xs text-emerald-200/75 mt-3 leading-relaxed">
            Transactions alone can&apos;t see your paycheck or savings buffer. Add 2 local numbers
            (Monthly Take-Home &amp; Liquid Cash) to unlock your 0–100 Money Pulse and months of runway.
          </p>
        </div>
        <div className="mt-4">
          <button
            onClick={onOpenProfileModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 text-xs font-bold transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Add 2 Numbers Locally</span>
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card showContour={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-4 h-4 text-lime-400" />
          <h3 className="text-sm font-bold text-white">Money Pulse &amp; Safety Cushion</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenProfileModal}
            className="text-[11px] font-mono text-lime-400 hover:underline cursor-pointer"
          >
            Edit Numbers
          </button>
          <ScopeBadge scope="LIVE · TODAY" />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {moneyPulse && (
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60">
                Money Pulse
              </span>
              <span className="text-xs font-mono text-lime-400 font-bold">{moneyPulse.label}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold font-mono text-white">{moneyPulse.score}</span>
              <span className="text-xs font-mono text-emerald-200/60">/ 100</span>
            </div>
            <div className="mt-2.5 space-y-1">
              {moneyPulse.breakdown.map((b) => (
                <div key={b.label} className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-200/70">{b.label}</span>
                  <span className="text-white">{b.pts}/{b.max}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {safetyCushion && (
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60">
                  Safety Cushion
                </span>
                <Shield className="w-3.5 h-3.5 text-emerald-300" />
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold font-mono text-emerald-300">
                  {safetyCushion.runwayMonths}
                </span>
                <span className="text-xs font-mono text-emerald-200/70">months runway</span>
              </div>
              <div className="text-[11px] text-emerald-200/70 mt-1">
                Based on ${safetyCushion.monthlyEssentialBurn.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo essential burn
              </div>
            </div>
            <div className="mt-3 text-[11px] font-mono text-lime-300">
              {safetyCushion.nextTargetAmount > 0
                ? `+$${safetyCushion.nextTargetAmount.toLocaleString('en-US', { maximumFractionDigits: 0 })} to reach ${safetyCushion.targetMonths}-mo cushion`
                : `${safetyCushion.targetMonths}-month cushion achieved`}
            </div>
          </div>
        )}
      </div>

      <IntentionCue text="Measures real spending & cashflow resilience (savings rate, cash runway, and flex pace) — zero guessed external scores." />
    </Card>
  );
}
