import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { Gauge } from 'lucide-react';

export function MonthPaceCard({ pace }) {
  if (!pace) return null;

  const pctUsed =
    pace.flexBaseline > 0
      ? Math.min(140, Math.round((pace.flexSpent / pace.flexBaseline) * 100))
      : 0;

  const statusMeta =
    pace.status === 'hot'
      ? { badge: 'Running Hot', cls: 'text-rose-300 bg-rose-500/15 border-rose-500/30', bar: 'bg-rose-400' }
      : pace.status === 'warm'
      ? { badge: 'Slightly Warm', cls: 'text-amber-300 bg-amber-500/15 border-amber-500/30', bar: 'bg-amber-400' }
      : { badge: 'Calm Pace', cls: 'text-lime-300 bg-lime-400/15 border-lime-400/30', bar: 'bg-lime-400' };

  return (
    <Card showContour={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-lime-400" />
          <h3 className="text-sm font-bold text-white">Month Pace ({pace.month})</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${statusMeta.cls}`}>
            {statusMeta.badge} ({pace.deltaPct >= 0 ? '+' : ''}{pace.deltaPct}%)
          </span>
          <ScopeBadge scope="ADAPTIVE" />
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-4">
        <div>
          <div className="text-2xl font-bold font-mono text-white">
            ${pace.flexSpent.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-emerald-200/70">
            Flex &amp; fun spent (Day {pace.dayOfMonth} of {pace.daysInMonth})
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-mono font-semibold text-emerald-300">
            ${pace.flexBaseline.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo
          </div>
          <div className="text-[11px] text-emerald-200/60">Your usual flex pace</div>
        </div>
      </div>

      <div className="mt-3 h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${statusMeta.bar}`}
          style={{ width: `${Math.min(100, pctUsed)}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200/75 font-mono">
        <span>
          Projected end: <strong className="text-white">${pace.projectedMonthEnd.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong>
        </span>
        {!pace.isCompletedMonth && (
          <span>
            Safe daily flex left: <strong className="text-lime-400">${pace.dailyAllowanceRemaining.toLocaleString('en-US', { maximumFractionDigits: 0 })}/day</strong>
          </span>
        )}
      </div>

      <IntentionCue text="Tracks only your flexible spending (dining, rides, shopping) against your multi-month flex average so fixed bills never distort your daily pace." />
    </Card>
  );
}
