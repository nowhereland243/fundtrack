import React, { useState } from 'react';
import { Card, Metric, Text, Title, Subtitle } from '../components/tremor/Card';
import { Badge } from '../components/tremor/Badge';
import { BarList } from '../components/tremor/BarList';
import { DonutChart } from '../components/tremor/DonutChart';
import { AreaChart } from '../components/tremor/AreaChart';
import { DollarSign, Flame, ShieldAlert, Utensils, TrendingUp, Sparkles, AlertCircle, ArrowUpRight, CalendarCheck2 } from 'lucide-react';
import { ScopeBadge } from '../components/ScopeBadge';
import { MonthPaceCard } from '../components/MonthPaceCard';
import { MoneyPulseAndCushionCard } from '../components/MoneyPulseAndCushionCard';
import { AlertInboxCard } from '../components/AlertInboxCard';

export function OverviewTab({
  data,
  baselineMonths = [],
  onNavigateToMonth,
  onNavigateToTab,
  monthPace,
  moneyPulse,
  safetyCushion,
  spendingRhythm,
  onOpenProfileModal,
  onOpenCheckIn,
  openAlerts = [],
  coverageGaps = null,
  watchedBills = {},
  onToggleWatchBill,
  onDismissAlert,
  onInspectAlert,
  onOpenAiInbox,
  showAlertInbox = true,
}) {
  const summary = data?.summary || {};
  const months = data?.months || [];
  const activeTxs = data?.activeTransactions || data?.allTransactions || [];
  const topMerchants = data?.topMerchants || [];
  const food = data?.foodBreakdown || {};

  const [chartView, setChartView] = useState('total'); // 'total' | 'fixed_disc' | 'food'

  const totalSpend = summary.totalSpend ?? 0;
  const foodTotal = food.total ?? 0;
  const foodPct = totalSpend > 0 ? ((foodTotal / totalSpend) * 100).toFixed(1) : '0.0';

  // Prepare top 10 merchants for BarList
  const merchantBarData = topMerchants.slice(0, 10).map((m) => ({
    name: m.payee,
    value: m.totalSpent,
    subtitle: `${m.category} · ${m.monthsCount} mos · ${m.txCount} txs`,
    color: 'lime',
  }));

  // Aggregate category totals for DonutChart
  const categoryMap = {};
  months.forEach((m) => {
    (m.categories || []).forEach((cat) => {
      categoryMap[cat.name] = (categoryMap[cat.name] || 0) + cat.amount;
    });
  });
  const categoryDonutData = Object.entries(categoryMap)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  // Compute at-a-glance spike attribution (top merchant drivers + baseline monthly average)
  const baselineTotalByCat = {};
  const baselineSource = baselineMonths && baselineMonths.length > 0 ? baselineMonths : months;
  const baselineCount = baselineSource.length || 1;
  baselineSource.forEach((m) => {
    (m.categories || []).forEach((cat) => {
      baselineTotalByCat[cat.name] = (baselineTotalByCat[cat.name] || 0) + cat.amount;
    });
  });

  const merchantsByCat = {};
  const txCountByCat = {};
  activeTxs.forEach((tx) => {
    const cat = tx.category || 'Uncategorized';
    const payee = tx.payee || tx.merchantName || 'Unknown';
    const amt = Number(tx.amount) || 0;
    txCountByCat[cat] = (txCountByCat[cat] || 0) + 1;
    if (!merchantsByCat[cat]) merchantsByCat[cat] = {};
    if (!merchantsByCat[cat][payee]) {
      merchantsByCat[cat][payee] = { name: payee, amount: 0, count: 0 };
    }
    merchantsByCat[cat][payee].amount += amt;
    merchantsByCat[cat][payee].count += 1;
  });

  const driversByCategory = {};
  categoryDonutData.forEach(({ name, amount }) => {
    const baselineAvg = (baselineTotalByCat[name] || 0) / baselineCount;
    const periodMonthlyAvg = months.length > 0 ? amount / months.length : amount;
    const deltaPct =
      baselineAvg > 0 && months.length < baselineCount
        ? Math.round(((periodMonthlyAvg - baselineAvg) / baselineAvg) * 100)
        : null;
    const merchants = Object.values(merchantsByCat[name] || {})
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);
    driversByCategory[name] = {
      merchants,
      txCount: txCountByCat[name] || 0,
      baselineAvg: Math.round(baselineAvg),
      deltaPct,
    };
  });

  // Prepare chart series based on toggle
  const getChartConfig = () => {
    if (chartView === 'fixed_disc') {
      return {
        categories: ['fixed', 'discretionary'],
        colors: ['#10B981', '#A3E635'],
        labels: { fixed: 'Fixed Living', discretionary: 'Discretionary' },
      };
    }
    if (chartView === 'food') {
      return {
        categories: ['foodTotal'],
        colors: ['#A3E635'],
        labels: { foodTotal: 'Food & Dining' },
      };
    }
    return {
      categories: ['total'],
      colors: ['#A3E635'],
      labels: { total: 'Total Spend' },
    };
  };

  const chartConfig = getChartConfig();

  const isSingleMonth = months.length === 1;
  const singleMonthData = isSingleMonth && data?.dailySpendSeries && data.dailySpendSeries.length > 0
    ? data.dailySpendSeries
    : months;
  const chartIndex = isSingleMonth && data?.dailySpendSeries && data.dailySpendSeries.length > 0
    ? 'dayLabel'
    : 'month';

  const dynamicPeaks = [...(baselineMonths && baselineMonths.length > 0 ? baselineMonths : months)]
    .sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0))
    .slice(0, 4)
    .map((m) => ({
      m: m.month,
      val: `$${((Number(m.total) || 0) / 1000).toFixed(1)}k`,
      tag: m.topCategory?.name || 'Peak Month',
    }));

  return (
    <div className="space-y-6">
      {/* Pulse Chapter Header & 30s Check-In Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight whitespace-nowrap">Your Money Pulse</h2>
          <ScopeBadge scope="FILTERED PERIOD" />
        </div>
        {onOpenCheckIn && (
          <button
            onClick={onOpenCheckIn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-400/15 hover:bg-lime-400/25 border border-lime-400/40 text-xs font-semibold text-lime-300 transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
          >
            <CalendarCheck2 className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
            <span>30s Monthly Check-In</span>
          </button>
        )}
      </div>

      {/* Wave 2: Money Pulse + Safety Cushion (2 separate cards) */}
      <MoneyPulseAndCushionCard
        moneyPulse={moneyPulse}
        safetyCushion={safetyCushion}
        onOpenProfileModal={onOpenProfileModal}
      />

      {/* Wave 1: Full-Width Month Pace Cumulative Burn-Down */}
      <MonthPaceCard pace={monthPace} />

      {/* Two Column Grid: Where It Went & Why (Spike Attribution) + Top Merchants & Monthly Check-In */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Where It Went & Why (Spike Attribution) */}
        <Card showContour={true}>
          <div className="flex items-start sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
            <div className="min-w-0">
              <Title>Where It Went &amp; Why (Spike Attribution)</Title>
              <Subtitle>Click any slice to see Top-4 merchant drivers vs. your baseline</Subtitle>
            </div>
            <Badge color="lime" className="whitespace-nowrap flex-shrink-0">Top 6 Categories</Badge>
          </div>
          <div className="mt-4">
            <DonutChart
              data={categoryDonutData}
              category="amount"
              index="name"
              driversByCategory={driversByCategory}
              onInspectCategory={(cat) => onNavigateToTab && onNavigateToTab('transactions', { category: cat })}
            />
          </div>
        </Card>

        {/* Right: Top Merchants & Monthly Check-In */}
        <Card showContour={true} className="flex flex-col justify-between">
          <div>
            <div className="flex items-start sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div className="min-w-0">
                <Title>Top Merchants &amp; Monthly Check-In</Title>
                <Subtitle>Your highest-volume payees + 30-second monthly recap</Subtitle>
              </div>
              <button
                onClick={() => onNavigateToTab && onNavigateToTab('transactions')}
                className="text-xs text-lime-400 hover:text-lime-300 font-mono flex items-center gap-1 cursor-pointer whitespace-nowrap flex-shrink-0"
              >
                <span>Receipts</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="mt-4">
              <BarList data={merchantBarData.slice(0, 6)} color="lime" />
            </div>
          </div>

          {onOpenCheckIn && (
            <button
              type="button"
              onClick={onOpenCheckIn}
              className="mt-5 w-full text-left px-4 py-3 rounded-2xl bg-emerald-400/10 hover:bg-emerald-400/15 border border-emerald-400/25 flex flex-wrap items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-lime-400 text-neutral-950 whitespace-nowrap flex-shrink-0">
                  CHECK-IN
                </span>
                <span className="text-emerald-100 font-medium">
                  Your {monthPace?.month || 'Monthly'} Check-In is ready: 3 wins ({Math.round(food.groceriesPct ?? 0)}% home cooking, {spendingRhythm?.zeroSpendDays ?? 0} no-spend days)
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-lime-400 underline whitespace-nowrap flex-shrink-0">
                Open 30s Recap &rarr;
              </span>
            </button>
          )}
        </Card>
      </div>

      {/* 4 Core Fintech Metric Cards - 2 cols on narrow/tablet/small laptops, 4 cols on wide screens */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Total Spend */}
        <Card decoration="top" decorationColor="lime" showContour={true} className="p-5 sm:p-6 lg:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-200/70 truncate">TOTAL LIVING SPEND</span>
            <Badge color="lime" size="xs" className="flex-shrink-0 whitespace-nowrap">
              {summary.monthsCount > 1 ? `${summary.monthsCount}M Scope` : (months[0]?.month || 'Active Window')}
            </Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${totalSpend.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </Metric>
          <Subtitle>
            {summary.txCount ?? 0} verified txs &bull; Ground truth baseline
          </Subtitle>
        </Card>

        {/* Card 2: Burn Rate */}
        <Card decoration="top" decorationColor="emerald" showContour={true} className="p-5 sm:p-6 lg:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-200/70 truncate">MONTHLY BURN RATE</span>
            <Badge color="emerald" size="xs" className="flex-shrink-0 whitespace-nowrap">Velocity</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${(summary.avgMonthlySpend ?? 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            <span className="text-sm font-normal text-emerald-300 font-mono"> /mo</span>
          </Metric>
          <Subtitle>
            Daily baseline ${(summary.dailyAvg ?? ((summary.avgMonthlySpend || 0) / 30)).toFixed(0)}/day
          </Subtitle>
        </Card>

        {/* Card 3: Fixed vs Discretionary */}
        <Card decoration="top" decorationColor="lime" showContour={true} className="p-5 sm:p-6 lg:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-200/70 truncate">FIXED / DISCRETIONARY</span>
            <Badge color="lime" size="xs" className="flex-shrink-0 whitespace-nowrap">Disc {summary.discretionaryPct ?? 0}%</Badge>
          </div>
          <Metric className="mt-2 text-white">
            {summary.discretionaryPct ?? 0}%
            <span className="text-sm font-normal text-emerald-300/80 font-mono"> Disc</span>
          </Metric>
          <div className="mt-2 w-full bg-white/10 h-2 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-600 h-full"
              style={{ width: `${summary.fixedPct ?? 0}%` }}
              title={`Fixed: $${(summary.fixedTotal ?? 0).toLocaleString()}`}
            />
            <div
              className="bg-lime-400 h-full"
              style={{ width: `${summary.discretionaryPct ?? 0}%` }}
              title={`Discretionary: $${(summary.discretionaryTotal ?? 0).toLocaleString()}`}
            />
          </div>
          <div className="flex justify-between text-[11px] text-emerald-200/60 mt-1 font-mono">
            <span>Fixed ${((summary.fixedTotal ?? 0) / 1000).toFixed(1)}k ({summary.fixedPct ?? 0}%)</span>
            <span>Disc ${((summary.discretionaryTotal ?? 0) / 1000).toFixed(1)}k ({summary.discretionaryPct ?? 0}%)</span>
          </div>
        </Card>

        {/* Card 4: Food Total */}
        <Card decoration="top" decorationColor="emerald" showContour={true} className="p-5 sm:p-6 lg:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-200/70 truncate">FOOD &amp; DINING</span>
            <Badge color="emerald" size="xs" className="flex-shrink-0 whitespace-nowrap">{foodPct}% Total</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${foodTotal.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </Metric>
          <Subtitle>
            Groceries {food.groceriesPct ?? 0}% &bull; Takeout {food.takeoutsPct ?? 0}% &bull; Bistros {food.diningOutPct ?? 0}%
          </Subtitle>
        </Card>
      </div>

      {/* Monthly Trajectory Area Chart Card */}
      <Card showContour={true}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <Title>
              <TrendingUp className="w-5 h-5 text-lime-400 inline mr-1" />
              {isSingleMonth
                ? `Daily Spend Velocity Trajectory (${months[0]?.month || 'Active Month'} · ${singleMonthData.length} Days)`
                : `Monthly Spend Velocity & Bedrock Trajectory (${months.length} Months)`}
            </Title>
            <Subtitle>
              {isSingleMonth
                ? `Day-by-day continuous velocity in ${months[0]?.month}. High peaks reflect concentrated outlays and renewals.`
                : dynamicPeaks.length > 0
                ? `Click data points or drag crosshair to inspect month. Top peaks: ${dynamicPeaks
                    .slice(0, 3)
                    .map((p) => `${p.m} (${p.tag})`)
                    .join(', ')}.`
                : 'Click data points or drag crosshair to inspect monthly spend velocity.'}
            </Subtitle>
          </div>

          {/* Toggle buttons (single-row horizontal rail on mobile) */}
          <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar max-w-full gap-1 bg-[#08120A] p-1 rounded-xl border border-white/10 self-start sm:self-auto">
            <button
              onClick={() => setChartView('total')}
              className={`px-3 py-1.5 text-xs rounded-lg font-mono transition-all whitespace-nowrap flex-shrink-0 ${
                chartView === 'total'
                  ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                  : 'text-emerald-200/60 hover:text-white'
              }`}
            >
              Total Spend
            </button>
            <button
              onClick={() => setChartView('fixed_disc')}
              className={`px-3 py-1.5 text-xs rounded-lg font-mono transition-all whitespace-nowrap flex-shrink-0 ${
                chartView === 'fixed_disc'
                  ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                  : 'text-emerald-200/60 hover:text-white'
              }`}
            >
              Fixed vs Disc
            </button>
            <button
              onClick={() => setChartView('food')}
              className={`px-3 py-1.5 text-xs rounded-lg font-mono transition-all whitespace-nowrap flex-shrink-0 ${
                chartView === 'food'
                  ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                  : 'text-emerald-200/60 hover:text-white'
              }`}
            >
              Food Breakdown
            </button>
          </div>
        </div>

        <div className="mt-5">
          <AreaChart
            data={singleMonthData}
            categories={chartConfig.categories}
            categoryLabels={chartConfig.labels}
            colors={chartConfig.colors}
            index={chartIndex}
            height={260}
          />
        </div>

        {/* Quick Month Jump Bar */}
        {dynamicPeaks.length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-emerald-200/70 gap-2.5">
            <span className="flex items-center gap-1.5 font-mono text-[11px] whitespace-nowrap flex-shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
              STRATUM DRILLDOWN PEAKS:
            </span>
            <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-2 w-full sm:w-auto sm:flex-wrap py-0.5">
              {dynamicPeaks.map((peak) => (
                <button
                  key={peak.m}
                  onClick={() => onNavigateToMonth && onNavigateToMonth(peak.m)}
                  className="px-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 flex items-center gap-2 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
                >
                  <span className="font-mono font-bold text-lime-400">{peak.m}</span>
                  <span className="font-mono text-white font-medium">{peak.val}</span>
                  <span className="text-[10px] text-emerald-300/60 hidden sm:inline font-mono">({peak.tag})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {showAlertInbox && (
        <AlertInboxCard
          alerts={openAlerts}
          coverage={coverageGaps}
          watchedBills={watchedBills}
          onToggleWatch={onToggleWatchBill}
          onDismissAlert={onDismissAlert}
          onInspectAlert={onInspectAlert}
          onOpenAiInbox={onOpenAiInbox}
          compact
        />
      )}
    </div>
  );
}
