import React from 'react';
import { X, Award, AlertCircle, Sparkles } from 'lucide-react';
import { ScopeBadge } from './ScopeBadge';
import { useModalBackClose } from '../utils/useModalBackClose';

export function MonthlyCheckInModal({
  isOpen,
  onClose,
  pace,
  littleTaps,
  hikesCount = 0,
  oneOffs,
}) {
  useModalBackClose(isOpen, onClose);
  if (!isOpen) return null;

  const isCalm = !pace || pace.status === 'calm';
  const winText = isCalm
    ? `Your flex spending in ${pace?.month || 'this month'} is tracking ${Math.abs(pace?.deltaPct || 0)}% below your usual pace.`
    : `You kept ${oneOffs?.everydayPct || 0}% of spending in everyday predictable habits.`;

  const watchText =
    hikesCount > 0
      ? `${hikesCount} subscription${hikesCount > 1 ? 's' : ''} quietly raised prices — check Bills & Cards.`
      : littleTaps && littleTaps.annualized > 1200
      ? `Small taps (<$25) are pacing at $${littleTaps.annualized.toLocaleString('en-US', { maximumFractionDigits: 0 })}/yr.`
      : 'No urgent leaks detected — keep your current rhythm.';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md"
    >
      <div className="w-full max-w-lg max-h-[92dvh] rounded-[24px] sm:rounded-[28px] bg-[#0D1A10] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex-shrink-0 flex items-start justify-between gap-3 p-5 sm:p-6 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-lime-400" />
              <h3 className="text-lg font-bold text-white">Your 30-Second Monthly Check-In</h3>
            </div>
            <div className="mt-1.5">
              <ScopeBadge scope="ADAPTIVE" />
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close check-in"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-3">
          <div className="p-4 rounded-2xl bg-lime-400/10 border border-lime-400/30">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-lime-300">
              <Award className="w-4 h-4" />
              <span>Biggest Win</span>
            </div>
            <p className="text-sm text-white mt-1.5 leading-relaxed">{winText}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300">
              <AlertCircle className="w-4 h-4" />
              <span>One Thing to Watch</span>
            </div>
            <p className="text-sm text-emerald-100 mt-1.5 leading-relaxed">{watchText}</p>
          </div>

          {pace && (
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between text-xs font-mono">
              <span className="text-emerald-200/75">Next-Month Flex Target</span>
              <span className="text-base font-bold text-lime-400">
                ${pace.flexBaseline.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo
              </span>
            </div>
          )}
        </div>

        <div className="flex-shrink-0 flex justify-end px-5 py-3 sm:px-6 sm:py-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 text-xs font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
