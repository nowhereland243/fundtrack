import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { Eye, EyeOff, GitBranch, SlidersHorizontal } from 'lucide-react';

export function PaycheckSankeyCard({
  flow,
  hideAmounts = false,
  onToggleHideAmounts,
  onOpenProfileModal,
}) {
  if (!flow) {
    return (
      <Card showContour={false} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-lime-400" />
            <h3 className="text-sm font-bold text-white">Where Every Paycheck Goes</h3>
            <ScopeBadge scope="FILTERED PERIOD" />
          </div>
          <p className="text-xs text-emerald-200/70 mt-1.5">
            Add your Monthly Take-Home in local settings to see your 4-bucket paycheck flow (Essentials, Bills &amp; Subs, Flex &amp; Fun, Left to Save).
          </p>
        </div>
        <button
          onClick={onOpenProfileModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 text-xs font-bold flex-shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Set Take-Home</span>
        </button>
      </Card>
    );
  }

  const fmt = (val) =>
    hideAmounts ? '$••••' : `$${Number(val || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

  const totalFlow = Math.max(flow.takeHome, flow.avgTotalSpend, 1);

  return (
    <Card showContour={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-lime-400" />
          <h3 className="text-sm font-bold text-white">Where Every Paycheck Goes</h3>
        </div>
        <div className="flex items-center gap-2">
          {onToggleHideAmounts && (
            <button
              onClick={onToggleHideAmounts}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-emerald-200 cursor-pointer"
            >
              {hideAmounts ? <Eye className="w-3.5 h-3.5 text-lime-400" /> : <EyeOff className="w-3.5 h-3.5 text-lime-400" />}
              <span>{hideAmounts ? 'Show $' : 'Hide $'}</span>
            </button>
          )}
          <ScopeBadge scope="FILTERED PERIOD" />
        </div>
      </div>

      {/* Responsive SVG 4-Bucket Flow + Clean Cards */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-3 p-4 rounded-2xl bg-white/5 border border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60">
            Monthly Take-Home
          </div>
          <div className="text-2xl font-extrabold font-mono text-white mt-1">
            {fmt(flow.takeHome)}
          </div>
          <div className="text-[11px] font-mono text-lime-400 mt-1">
            {flow.overBudget > 0
              ? `Over by ${fmt(flow.overBudget)}/mo`
              : `${flow.savingsRatePct}% savings rate`}
          </div>
        </div>

        {/* SVG Flow Curves (Desktop) */}
        <div className="hidden lg:block lg:col-span-3">
          <svg viewBox="0 0 180 140" className="w-full h-32 overflow-visible" aria-hidden="true">
            {flow.buckets.map((b, idx) => {
              const yEnd = 16 + idx * 36;
              const strokeW = Math.max(2, Math.min(14, (b.amount / totalFlow) * 26));
              return (
                <path
                  key={b.id}
                  d={`M 0 70 C 75 70, 105 ${yEnd}, 180 ${yEnd}`}
                  fill="none"
                  stroke={b.color}
                  strokeWidth={strokeW}
                  strokeOpacity="0.65"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {flow.buckets.map((b) => (
            <div key={b.id} className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: b.color }} />
                  <span className="text-xs font-medium text-emerald-100 truncate">{b.label}</span>
                </div>
                <div className="text-[11px] font-mono text-emerald-200/60 mt-0.5">{b.pct}% of paycheck</div>
              </div>
              <div className="text-sm font-bold font-mono text-white flex-shrink-0">
                {fmt(b.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <IntentionCue text="Splits your monthly take-home into 4 clear buckets so you can see immediately how much room is left to save." />
    </Card>
  );
}
