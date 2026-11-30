import React, { useState } from 'react';
import { Card } from './tremor/Card';

const LEVEL_COLORS = [
  'bg-white/[0.03] border-white/10 text-emerald-200/40',
  'bg-emerald-950/70 border-emerald-800/40 text-emerald-200',
  'bg-emerald-800/55 border-emerald-500/40 text-emerald-100',
  'bg-emerald-500/55 border-emerald-400/50 text-white font-bold',
  'bg-lime-400/85 border-[#E5B869] text-neutral-950 font-extrabold ring-1 ring-[#E5B869]/60',
];

export function SpendingRhythmCard({ rhythm }) {
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'weekday'
  if (!rhythm) return null;

  const calendar = rhythm.calendar || (rhythm.cells?.length ? rhythm : null);
  const showCalendar = viewMode === 'calendar' && calendar && calendar.cells?.length > 0;

  return (
    <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Spending Rhythm</h3>
            <p className="text-xs text-emerald-200/75 font-mono mt-0.5">
              Weekends = {rhythm.weekendPctOfSpend ?? 0}% of fun spend (${rhythm.weekendDailyAvg ?? 0}/day vs ${rhythm.weekdayDailyAvg ?? 0}/day)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg bg-[#08120A] p-0.5 border border-white/10 text-[10px] font-mono">
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                  showCalendar ? 'bg-lime-400 text-neutral-950 font-bold' : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                Calendar
              </button>
              <button
                type="button"
                onClick={() => setViewMode('weekday')}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                  !showCalendar ? 'bg-lime-400 text-neutral-950 font-bold' : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                7-Day Avg
              </button>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
              WORKS NOW
            </span>
          </div>
        </div>

        {/* INTENTION Callout */}
        <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-100/80 leading-relaxed flex items-start gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime-400 flex-shrink-0 mt-0.5">
            INTENTION
          </span>
          <span>
            How to read this: Spot your high-spend days at a glance—most people leak cash on Friday nights, not Tuesday mornings.
          </span>
        </div>

        {showCalendar ? (
          <div className="mt-4 space-y-2.5">
            <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono text-emerald-200/55">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendar.cells.map((cell, idx) =>
                cell.empty ? (
                  <div key={`pad-${idx}`} className="h-9 rounded-lg" />
                ) : (
                  <div
                    key={cell.date}
                    title={`${cell.date}: $${cell.spend.toLocaleString('en-US')} (${cell.count} txs)`}
                    className={`h-9 rounded-lg border flex items-center justify-center text-[11px] font-mono transition-transform hover:scale-105 ${
                      cell.isPeak ? LEVEL_COLORS[4] : LEVEL_COLORS[cell.level]
                    }`}
                  >
                    <span>
                      {cell.spend > 0 ? `$${Math.round(cell.spend)}` : '—'}
                    </span>
                  </div>
                )
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-emerald-200/70 pt-1">
              <span>
                {calendar.month} &middot; Zero-spend days: <strong className="text-lime-400">{calendar.zeroSpendDays}</strong>
              </span>
              {calendar.peakDay && (
                <span>
                  Peak: <strong className="text-[#E5B869]">{calendar.peakDay.date}</strong> (${Math.round(calendar.peakDay.spend).toLocaleString('en-US')})
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {(() => {
              const days = rhythm.days || [];
              const maxAvg = Math.max(...days.map((d) => d.avgSpend), 1);
              return (
                <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
                  {days.map((d) => {
                    const pct = Math.max(8, Math.round((d.avgSpend / maxAvg) * 100));
                    const isPeak = rhythm.weekdayPeakDay?.day === d.day;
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
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-emerald-200/70 pt-1">
              {rhythm.weekdayPeakDay && (
                <span>
                  Busiest day: <strong className="text-lime-400">{rhythm.weekdayPeakDay.day}</strong> (${Math.round(rhythm.weekdayPeakDay.avgSpend)}/day avg)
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
      </div>
    </Card>
  );
}
