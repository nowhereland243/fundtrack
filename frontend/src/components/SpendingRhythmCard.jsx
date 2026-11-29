import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { CalendarDays } from 'lucide-react';

const LEVEL_COLORS = [
  'bg-white/5 border-white/5 text-emerald-200/40',
  'bg-emerald-900/50 border-emerald-700/40 text-emerald-200',
  'bg-emerald-700/60 border-emerald-500/40 text-white',
  'bg-lime-500/60 border-lime-400/50 text-neutral-950 font-bold',
  'bg-lime-400 border-lime-300 text-neutral-950 font-extrabold',
];

export function SpendingRhythmCard({ rhythm }) {
  if (!rhythm) return null;

  return (
    <Card showContour={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-lime-400" />
          <h3 className="text-sm font-bold text-white">
            Spending Rhythm {rhythm.mode === 'calendar' ? `(${rhythm.month})` : '(7-Day Pattern)'}
          </h3>
        </div>
        <ScopeBadge scope="ADAPTIVE" />
      </div>

      {rhythm.mode === 'calendar' ? (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono uppercase text-emerald-200/50">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {rhythm.cells.map((cell, idx) =>
              cell.empty ? (
                <div key={`pad-${idx}`} className="h-9 rounded-lg" />
              ) : (
                <div
                  key={cell.date}
                  title={`${cell.date}: $${cell.spend.toLocaleString('en-US')} (${cell.count} txs)`}
                  className={`h-9 rounded-lg border flex flex-col items-center justify-center text-[10px] font-mono transition-transform hover:scale-105 ${LEVEL_COLORS[cell.level]}`}
                >
                  <span>{cell.day}</span>
                </div>
              )
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-emerald-200/75 pt-1">
            <span>
              Zero-spend days: <strong className="text-lime-400">{rhythm.zeroSpendDays}</strong>
            </span>
            {rhythm.peakDay && (
              <span>
                Peak day: <strong className="text-white">{rhythm.peakDay.date}</strong> (${rhythm.peakDay.spend.toLocaleString('en-US', { maximumFractionDigits: 0 })})
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {(() => {
            const maxAvg = Math.max(...rhythm.days.map((d) => d.avgSpend), 1);
            return (
              <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
                {rhythm.days.map((d) => {
                  const pct = Math.max(8, Math.round((d.avgSpend / maxAvg) * 100));
                  const isPeak = rhythm.peakDay?.day === d.day;
                  return (
                    <div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="text-[10px] font-mono text-emerald-200/75">
                        ${Math.round(d.avgSpend)}
                      </div>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all ${
                            isPeak ? 'bg-lime-400' : 'bg-emerald-500/60'
                          }`}
                          style={{ height: `${pct}%` }}
                          title={`${d.day}: avg $${d.avgSpend}/day (${d.txCount} txs)`}
                        />
                      </div>
                      <div className="text-[11px] font-mono text-emerald-200/70">{d.day}</div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-emerald-200/75 pt-1">
            {rhythm.peakDay && (
              <span>
                Busiest day: <strong className="text-lime-400">{rhythm.peakDay.day}</strong> (${Math.round(rhythm.peakDay.avgSpend)}/day avg)
              </span>
            )}
            {rhythm.calmestDay && (
              <span>
                Calmest day: <strong className="text-white">{rhythm.calmestDay.day}</strong> (${Math.round(rhythm.calmestDay.avgSpend)}/day avg)
              </span>
            )}
          </div>
        </div>
      )}

      <IntentionCue text="Switches automatically between a daily calendar heatmap (in 1-month view) and a 7-day average rhythm (in multi-month view)." />
    </Card>
  );
}
