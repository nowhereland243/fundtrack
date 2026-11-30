import React, { useState, useMemo, useEffect } from 'react';
import { MiniCardDeck } from './MiniCardDeck';
import {
  RotateCcw,
  SlidersHorizontal,
  CalendarRange,
} from 'lucide-react';

function subtractMonths(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 - delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthEndDate(ym) {
  const [y, m] = ym.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return `${ym}-${String(lastDay).padStart(2, '0')}`;
}

export function FilterBar({
  dateFilter = { mode: 'all' },
  onChangeDateFilter,
  outlierStats = {},
  onOpenOutlierModal,
  availableMonths = [],
  summary = {},
  cards = [],
  selectedCardNames = [],
  onToggleCard,
  onSelectAllCards,
  onClearAllCards,
  cardSpendMap = {},
  cardTxCountMap = {},
}) {
  // Sort available months descending (latest month first)
  const sortedMonths = useMemo(() => [...availableMonths].sort().reverse(), [availableMonths]);
  const latestMonth = sortedMonths[0] || '';
  const earliestMonth = sortedMonths[sortedMonths.length - 1] || latestMonth;
  const latestYear = latestMonth ? Number(latestMonth.slice(0, 4)) : new Date().getFullYear();
  const prevYear = latestYear - 1;

  const [showCustomRange, setShowCustomRange] = useState(dateFilter.mode === 'range');
  const [customStart, setCustomStart] = useState(
    dateFilter.startDate || (earliestMonth ? `${earliestMonth}-01` : '')
  );
  const [customEnd, setCustomEnd] = useState(
    dateFilter.endDate || (latestMonth ? monthEndDate(latestMonth) : '')
  );

  useEffect(() => {
    if (dateFilter.mode !== 'range' && earliestMonth && latestMonth) {
      setCustomStart(`${earliestMonth}-01`);
      setCustomEnd(monthEndDate(latestMonth));
    }
  }, [earliestMonth, latestMonth, dateFilter.mode]);

  const setPreset = (presetKey) => {
    setShowCustomRange(false);
    if (presetKey === 'all') {
      onChangeDateFilter({ mode: 'all' });
    } else if (presetKey === 'ytd') {
      onChangeDateFilter({
        mode: 'preset',
        preset: 'ytd',
        startDate: `${latestYear}-01-01`,
        endDate: monthEndDate(latestMonth),
        label: `${latestYear} YTD`,
      });
    } else if (presetKey === 'prev_year') {
      onChangeDateFilter({
        mode: 'preset',
        preset: 'prev_year',
        startDate: `${prevYear}-01-01`,
        endDate: `${prevYear}-12-31`,
        label: `${prevYear} Full Year`,
      });
    } else if (presetKey === 'last_3m') {
      const startYm = subtractMonths(latestMonth, 2);
      onChangeDateFilter({
        mode: 'preset',
        preset: 'last_3m',
        startDate: `${startYm}-01`,
        endDate: monthEndDate(latestMonth),
        label: 'Past 3 Months',
      });
    } else if (presetKey === 'last_6m') {
      const startYm = subtractMonths(latestMonth, 5);
      onChangeDateFilter({
        mode: 'preset',
        preset: 'last_6m',
        startDate: `${startYm}-01`,
        endDate: monthEndDate(latestMonth),
        label: 'Past 6 Months',
      });
    }
  };

  const handleSelectMonth = (m) => {
    setShowCustomRange(false);
    onChangeDateFilter({ mode: 'month', month: m, label: m });
  };

  const handleApplyCustomRange = (e) => {
    e.preventDefault();
    if (customStart && customEnd) {
      onChangeDateFilter({
        mode: 'range',
        startDate: customStart,
        endDate: customEnd,
        label: `${customStart} ~ ${customEnd}`,
      });
    }
  };

  const handleReset = () => {
    setShowCustomRange(false);
    onChangeDateFilter({ mode: 'all' });
  };

  const isAll = dateFilter.mode === 'all';
  const isMonth = dateFilter.mode === 'month';
  const isPreset = dateFilter.mode === 'preset';
  const isRange = dateFilter.mode === 'range';
  const totalMonthsCount = sortedMonths.length || summary.monthsCount || 1;
  const totalCardCount = cards.length;
  const hasPrevYearData = sortedMonths.some((m) => m.startsWith(`${prevYear}-`));

  return (
    <div className="w-full bg-[#0D1A10]/95 border border-white/10 rounded-[24px] sm:rounded-[32px] p-4 sm:p-6 shadow-2xl backdrop-blur-xl space-y-3.5 sm:space-y-5">
      {/* Top Row: Presets, Month Pills and Outlier Control */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        {/* Left: Quick Date Presets & Custom Trigger (single-row horizontal rail on mobile) */}
        <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-2 sm:gap-2.5 lg:flex-wrap py-0.5 -mx-1 px-1">
          <div className="flex items-center gap-1.5 text-xs text-emerald-200/60 font-mono uppercase tracking-[0.14em] mr-0.5 flex-shrink-0 whitespace-nowrap">
            <SlidersHorizontal className="w-3.5 h-3.5 text-lime-400" />
            <span>Horizon:</span>
          </div>

          <button
            onClick={() => setPreset('all')}
            className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-medium tracking-tight transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
              isAll
                ? 'bg-lime-400 text-neutral-950 font-bold shadow-md shadow-lime-400/20'
                : 'bg-white/5 border border-white/10 text-emerald-100/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            All {totalMonthsCount}M
          </button>

          <button
            onClick={() => setPreset('last_3m')}
            className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-medium tracking-tight transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
              isPreset && dateFilter.preset === 'last_3m'
                ? 'bg-lime-400 text-neutral-950 font-bold shadow-md shadow-lime-400/20'
                : 'bg-white/5 border border-white/10 text-emerald-100/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            Past 3M
          </button>

          <button
            onClick={() => setPreset('last_6m')}
            className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-medium tracking-tight transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
              isPreset && dateFilter.preset === 'last_6m'
                ? 'bg-lime-400 text-neutral-950 font-bold shadow-md shadow-lime-400/20'
                : 'bg-white/5 border border-white/10 text-emerald-100/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            Past 6M
          </button>

          <button
            onClick={() => setPreset('ytd')}
            className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-medium tracking-tight transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
              isPreset && (dateFilter.preset === 'ytd' || dateFilter.preset === '2026_ytd')
                ? 'bg-lime-400 text-neutral-950 font-bold shadow-md shadow-lime-400/20'
                : 'bg-white/5 border border-white/10 text-emerald-100/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            {latestYear} YTD
          </button>

          {hasPrevYearData && (
            <button
              onClick={() => setPreset('prev_year')}
              className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-medium tracking-tight transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
                isPreset && (dateFilter.preset === 'prev_year' || dateFilter.preset === '2025_all')
                  ? 'bg-lime-400 text-neutral-950 font-bold shadow-md shadow-lime-400/20'
                  : 'bg-white/5 border border-white/10 text-emerald-100/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              {prevYear} Full
            </button>
          )}

          <button
            onClick={() => setShowCustomRange(!showCustomRange)}
            className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-medium tracking-tight flex items-center gap-1.5 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
              isRange || showCustomRange
                ? 'bg-emerald-800 text-white border border-emerald-600'
                : 'bg-white/5 border border-white/10 text-emerald-100/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
            <span>Custom</span>
          </button>
        </div>

        {/* Right: Outlier Management Button */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <button
            onClick={onOpenOutlierModal}
            className="flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-lime-400/10 border border-lime-400/30 text-lime-400 hover:bg-lime-400/20 transition-all text-xs font-medium tracking-tight cursor-pointer shadow-sm whitespace-nowrap flex-shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Outlier Forensics</span>
            {outlierStats.excludedCount > 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex-shrink-0">
                {outlierStats.excludedCount}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-lime-400/20 text-lime-300 text-[10px] font-mono flex-shrink-0">
                {outlierStats.totalCandidates || 0}
              </span>
            )}
          </button>

          {!isAll && (
            <button
              onClick={handleReset}
              title="Reset Horizon Filter"
              className="p-2 sm:p-2.5 rounded-xl bg-white/5 border border-white/10 text-emerald-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable Custom Date Range Selector */}
      {showCustomRange && (
        <form
          onSubmit={handleApplyCustomRange}
          className="pt-3 pb-1 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs"
        >
          <div className="flex items-center gap-2">
            <span className="text-emerald-200/60 font-mono text-[11px] uppercase">Start:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#08120A] border border-white/15 text-slate-100 focus:outline-none focus:border-lime-400 font-mono text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-emerald-200/60 font-mono text-[11px] uppercase">End:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#08120A] border border-white/15 text-slate-100 focus:outline-none focus:border-lime-400 font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-bold font-mono transition-colors shadow-sm whitespace-nowrap flex-shrink-0"
          >
            Apply Range Filter
          </button>
        </form>
      )}

      {/* Bottom Row: Month Pills (Horizontal Scrollable Strip) */}
      <div className="pt-2.5 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 select-none text-[11px]">
        <span className="text-emerald-200/50 flex-shrink-0 text-[10px] mr-1 font-mono uppercase tracking-wider whitespace-nowrap">
          Stratum Month:
        </span>

        {sortedMonths.map((m) => {
          const isSelected = isMonth && dateFilter.month === m;
          const shortMonth = m.replace(/^20/, '');

          return (
            <button
              key={m}
              onClick={() => handleSelectMonth(m)}
              className={`px-2.5 py-1 rounded-lg font-mono flex-shrink-0 whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                  : 'bg-white/5 border border-white/5 text-emerald-100/60 hover:text-white hover:bg-white/10'
              }`}
            >
              {shortMonth}
            </button>
          );
        })}
      </div>

      {/* Dynamic Multi-Select Wallet Deck */}
      <MiniCardDeck
        cards={cards}
        selectedCardNames={selectedCardNames}
        onToggleCard={onToggleCard}
        onSelectAll={onSelectAllCards}
        onClearAll={onClearAllCards}
        cardSpendMap={cardSpendMap}
        cardTxCountMap={cardTxCountMap}
      />

      {/* Active Filter Scope Notification Banner */}
      {(!isAll || outlierStats.hasExclusions || (totalCardCount > 0 && selectedCardNames.length < totalCardCount)) && (
        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-emerald-200/70">
          <div className="flex items-center gap-2 font-mono">
            <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
            <span>
              Scope:{' '}
              <strong className="text-white">
                {isAll
                  ? `All ${totalMonthsCount} Months`
                  : isMonth
                  ? `${dateFilter.month} Single Month`
                  : isPreset
                  ? dateFilter.label
                  : `${dateFilter.startDate} ~ ${dateFilter.endDate}`}
              </strong>
              {' · '}
              <span className="text-emerald-300">
                {summary.txCount || 0} txs
              </span>
              {' · '}
              <span className="text-lime-300 font-bold">
                {selectedCardNames.length === totalCardCount
                  ? `All ${totalCardCount} Accounts`
                  : `${selectedCardNames.length} Accounts Active`}
              </span>
              {' · '}
              <span className="text-emerald-300">
                {summary.dateSpanDays || 0} Days
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {outlierStats.hasExclusions && (
              <span className="text-amber-300 font-mono text-[11px]">
                ★ Excluded {outlierStats.excludedCount} outliers (-$
                {(outlierStats.excludedAmount || 0).toLocaleString('en-US')})
              </span>
            )}
            <button
              onClick={handleReset}
              className="text-lime-400 hover:underline text-[11px] font-mono"
            >
              Reset View
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
