import React from 'react';
import { BellRing, Eye, CheckCircle2, AlertTriangle, CalendarClock, ArrowUpRight, X } from 'lucide-react';
import { ScopeBadge } from './ScopeBadge';

const SEVERITY_STYLE = {
  high: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  medium: 'border-lime-400/30 bg-lime-400/10 text-lime-200',
  low: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200',
};

export function AlertInboxCard({
  alerts = [],
  coverage = null,
  watchedBills = {},
  onToggleWatch,
  onDismissAlert,
  onInspectAlert,
  onOpenAiInbox,
  compact = false,
}) {
  const visibleAlerts = compact ? alerts.slice(0, 4) : alerts.slice(0, 8);
  const watchedCount = Object.keys(watchedBills || {}).length;

  return (
    <div className="rounded-[28px] border border-white/10 bg-[#0D1B10]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-lime-400" />
            <h3 className="text-base font-bold text-white tracking-tight">Open Alerts &amp; Coverage</h3>
            <ScopeBadge scope="LIVE · TODAY" />
          </div>
          <p className="text-xs text-emerald-200/70 mt-1">
            Deterministic checks for price hikes, duplicate charges, watched renewals, and statement lags.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {watchedCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-700/40 text-[11px] font-mono text-emerald-300">
              <Eye className="w-3 h-3 text-lime-400" />
              {watchedCount} watched
            </span>
          )}
          {onOpenAiInbox && (
            <button
              type="button"
              onClick={onOpenAiInbox}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-lime-400/40 text-xs font-medium text-emerald-100 hover:text-white transition-all cursor-pointer"
            >
              <span>AI Inbox</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-lime-400" />
            </button>
          )}
        </div>
      </div>

      {coverage?.hasGaps && (
        <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-amber-300 flex-shrink-0" />
            <span>
              {coverage.staleAccounts?.length > 0
                ? `${coverage.staleAccounts.length} account(s) trail ${coverage.asOf} (${coverage.staleAccounts.map((a) => `${a.account}: ${a.lagDays}d lag`).slice(0, 2).join(', ')}).`
                : `Latest month ${coverage.latestMonth} covers ${coverage.latestMonthDaysCovered} days so far.`}
            </span>
          </div>
          <span className="font-mono text-[11px] text-amber-200/80">Coverage Check</span>
        </div>
      )}

      {visibleAlerts.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-5 flex items-center gap-3 text-sm text-emerald-200/80">
          <CheckCircle2 className="w-5 h-5 text-lime-400 flex-shrink-0" />
          <div>
            <div className="font-semibold text-white">All clear — no open alerts</div>
            <div className="text-xs text-emerald-200/60 mt-0.5">
              No adjacent-cycle price hikes, 3-day duplicate charges, or watched renewal surprises detected.
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleAlerts.map((alert) => {
            const sevClass = SEVERITY_STYLE[alert.severity] || SEVERITY_STYLE.low;
            const isWatched = Boolean(alert.isWatched);
            return (
              <div
                key={alert.alertId}
                className="rounded-2xl border border-white/10 bg-black/25 hover:border-white/20 p-3.5 sm:p-4 transition-all"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono uppercase tracking-wider ${sevClass}`}>
                        <AlertTriangle className="w-3 h-3" />
                        {alert.type.replace('_', ' ')}
                      </span>
                      {alert.date && (
                        <span className="text-[11px] font-mono text-emerald-200/60">{alert.date}</span>
                      )}
                      {alert.account && (
                        <span className="text-[11px] font-mono text-emerald-300/70 truncate max-w-[180px]">
                          {alert.account}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-white mt-1.5">{alert.title}</div>
                    <div className="text-xs text-emerald-200/70 mt-0.5">{alert.summary}</div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {onToggleWatch && alert.payee && alert.type !== 'coverage_gap' && (
                      <button
                        type="button"
                        onClick={() => onToggleWatch(alert.payee, alert.currentAmount)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-all cursor-pointer ${
                          isWatched
                            ? 'bg-lime-400/15 border-lime-400/40 text-lime-300'
                            : 'bg-white/5 hover:bg-white/10 border-white/10 text-emerald-100'
                        }`}
                      >
                        <Eye className="w-3 h-3" />
                        <span>{isWatched ? 'Watching' : 'Watch next bill'}</span>
                      </button>
                    )}
                    {onInspectAlert && alert.category && alert.type !== 'coverage_gap' && (
                      <button
                        type="button"
                        onClick={() => onInspectAlert(alert)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-emerald-100 cursor-pointer"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="w-3 h-3 text-lime-400" />
                      </button>
                    )}
                    {onDismissAlert && (
                      <button
                        type="button"
                        onClick={() => onDismissAlert(alert.alertId)}
                        title="Dismiss alert"
                        aria-label="Dismiss alert"
                        className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-200/60 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
