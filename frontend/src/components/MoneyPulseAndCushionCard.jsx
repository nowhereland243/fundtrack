import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionBanner } from './ScopeBadge';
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
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-[17px] font-bold text-white tracking-tight">Money Pulse &amp; Safety Cushion</h3>
            <ScopeBadge scope="LIVE · TODAY" />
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
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  const runwayDays = safetyCushion?.runwayDays ?? 0;
  const scaleFillPct = Math.min(100, Math.round((runwayDays / 120) * 100));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
      {/* Left Card: Money Pulse (0-100 4-part checkup) */}
      <Card showContour={false} className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[17px] font-bold text-white tracking-tight">Money Pulse</h3>
            <p className="text-xs text-emerald-200/70 font-mono mt-0.5 tabular-nums">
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
            <ScopeBadge scope="ADAPTIVE" />
          </div>
        </div>

        <IntentionBanner text="Not a credit score—just a calm 4-part checkup on how smoothly your money is working for you." />

        {moneyPulse && (
          <div className="mt-5 flex flex-col sm:flex-row items-center gap-5">
            {/* Ultra-slim 6px Concept A Circular SVG Ring */}
            <div className="relative w-[92px] h-[92px] flex-shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="6"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#4ADE80"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black font-mono text-white leading-none tabular-nums">
                  {moneyPulse.score}
                </span>
                <span className="text-[10px] font-mono text-emerald-200/60 mt-0.5">/ 100</span>
              </div>
            </div>

            {/* 4 Horizontal Progress Bars */}
            <div className="flex-1 w-full space-y-2.5">
              {moneyPulse.breakdown.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-100/90">{b.label}</span>
                    <span className="font-bold tabular-nums" style={{ color: b.color || '#4ADE80' }}>
                      {b.score}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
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
      <Card showContour={false} className="p-5 sm:p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[17px] font-bold text-white tracking-tight">Safety Cushion</h3>
              <p className="text-xs text-emerald-200/70 font-mono mt-0.5 tabular-nums">
                {safetyCushion
                  ? `${runwayDays} days of breathing room · $${safetyCushion.liquidCash.toLocaleString('en-US', { maximumFractionDigits: 0 })} liquid cash`
                  : 'Add Liquid Cash to calculate runway'}
              </p>
            </div>
            <ScopeBadge scope="LIVE · TODAY" />
          </div>

          <IntentionBanner text="If income paused tomorrow, this is how long your cash covers normal life. Most people keep ~1 month; 3 months is the sweet spot." />
        </div>

        {safetyCushion && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Breathing Room</div>
                <div className="text-lg sm:text-2xl font-black font-mono text-emerald-300 mt-0.5 tabular-nums whitespace-nowrap">
                  {runwayDays} Days
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Daily Burn</div>
                <div className="text-lg sm:text-2xl font-black font-mono text-white mt-0.5 tabular-nums whitespace-nowrap">
                  ${safetyCushion.dailyBurn}/day
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">To 90d Target</div>
                <div className="text-lg sm:text-2xl font-black font-mono text-sky-400 mt-0.5 tabular-nums whitespace-nowrap">
                  {safetyCushion.daysTo90Target === 0 ? 'Reached' : `${safetyCushion.daysTo90Target} Days`}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden relative">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#4ADE80] transition-all duration-500"
                  style={{ width: `${Math.max(4, scaleFillPct)}%` }}
                />
                {/* 90-day sweet spot marker at 75% of 120d scale */}
                <span
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 w-px bg-white/40"
                  style={{ left: '75%' }}
                />
              </div>
              <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-mono text-emerald-200/60 tabular-nums">
                <span className="whitespace-nowrap">$2k Starter</span>
                <span className="whitespace-nowrap">30d Typical</span>
                <span className="text-emerald-300 font-bold whitespace-nowrap">{runwayDays}d You</span>
                <span className="whitespace-nowrap">90d Sweet Spot</span>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
