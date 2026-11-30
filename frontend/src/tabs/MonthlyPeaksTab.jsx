import React, { useState } from 'react';
import { Card, Metric, Text, Title, Subtitle } from '../components/tremor/Card';
import { Badge } from '../components/tremor/Badge';
import { AreaChart } from '../components/tremor/AreaChart';
import { BarList } from '../components/tremor/BarList';
import { MultiMonthCompare } from '../components/MultiMonthCompare';
import { PaycheckSankeyCard } from '../components/PaycheckSankeyCard';
import { OneOffsVsEverydayCard } from '../components/OneOffsVsEverydayCard';
import { ScopeBadge } from '../components/ScopeBadge';
import TopographicOverlay from '../components/TopographicOverlay';
import {
  Calendar,
  AlertTriangle,
  Compass,
  ShoppingBag,
  Home,
  Gift,
  Plane,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Search,
  GitCompare,
} from 'lucide-react';

export function MonthlyPeaksTab({
  data,
  initialMonth,
  fullHorizonTransactions,
  fullHorizonMonths,
  paycheckFlow,
  oneOffsVsEveryday,
  onNavigateToTab,
  hideAmounts = false,
  onToggleHideAmounts,
  onOpenProfileModal,
}) {
  const months = data?.months || [];
  const allTxs = data?.activeTransactions || data?.allTransactions || [];
  const compareTxs = fullHorizonTransactions && fullHorizonTransactions.length > 0 ? fullHorizonTransactions : allTxs;
  const compareMonths = fullHorizonMonths && fullHorizonMonths.length > 0 ? fullHorizonMonths : months.map((m) => m.month);
  const avgMonthly = data?.summary?.avgMonthlySpend || 0;
  const excludedTxIds = data?.excludedTxIds || new Set();

  const [viewMode, setViewMode] = useState('single'); // 'single' | 'compare'
  const [selectedMonth, setSelectedMonth] = useState(() => {
    if (initialMonth && months.some((m) => m.month === initialMonth)) return initialMonth;
    return months[months.length - 1]?.month || initialMonth || '';
  });

  // Dynamically compute top 5 peak months from active data
  const peakCurations = [...months]
    .sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0))
    .slice(0, 5)
    .map((m) => {
      const total = Number(m.total) || 0;
      const deltaPctNum = avgMonthly > 0 ? Math.round(((total - avgMonthly) / avgMonthly) * 100) : 0;
      const topCats = (m.categories || []).slice(0, 3);
      const topDrivers = [...(m.transactions || [])]
        .sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))
        .slice(0, 3)
        .map((tx) => ({
          title: tx.payee || tx.merchantName || 'Merchant',
          category: tx.category || 'Uncategorized',
          amount: Number(tx.amount) || 0,
        }));
      const topCatName = m.topCategory?.name || topCats[0]?.name || 'Living Spend';

      return {
        month: m.month,
        total,
        deltaPct: `${deltaPctNum >= 0 ? '+' : ''}${deltaPctNum}%`,
        headline: `Led by ${topCatName} (${m.txCount} transactions)`,
        tags: topCats.map((c) => c.name),
        drivers: topDrivers,
        summaryNote:
          topDrivers[0]
            ? `Largest single driver: ${topDrivers[0].title} ($${topDrivers[0].amount.toLocaleString('en-US', { maximumFractionDigits: 0 })}) in ${topDrivers[0].category}.`
            : 'Monthly spend summary derived from active transactions.',
      };
    });

  // Get active month data respecting the filtered timeframe
  const availableMonths = months.map((m) => m.month);
  const activeMonth = availableMonths.includes(selectedMonth)
    ? selectedMonth
    : (availableMonths[availableMonths.length - 1] || selectedMonth);

  const currentMonthData = months.find((m) => m.month === activeMonth) || months[0] || {};
  const currentMonthTxs = allTxs
    .filter((t) => (t.month || t.date.slice(0, 7)) === activeMonth)
    .sort((a, b) => Number(b.amount) - Number(a.amount));

  return (
    <div className="space-y-6">
      {/* Wave 2: Where Every Paycheck Goes */}
      <PaycheckSankeyCard
        flow={paycheckFlow}
        hideAmounts={hideAmounts}
        onToggleHideAmounts={onToggleHideAmounts}
        onOpenProfileModal={onOpenProfileModal}
      />

      {/* Wave 1 One-Offs vs Everyday + Compact 2-3M Month-to-Month Compare */}
      {(() => {
        const sortedAsc = [...months].sort((a, b) => a.month.localeCompare(b.month));
        const recent3 = sortedAsc.slice(-3);
        const latestM = recent3[recent3.length - 1];
        const prevM = recent3.length >= 2 ? recent3[recent3.length - 2] : null;
        const momDeltas = [];
        if (latestM && prevM) {
          const prevMap = {};
          (prevM.categories || []).forEach((c) => {
            prevMap[c.name] = c.amount;
          });
          const latestMap = {};
          (latestM.categories || []).forEach((c) => {
            latestMap[c.name] = c.amount;
          });
          const allCats = new Set([...Object.keys(prevMap), ...Object.keys(latestMap)]);
          allCats.forEach((cat) => {
            const cur = latestMap[cat] || 0;
            const prev = prevMap[cat] || 0;
            const diff = cur - prev;
            if (Math.abs(diff) >= 25) {
              const pct = prev > 0 ? Math.round((diff / prev) * 100) : 100;
              momDeltas.push({ category: cat, diff, pct });
            }
          });
          momDeltas.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
        }

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            <OneOffsVsEverydayCard
              split={oneOffsVsEveryday}
              onOpenReceipts={onNavigateToTab ? () => onNavigateToTab('receipts') : undefined}
            />

            <Card showContour={false} className="p-4 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">
                      Month-to-Month Compare (2–3M)
                    </h3>
                    <p className="text-xs text-emerald-200/70 mt-0.5">
                      Side-by-side cohort totals &amp; biggest MoM category shifts
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-emerald-200 border border-white/15 whitespace-nowrap flex-shrink-0">
                    MONTHLY PEAKS
                  </span>
                </div>

                {recent3.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                    {recent3.map((m, i) => {
                      const isLatest = i === recent3.length - 1;
                      return (
                        <div
                          key={m.month}
                          className={`p-2.5 sm:p-3 rounded-2xl border min-w-0 ${
                            isLatest
                              ? 'bg-sky-400/10 border-sky-400/35'
                              : 'bg-white/[0.04] border-white/10'
                          }`}
                        >
                          <div className="text-[10px] sm:text-[11px] font-mono text-emerald-200/70 whitespace-nowrap">{m.month}</div>
                          <div
                            className={`text-sm sm:text-xl font-black font-mono mt-0.5 tabular-nums whitespace-nowrap ${
                              isLatest ? 'text-sky-400' : 'text-white'
                            }`}
                          >
                            ${Math.round(m.total || 0).toLocaleString('en-US')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {momDeltas.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {momDeltas.slice(0, 3).map((d) => {
                      const up = d.diff > 0;
                      return (
                        <div
                          key={d.category}
                          className="px-3 sm:px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-emerald-100 font-medium truncate pr-1 min-w-0">
                            {d.category} (MoM Delta)
                          </span>
                          <span
                            className={`font-mono font-bold flex-shrink-0 whitespace-nowrap tabular-nums ${
                              up ? 'text-amber-300' : 'text-emerald-300'
                            }`}
                          >
                            {up ? '+' : '-'}${Math.abs(Math.round(d.diff)).toLocaleString('en-US')} ({up ? '+' : ''}{d.pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === 'compare' ? 'single' : 'compare')}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-lime-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <GitCompare className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    {viewMode === 'compare' ? 'Back to Single Month Drilldown' : 'Open Full 2–3M Side-by-Side Matrix'}
                  </span>
                </button>
              </div>
            </Card>
          </div>
        );
      })()}

      {/* Top View Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Cashflow &amp; Monthly Peaks
            </h2>
            <ScopeBadge scope="FILTERED PERIOD" />
          </div>
          <p className="text-xs sm:text-sm text-emerald-200/70 mt-1">
            Granular bill attribution distinguishing irregular lifestyle upgrades from structural drift. Supports single-month deep dive and multi-month comparison.
          </p>
        </div>

        {/* View Mode Toggle (single-row swipeable on mobile) */}
        <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar max-w-full rounded-xl bg-[#08120A] p-1 border border-white/10 text-xs self-start sm:self-auto">
          <button
            onClick={() => setViewMode('single')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
              viewMode === 'single'
                ? 'bg-lime-400 text-neutral-950 font-bold shadow-md'
                : 'text-emerald-200/70 hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Single Month Drilldown</span>
          </button>
          <button
            onClick={() => setViewMode('compare')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
              viewMode === 'compare'
                ? 'bg-lime-400 text-neutral-950 font-bold shadow-md'
                : 'text-emerald-200/70 hover:text-white'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Multi-Month Comparison (2~3M)</span>
          </button>
        </div>
      </div>

      {/* Render Multi-Month Comparison View */}
      {viewMode === 'compare' ? (
        <MultiMonthCompare
          allTransactions={compareTxs}
          availableMonths={compareMonths}
          excludedTxIds={excludedTxIds}
        />
      ) : (
        /* Render Single Month Deep Dive View */
        <>
          {/* Monthly Trend Area Chart */}
          <Card showContour={true} decoration="top" decorationColor="lime">
            <div className="flex flex-wrap items-start sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div className="min-w-0">
                <Title>
                  <TrendingUp className="w-5 h-5 text-lime-400 inline mr-1" />
                  {months.length > 1
                    ? `${months.length}-Month Spend Volatility Horizon & Peak Highlights`
                    : `Daily Spend Velocity & Peak Highlights (${months[0]?.month || 'Active Month'})`}
                </Title>
                <Subtitle>
                  {months.length > 1
                    ? 'Click any month bar or peak card to inspect granular drivers and highest-spend merchants'
                    : `Continuous day-by-day velocity in ${months[0]?.month}. Daily peaks reflect highest outlays.`}
                </Subtitle>
              </div>
              <Badge color="lime" className="whitespace-nowrap flex-shrink-0">Monthly Baseline: ${avgMonthly.toFixed(0)}</Badge>
            </div>

            <div className="mt-4">
              <AreaChart
                data={months.length === 1 && data?.dailySpendSeries?.length > 0 ? data.dailySpendSeries : months}
                index={months.length === 1 && data?.dailySpendSeries?.length > 0 ? 'dayLabel' : 'month'}
                categories={['total']}
                categoryLabels={{ total: 'Monthly Living Spend' }}
                colors={['#A3E635']}
                height={260}
                onSelectPoint={(d) => d.month && setSelectedMonth(d.month)}
              />
            </div>
          </Card>

          {/* Top 5 Peak Months Cards */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                Historical Top 5 Spend Months & Key Drivers
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {peakCurations.map((p) => {
                const isSelected = selectedMonth === p.month;
                return (
                  <div
                    key={p.month}
                    className={`relative rounded-[24px] transition-all duration-200 p-5 sm:p-6 cursor-pointer overflow-hidden backdrop-blur-xl border ${
                      isSelected
                        ? 'border-lime-400 ring-2 ring-lime-400/40 bg-[#122417] shadow-2xl'
                        : 'border-white/10 hover:border-lime-400/40 bg-[#0D1A10]/90 shadow-xl'
                    }`}
                    onClick={() => setSelectedMonth(p.month)}
                  >
                    <TopographicOverlay className="opacity-15" />
                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                          <span className="font-mono font-bold text-base text-white whitespace-nowrap">
                            {p.month}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/10 text-amber-300 border border-amber-400/30 whitespace-nowrap flex-shrink-0">
                          {p.deltaPct} Above Baseline
                        </span>
                      </div>

                      <div className="mt-3">
                        <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white block">
                          ${p.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                        <p className="text-xs text-emerald-100/90 font-medium mt-1 leading-snug">{p.headline}</p>
                      </div>

                      <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-1.5 mt-3.5 sm:flex-wrap">
                        {p.tags.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-emerald-200/80 border border-white/10 whitespace-nowrap flex-shrink-0"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-white/10 space-y-2">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-300/70 block">
                          Key Drivers:
                        </span>
                        {p.drivers.slice(0, 2).map((d, i) => (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="text-slate-200 truncate pr-2 text-xs">{d.title}</span>
                            <span className="font-mono text-lime-400 font-bold flex-shrink-0 text-xs">
                              ${d.amount.toLocaleString('en-US')}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3.5 pt-2.5 border-t border-white/5 text-[11px] text-emerald-200/60 italic leading-relaxed">
                        {p.summaryNote}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Drilldown Month Detail */}
          <Card showContour={true} className="border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold text-white font-mono whitespace-nowrap">{activeMonth}</span>
                  <Badge color="lime" className="whitespace-nowrap flex-shrink-0">Single Month Drilldown</Badge>
                </div>
                <p className="text-xs text-emerald-200/70 mt-1">
                  Total of {currentMonthData.txCount || 0} transactions recorded this month with detailed category and transaction breakdown:
                </p>
              </div>

              {/* Month Selector dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-200/70">Switch Month:</span>
                <select
                  value={activeMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-[#08120A] border border-white/15 text-xs rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-lime-400 cursor-pointer"
                >
                  {months.map((m) => (
                    <option key={m.month} value={m.month}>
                      {m.month} (${Math.round(m.total)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Month Summary Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60 block mb-1">
                  Monthly Total
                </span>
                <span className="text-2xl font-black font-mono text-white">
                  ${(currentMonthData.total || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60 block mb-1">
                  Fixed Spend
                </span>
                <span className="text-2xl font-black font-mono text-emerald-300">
                  ${(currentMonthData.fixed || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60 block mb-1">
                  Discretionary
                </span>
                <span className="text-2xl font-black font-mono text-lime-400">
                  ${(currentMonthData.discretionary || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  <span className="text-xs font-normal text-emerald-200/70 font-sans"> ({currentMonthData.discretionaryPct || 0}%)</span>
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60 block mb-1">
                  Food &amp; Dining
                </span>
                <span className="text-2xl font-black font-mono text-emerald-400">
                  ${(currentMonthData.foodTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>

            {/* Top 5 Transactions in this Month */}
            <div className="mt-4">
              <h4 className="text-xs font-semibold text-white uppercase tracking-wider font-mono mb-2">
                Top 5 Largest Transactions This Month
              </h4>
              <div className="space-y-2">
                {currentMonthTxs.slice(0, 5).map((t, idx) => (
                  <div
                    key={t.id || idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:border-lime-400/30 hover:bg-white/[0.08] transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-3">
                      <span className="w-5 text-xs text-emerald-300 font-mono text-right flex-shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="truncate">
                        <p className="text-xs sm:text-sm font-medium text-slate-200 truncate">
                          {t.payee}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-emerald-200/60 font-mono">{t.date}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/10 text-emerald-200 border border-white/10 font-mono">
                            {t.category}
                          </span>
                          {t.isDiscretionary && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-lime-400/10 text-lime-300 border border-lime-400/25 font-mono">
                              Discretionary
                            </span>
                          )}
                          {excludedTxIds.has(t.id) && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30 font-mono">
                              Excluded Outlier
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className="text-sm sm:text-base font-bold text-white font-mono">
                        ${Number(t.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}