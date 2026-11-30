import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge } from './ScopeBadge';
import { SlidersHorizontal } from 'lucide-react';

export function MoneyPulseAndCushionCard({
  moneyPulse,
  safetyCushion,
  onOpenProfileModal,
}) {
  if (!moneyPulse && !safetyCushion) {
    return (
      <Card showContour={false} className="lg:col-span-2 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white">Money Pulse &amp; Safety Cushion</h3>
            <ScopeBadge scope="OPT-IN" />
          </div>
          <p className="text-xs text-emerald-200/75 mt-2 leading-relaxed max-w-2xl">
            Transactions alone can&apos;t see your paycheck or savings buffer. Add 2 local numbers
            (Monthly Take-Home &amp; Liquid Cash) to unlock your 0–100 Money Pulse and days of breathing room.
          </p>
        </div>
        <button
          onClick={onOpenProfileModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 text-xs font-bold transition-colors cursor-pointer flex-shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Add 2 Numbers Locally</span>
        </button>
      </Card>
    );
  }

  const score = moneyPulse?.score ?? 0;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  const runwayDays = safetyCushion?.runwayDays ?? 0;
  const progressPct = safetyCushion?.progressTo90Pct ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
      {/* Left Card: Money Pulse (0-100 4-part checkup) */}
      <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Money Pulse</h3>
            <p className="text-xs text-emerald-200/70 font-mono mt-0.5">
              {moneyPulse ? `${moneyPulse.score} / 100 · ${moneyPulse.label}` : 'Add Take-Home & Cash to unlock'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenProfileModal && (
              <button
                onClick={onOpenProfileModal}
                className="text-[11px] font-mono text-lime-400 hover:underline cursor-pointer"
              >
                Edit
              </button>
            )}
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
              OPT-IN
            </span>
          </div>
        </div>

        {/* INTENTION Callout */}
        <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-100/80 leading-relaxed flex items-start gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime-400 flex-shrink-0 mt-0.5">
            INTENTION
          </span>
          <span>
            How to read this: A calm 4-part checkup on how smoothly your money is working—not a credit score.
          </span>
        </div>

        {moneyPulse && (
          <div className="mt-5 flex flex-col sm:flex-row items-center gap-5">
            {/* Circular SVG Ring */}
            <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#4ADE80"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black font-mono text-white leading-none">{moneyPulse.score}</span>
                <span className="text-[10px] font-mono text-emerald-200/60 mt-0.5">/ 100</span>
              </div>
            </div>

            {/* 4 Horizontal Progress Bars */}
            <div className="flex-1 w-full space-y-2.5">
              {moneyPulse.breakdown.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-100/90">{b.label}</span>
                    <span className="font-bold" style={{ color: b.color || '#4ADE80' }}>
                      {b.score}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(4, b.score))}%`,
                        backgroundColor: b.color || '#4ADE80',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Right Card: Safety Cushion */}
      <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Safety Cushion</h3>
              <p className="text-xs text-emerald-200/70 font-mono mt-0.5">
                {safetyCushion
                  ? `${runwayDays} days of breathing room · $${safetyCushion.liquidCash.toLocaleString('en-US', { maximumFractionDigits: 0 })} liquid cash`
                  : 'Add Liquid Cash to calculate runway'}
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
              OPT-IN
            </span>
          </div>

          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-100/80 leading-relaxed flex items-start gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime-400 flex-shrink-0 mt-0.5">
              INTENTION
            </span>
            <span>
              How to read this: If income paused tomorrow, this is how long your cash covers normal life. 3 months is the sweet spot.
            </span>
          </div>
        </div>

        {safetyCushion && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <div className="text-[11px] text-emerald-200/65">Breathing Room</div>
                <div className="text-xl sm:text-2xl font-black font-mono text-emerald-300 mt-0.5">
                  {runwayDays} Days
                </div>
              </div>
              <div>
                <div className="text-[11px] text-emerald-200/65">Daily Burn</div>
                <div className="text-xl sm:text-2xl font-black font-mono text-white mt-0.5">
                  ${safetyCushion.dailyBurn}/day
                </div>
              </div>
              <div>
                <div className="text-[11px] text-emerald-200/65">To 90d Target</div>
                <div className="text-xl sm:text-2xl font-black font-mono text-sky-400 mt-0.5">
                  {safetyCushion.daysTo90Target === 0 ? 'Reached' : `${safetyCushion.daysTo90Target} Days`}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden relative">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-sky-400 transition-all duration-500"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-emerald-200/60">
                <span>$2k Starter</span>
                <span>30d Typical</span>
                <span className="text-emerald-300 font-bold">{runwayDays}d You</span>
                <span>90d Sweet Spot</span>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
