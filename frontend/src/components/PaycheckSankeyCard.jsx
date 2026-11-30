import React from 'react';
import { Card } from './tremor/Card';
import { Eye, EyeOff, SlidersHorizontal } from 'lucide-react';

export function PaycheckSankeyCard({
  flow,
  hideAmounts = false,
  onToggleHideAmounts,
  onOpenProfileModal,
}) {
  if (!flow) {
    return (
      <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white">Where Every Paycheck Goes</h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
              OPT-IN
            </span>
          </div>
          <p className="text-xs text-emerald-200/70 mt-1.5">
            Add your Monthly Take-Home in local settings to see your 4-bucket paycheck flow (Essentials, Future You, Safety Cushion, Guilt-Free Fun).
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
    hideAmounts ? '••••' : `$${Number(val || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

  const takeHomeDisplay = hideAmounts
    ? '100% Pay'
    : `$${Number(flow.takeHome || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

  const totalFlow = Math.max(flow.takeHome, flow.avgTotalSpend, 1);

  // Compute ribbon vertical bands from source (0..160) to 4 stacked targets
  let srcCursor = 10;
  const srcTotalH = 140;
  const targetSlots = [
    { yTop: 4, height: 48 },
    { yTop: 58, height: 32 },
    { yTop: 96, height: 28 },
    { yTop: 130, height: 32 },
  ];

  const ribbons = flow.buckets.map((b, idx) => {
    const share = Math.max(0.06, Math.min(0.65, (Number(b.amount) || 0) / totalFlow));
    const srcH = Math.max(8, share * srcTotalH);
    const sy0 = srcCursor;
    const sy1 = Math.min(156, sy0 + srcH);
    srcCursor = Math.min(150, sy1 + 2);

    const slot = targetSlots[idx] || { yTop: idx * 40, height: 30 };
    const ty0 = slot.yTop + 2;
    const ty1 = slot.yTop + slot.height - 2;

    const d = [
      `M 0 ${sy0.toFixed(1)}`,
      `C 85 ${sy0.toFixed(1)}, 95 ${ty0.toFixed(1)}, 180 ${ty0.toFixed(1)}`,
      `L 180 ${ty1.toFixed(1)}`,
      `C 95 ${ty1.toFixed(1)}, 85 ${sy1.toFixed(1)}, 0 ${sy1.toFixed(1)}`,
      'Z',
    ].join(' ');

    return { id: b.id, d, color: b.color };
  });

  return (
    <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">Where Every Paycheck Goes</h3>
          <p className="text-xs text-emerald-200/75 font-mono mt-0.5 flex flex-wrap items-center gap-2">
            <span>
              4 simple buckets &middot; {hideAmounts ? 'Hidden $' : `$${flow.takeHome.toLocaleString('en-US', { maximumFractionDigits: 0 })} monthly take-home`}
            </span>
            {onToggleHideAmounts && (
              <button
                type="button"
                onClick={onToggleHideAmounts}
                className="inline-flex items-center gap-1 text-lime-400 hover:underline cursor-pointer"
              >
                {hideAmounts ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                <span>{hideAmounts ? 'Show $' : 'Hide $ (% only)'}</span>
              </button>
            )}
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
          How to read this: Once your essentials and future are covered, the last bucket is 100% guilt-free to enjoy.
        </span>
      </div>

      {/* True Sankey Ribbon Layout */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-0 items-stretch">
        {/* Left Source Box */}
        <div className="lg:col-span-3 rounded-2xl bg-white/[0.04] border border-white/15 p-5 flex flex-col items-center justify-center text-center">
          <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-200/65">
            TAKE-HOME PAY
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-white mt-1.5">
            {takeHomeDisplay}
          </div>
          <div className="text-xs font-mono text-emerald-300 mt-1">
            {flow.overBudget > 0 ? `Over by ${fmt(flow.overBudget)}` : '100%'}
          </div>
        </div>

        {/* Center Filled Bezier Ribbons */}
        <div className="hidden lg:flex lg:col-span-3 items-center">
          <svg viewBox="0 0 180 166" preserveAspectRatio="none" className="w-full h-full min-h-[166px]" aria-hidden="true">
            {ribbons.map((r) => (
              <path
                key={r.id}
                d={r.d}
                fill={r.color}
                fillOpacity="0.22"
                stroke={r.color}
                strokeOpacity="0.35"
                strokeWidth="0.75"
              />
            ))}
          </svg>
        </div>

        {/* Right 4 Stacked Horizontal Bucket Bars */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-2">
          {flow.buckets.map((b) => (
            <div
              key={b.id}
              className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] flex flex-wrap items-center justify-between gap-2 relative overflow-hidden"
            >
              <div
                className="absolute inset-y-0 left-0 opacity-15 pointer-events-none"
                style={{
                  width: `${Math.min(100, Math.max(6, b.pct))}%`,
                  backgroundColor: b.color,
                }}
              />
              <div className="relative z-10 flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: b.color }} />
                <span className="text-xs font-semibold text-white truncate">{b.label}</span>
              </div>
              <div className="relative z-10 text-xs font-mono text-emerald-100/90">
                <strong className="text-white">{fmt(b.amount)}</strong>
                <span className="text-emerald-200/70"> &middot; {b.pct}%</span>
                {b.targetNote && (
                  <span className="text-emerald-300/70 ml-1">({b.targetNote})</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
