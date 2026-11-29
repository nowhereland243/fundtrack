import React, { useState, useMemo, useEffect } from 'react';
import { Card, Metric, Text, Title, Subtitle } from './tremor/Card';
import { Badge } from './tremor/Badge';
import {
  GitCompare,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  Sparkles,
  Calendar,
  Layers,
  ChevronDown,
  ChevronRight,
  Info,
} from 'lucide-react';

export function MultiMonthCompare({
  allTransactions = [],
  availableMonths = [],
  excludedTxIds = new Set(),
}) {
  const monthsList = useMemo(() => {
    return [...availableMonths].sort().reverse();
  }, [availableMonths]);

  const [compareCount, setCompareCount] = useState(2); // 2 or 3
  const [monthA, setMonthA] = useState(() => monthsList[1] || monthsList[0] || '');
  const [monthB, setMonthB] = useState(() => monthsList[0] || '');
  const [monthC, setMonthC] = useState(() => monthsList[2] || monthsList[0] || '');
  const [ignoreOutliers, setIgnoreOutliers] = useState(true);
  const [expandedCategory, setExpandedCategory] = useState(null);

  useEffect(() => {
    if (monthsList.length === 0) return;
    if (!monthsList.includes(monthB)) setMonthB(monthsList[0]);
    if (!monthsList.includes(monthA)) setMonthA(monthsList[1] || monthsList[0]);
    if (!monthsList.includes(monthC)) setMonthC(monthsList[2] || monthsList[1] || monthsList[0]);
  }, [monthsList, monthA, monthB, monthC]);

  // Presets
  const applyPreset = (m1, m2, m3 = null) => {
    setMonthA(m1);
    setMonthB(m2);
    if (m3) {
      setCompareCount(3);
      setMonthC(m3);
    } else {
      setCompareCount(2);
    }
  };

  // Compute month analytics
  const getMonthData = (m) => {
    const rawTxs = allTransactions.filter((t) => (t.month || t.date.slice(0, 7)) === m);
    const txs = ignoreOutliers
      ? rawTxs.filter((t) => !excludedTxIds.has(t.id))
      : rawTxs;

    let total = 0;
    let discretionary = 0;
    let fixed = 0;
    let foodTotal = 0;
    const catMap = {};

    txs.forEach((t) => {
      const amt = Number(t.amount) || 0;
      total += amt;
      if (t.isDiscretionary) discretionary += amt;
      else fixed += amt;

      const cat = t.category || 'Other';
      if (!catMap[cat]) catMap[cat] = { name: cat, amount: 0, count: 0, transactions: [] };
      catMap[cat].amount += amt;
      catMap[cat].count += 1;
      catMap[cat].transactions.push(t);

      if (['Groceries', 'Takeouts', 'Dining out', 'Store Bought Food'].includes(cat)) {
        foodTotal += amt;
      }
    });

    const categories = Object.values(catMap).sort((a, b) => b.amount - a.amount);
    const [yy, mm] = (m || '').split('-').map(Number);
    const days = yy && mm ? new Date(yy, mm, 0).getDate() : 30;

    return {
      month: m,
      total: Math.round(total * 100) / 100,
      rawTotal: Math.round(rawTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0) * 100) / 100,
      txCount: txs.length,
      dailyAvg: Math.round((total / days) * 100) / 100,
      discretionary: Math.round(discretionary * 100) / 100,
      fixed: Math.round(fixed * 100) / 100,
      discretionaryPct: total > 0 ? Math.round((discretionary / total) * 1000) / 10 : 0,
      foodTotal: Math.round(foodTotal * 100) / 100,
      catMap,
      categories,
      transactions: txs.sort((a, b) => Number(b.amount) - Number(a.amount)),
    };
  };

  const dataA = useMemo(() => getMonthData(monthA), [monthA, allTransactions, ignoreOutliers, excludedTxIds]);
  const dataB = useMemo(() => getMonthData(monthB), [monthB, allTransactions, ignoreOutliers, excludedTxIds]);
  const dataC = useMemo(() => (compareCount === 3 ? getMonthData(monthC) : null), [monthC, compareCount, allTransactions, ignoreOutliers, excludedTxIds]);

  // Delta calculations
  const diffBA = dataB.total - dataA.total;
  const pctBA = dataA.total > 0 ? Math.round((diffBA / dataA.total) * 1000) / 10 : 0;

  const diffCB = dataC ? dataC.total - dataB.total : 0;
  const pctCB = dataC && dataB.total > 0 ? Math.round((diffCB / dataB.total) * 1000) / 10 : 0;

  // Unified Categories for Comparison
  const allComparedCategories = useMemo(() => {
    const set = new Set();
    dataA.categories.slice(0, 10).forEach((c) => set.add(c.name));
    dataB.categories.slice(0, 10).forEach((c) => set.add(c.name));
    if (dataC) dataC.categories.slice(0, 10).forEach((c) => set.add(c.name));

    return Array.from(set).map((catName) => {
      const amtA = dataA.catMap[catName]?.amount || 0;
      const amtB = dataB.catMap[catName]?.amount || 0;
      const amtC = dataC ? dataC.catMap[catName]?.amount || 0 : 0;
      const maxAmt = Math.max(amtA, amtB, amtC);
      const deltaBA = amtB - amtA;
      const deltaCB = amtC - amtB;

      return {
        name: catName,
        amtA: Math.round(amtA * 100) / 100,
        amtB: Math.round(amtB * 100) / 100,
        amtC: Math.round(amtC * 100) / 100,
        maxAmt,
        deltaBA: Math.round(deltaBA * 100) / 100,
        deltaCB: Math.round(deltaCB * 100) / 100,
        txsA: dataA.catMap[catName]?.transactions || [],
        txsB: dataB.catMap[catName]?.transactions || [],
        txsC: dataC ? dataC.catMap[catName]?.transactions || [] : [],
      };
    }).sort((a, b) => Math.max(b.amtA, b.amtB, b.amtC) - Math.max(a.amtA, a.amtB, a.amtC));
  }, [dataA, dataB, dataC]);

  const maxCategorySpend = Math.max(...allComparedCategories.map((c) => c.maxAmt), 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Control Header Card */}
      <Card showContour={true} className="border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-lime-400/10 border border-lime-400/20 text-lime-400">
                <GitCompare className="w-5 h-5" />
              </div>
              <div>
                <Title className="text-white flex items-center gap-2">
                  Multi-Month Comparative Variance Analysis
                  <Badge color="lime">{compareCount} Months Side-by-Side</Badge>
                </Title>
                <Subtitle className="text-emerald-200/70">
                  Side-by-side comparative analysis of total spend, daily burn rate, discretionary share, and category deltas to attribute spending dynamics.
                </Subtitle>
              </div>
            </div>
          </div>

          {/* Toggle Compare Count & Outlier Switch */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Compare Count */}
            <div className="flex items-center rounded-xl bg-[#08120A] p-1 border border-white/10 text-xs">
              <button
                onClick={() => setCompareCount(2)}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  compareCount === 2
                    ? 'bg-lime-400 text-neutral-950 font-bold shadow'
                    : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                2 Months
              </button>
              <button
                onClick={() => setCompareCount(3)}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  compareCount === 3
                    ? 'bg-lime-400 text-neutral-950 font-bold shadow'
                    : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                3 Months
              </button>
            </div>

            {/* Outlier Exclusion Toggle */}
            <button
              onClick={() => setIgnoreOutliers(!ignoreOutliers)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-all ${
                ignoreOutliers
                  ? 'bg-lime-400/10 text-lime-300 border-lime-400/30'
                  : 'bg-white/5 text-emerald-200/60 border-white/10'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-lime-400" />
              <span>
                {ignoreOutliers ? 'Outlier Filter Applied (Normalized)' : 'Include All Outliers (Raw)'}
              </span>
            </button>
          </div>
        </div>

        {/* Quick Presets Strip */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-emerald-200/60 font-mono text-[11px]">Recommended Cohorts:</span>
            <button
              onClick={() => applyPreset('2026-01', '2026-02')}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-200/80 border border-white/10 transition-colors font-mono text-[11px]"
            >
              Peak vs Baseline (26-01 vs 26-02)
            </button>
            <button
              onClick={() => applyPreset('2026-01', '2026-02', '2026-03')}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-200/80 border border-white/10 transition-colors font-mono text-[11px]"
            >
              2026 Q1 Full Quarter (01 vs 02 vs 03)
            </button>
            <button
              onClick={() => applyPreset('2026-07', '2026-08', '2026-09')}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-200/80 border border-white/10 transition-colors font-mono text-[11px]"
            >
              Recent 3 Months (07 vs 08 vs 09)
            </button>
            <button
              onClick={() => applyPreset('2025-01', '2026-01')}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-200/80 border border-white/10 transition-colors font-mono text-[11px]"
            >
              YoY Annual Comparison (25-01 vs 26-01)
            </button>
          </div>
        </div>

        {/* Month Dropdown Selectors */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Month A Selector */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-lime-400/30">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-lime-400 flex items-center gap-1.5 font-mono">
                <span className="w-2.5 h-2.5 rounded-full bg-lime-400" />
                Baseline Month (Month A)
              </span>
            </div>
            <select
              value={monthA}
              onChange={(e) => setMonthA(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-[#08120A] border border-white/15 text-white text-sm font-mono focus:outline-none focus:border-lime-400 cursor-pointer"
            >
              {monthsList.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Month B Selector */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-emerald-500/30">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 font-mono">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Comparison Month (Month B)
              </span>
            </div>
            <select
              value={monthB}
              onChange={(e) => setMonthB(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-[#08120A] border border-white/15 text-white text-sm font-mono focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {monthsList.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Month C Selector (if 3-month mode) */}
          {compareCount === 3 && (
            <div className="p-3.5 rounded-2xl bg-white/5 border border-amber-500/30">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-amber-400 flex items-center gap-1.5 font-mono">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  Extension Month (Month C)
                </span>
              </div>
              <select
                value={monthC}
                onChange={(e) => setMonthC(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl bg-[#08120A] border border-white/15 text-white text-sm font-mono focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                {monthsList.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </Card>

      {/* Side-by-Side KPI Cards */}
      <div className={`grid grid-cols-1 ${compareCount === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-4`}>
        {/* Card Month A */}
        <Card showContour={true} className="border-lime-500/30">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-lime-400" />
              <h3 className="text-lg font-bold text-white font-mono">{monthA}</h3>
              <span className="text-xs text-lime-400 font-semibold px-2 py-0.5 rounded-full bg-lime-400/10 border border-lime-400/20 font-mono">
                Baseline
              </span>
            </div>
            <span className="text-xs text-emerald-200/60 font-mono">{dataA.txCount} txs</span>
          </div>

          <div className="mt-4">
            <span className="text-[10px] text-emerald-200/60 uppercase font-mono block">Monthly Total Spend</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-white font-mono">
                ${dataA.total.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </span>
              {ignoreOutliers && dataA.rawTotal !== dataA.total && (
                <span className="text-xs text-emerald-200/40 line-through font-mono">
                  ${dataA.rawTotal.toLocaleString('en-US')}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/10 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-emerald-200/60 block text-[10px] font-mono uppercase">Daily Burn</span>
              <span className="text-base font-bold font-mono text-slate-100">${dataA.dailyAvg}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-emerald-200/60 block text-[10px] font-mono uppercase">Food Total</span>
              <span className="text-base font-bold font-mono text-emerald-400">${dataA.foodTotal}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-emerald-200/60 block text-[10px] font-mono uppercase">Fixed Spend</span>
              <span className="text-base font-bold font-mono text-emerald-300">${dataA.fixed}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-emerald-200/60 block text-[10px] font-mono uppercase">Discretionary</span>
              <span className="text-base font-bold font-mono text-lime-400">
                ${dataA.discretionary}{' '}
                <span className="text-[10px] text-emerald-200/60 font-normal">({dataA.discretionaryPct}%)</span>
              </span>
            </div>
          </div>
        </Card>

        {/* Card Month B */}
        <Card className="border-emerald-500/30">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <h3 className="text-lg font-bold text-white font-mono">{monthB}</h3>
              <span className="text-xs text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                Comparison
              </span>
            </div>
            <span className="text-xs text-slate-400 font-mono">{dataB.txCount} txs</span>
          </div>

          <div className="mt-4 flex items-start justify-between">
            <div>
              <span className="text-xs text-slate-400 block">Monthly Total Spend</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-extrabold text-white font-mono">
                  ${dataB.total.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
                {ignoreOutliers && dataB.rawTotal !== dataB.total && (
                  <span className="text-xs text-slate-500 line-through font-mono">
                    ${dataB.rawTotal.toLocaleString('en-US')}
                  </span>
                )}
              </div>
            </div>

            {/* Delta vs Month A */}
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">vs {monthA} Delta</span>
              <span
                className={`inline-flex items-center gap-1 font-mono text-sm font-bold px-2 py-1 rounded-lg mt-1 border ${
                  diffBA <= 0
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}
              >
                {diffBA <= 0 ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                {diffBA > 0 ? '+' : ''}${Math.round(diffBA).toLocaleString('en-US')} ({pctBA > 0 ? '+' : ''}{pctBA}%)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/10 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Daily Burn Rate</span>
              <span className="text-base font-bold font-mono text-slate-200">${dataB.dailyAvg}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Food Total</span>
              <span className="text-base font-bold font-mono text-emerald-400">${dataB.foodTotal}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Fixed Spend</span>
              <span className="text-base font-bold font-mono text-emerald-300">${dataB.fixed}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Discretionary</span>
              <span className="text-base font-bold font-mono text-amber-400">
                ${dataB.discretionary}{' '}
                <span className="text-[10px] text-slate-400 font-normal">({dataB.discretionaryPct}%)</span>
              </span>
            </div>
          </div>
        </Card>

        {/* Card Month C (if 3-month mode) */}
        {compareCount === 3 && dataC && (
          <Card className="border-amber-500/30">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <h3 className="text-lg font-bold text-white font-mono">{monthC}</h3>
                <span className="text-xs text-amber-400 font-semibold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                  Extension
                </span>
              </div>
              <span className="text-xs text-slate-400 font-mono">{dataC.txCount} txs</span>
            </div>

            <div className="mt-4 flex items-start justify-between">
              <div>
                <span className="text-xs text-slate-400 block">Monthly Total Spend</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-extrabold text-white font-mono">
                    ${dataC.total.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </span>
                  {ignoreOutliers && dataC.rawTotal !== dataC.total && (
                    <span className="text-xs text-slate-500 line-through font-mono">
                      ${dataC.rawTotal.toLocaleString('en-US')}
                    </span>
                  )}
                </div>
              </div>

              {/* Delta vs Month B */}
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">vs {monthB} Delta</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-sm font-bold px-2 py-1 rounded-lg mt-1 border ${
                    diffCB <= 0
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  }`}
                >
                  {diffCB <= 0 ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                  {diffCB > 0 ? '+' : ''}${Math.round(diffCB).toLocaleString('en-US')} ({pctCB > 0 ? '+' : ''}{pctCB}%)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/10 text-xs">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-slate-400 block text-[11px]">Daily Burn Rate</span>
                <span className="text-base font-bold font-mono text-slate-200">${dataC.dailyAvg}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-slate-400 block text-[11px]">Food Total</span>
                <span className="text-base font-bold font-mono text-emerald-400">${dataC.foodTotal}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-slate-400 block text-[11px]">Fixed Spend</span>
                <span className="text-base font-bold font-mono text-emerald-300">${dataC.fixed}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-slate-400 block text-[11px]">Discretionary</span>
                <span className="text-base font-bold font-mono text-amber-400">
                  ${dataC.discretionary}{' '}
                  <span className="text-[10px] text-slate-400 font-normal">({dataC.discretionaryPct}%)</span>
                </span>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Grouped Comparative Category Visual Chart */}
      <Card className="border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <Title className="text-white">Category Spend Side-by-Side Distribution</Title>
            <Subtitle className="text-slate-400">
              Direct category distribution across comparative months to pinpoint spend anomalies.
            </Subtitle>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-lime-400" />
              <span className="text-slate-300 font-mono">{monthA}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500" />
              <span className="text-slate-300 font-mono">{monthB}</span>
            </div>
            {compareCount === 3 && (
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500" />
                <span className="text-slate-300 font-mono">{monthC}</span>
              </div>
            )}
          </div>
        </div>

        {/* Grouped Category Bars */}
        <div className="space-y-4">
          {allComparedCategories.map((cat) => {
            const pctA = (cat.amtA / maxCategorySpend) * 100;
            const pctB = (cat.amtB / maxCategorySpend) * 100;
            const pctC = (cat.amtC / maxCategorySpend) * 100;

            return (
              <div
                key={cat.name}
                className="p-3 rounded-xl p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-200">{cat.name}</span>
                    <button
                      onClick={() => setExpandedCategory(expandedCategory === cat.name ? null : cat.name)}
                      className="text-[10px] text-slate-400 hover:text-white flex items-center gap-0.5 underline"
                    >
                      {expandedCategory === cat.name ? 'Collapse' : 'View Transactions'}
                      <ChevronRight
                        className={`w-3 h-3 transition-transform ${
                          expandedCategory === cat.name ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono">
                    <span className="text-lime-400">${cat.amtA.toLocaleString('en-US')}</span>
                    <span className="text-emerald-400">${cat.amtB.toLocaleString('en-US')}</span>
                    {compareCount === 3 && (
                      <span className="text-amber-400">${cat.amtC.toLocaleString('en-US')}</span>
                    )}
                  </div>
                </div>

                {/* Progress Bars Group */}
                <div className="space-y-1.5">
                  {/* Month A Bar */}
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="w-12 text-slate-500 font-mono flex-shrink-0">{monthA.slice(2)}</span>
                    <div className="flex-1 h-3 rounded bg-white/5 overflow-hidden relative">
                      <div
                        className="h-full bg-lime-400 rounded transition-all duration-500"
                        style={{ width: `${Math.max(pctA, cat.amtA > 0 ? 1 : 0)}%` }}
                      />
                    </div>
                  </div>

                  {/* Month B Bar */}
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="w-12 text-slate-500 font-mono flex-shrink-0">{monthB.slice(2)}</span>
                    <div className="flex-1 h-3 rounded bg-white/5 overflow-hidden relative">
                      <div
                        className="h-full bg-emerald-500 rounded transition-all duration-500"
                        style={{ width: `${Math.max(pctB, cat.amtB > 0 ? 1 : 0)}%` }}
                      />
                    </div>
                  </div>

                  {/* Month C Bar (if 3-month mode) */}
                  {compareCount === 3 && (
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="w-12 text-slate-500 font-mono flex-shrink-0">{monthC.slice(2)}</span>
                      <div className="flex-1 h-3 rounded bg-white/5 overflow-hidden relative">
                        <div
                          className="h-full bg-amber-500 rounded transition-all duration-500"
                          style={{ width: `${Math.max(pctC, cat.amtC > 0 ? 1 : 0)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Expanded Transactions Drilldown */}
                {expandedCategory === cat.name && (
                  <div className="mt-3 pt-3 border-t border-white/10 text-xs space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {/* Txs A */}
                      <div className="p-2 rounded bg-white/5 border border-white/10">
                        <div className="font-semibold text-lime-400 mb-1 font-mono text-[11px]">
                          {monthA} Key Transactions ({cat.txsA.length} txs):
                        </div>
                        {cat.txsA.slice(0, 3).map((t) => (
                          <div key={t.id} className="flex justify-between py-0.5 text-slate-300 text-[11px]">
                            <span className="truncate pr-2">{t.payee}</span>
                            <span className="font-mono font-bold text-white">${t.amount}</span>
                          </div>
                        ))}
                      </div>

                      {/* Txs B */}
                      <div className="p-2 rounded bg-white/5 border border-white/10">
                        <div className="font-semibold text-emerald-400 mb-1 font-mono text-[11px]">
                          {monthB} Key Transactions ({cat.txsB.length} txs):
                        </div>
                        {cat.txsB.slice(0, 3).map((t) => (
                          <div key={t.id} className="flex justify-between py-0.5 text-slate-300 text-[11px]">
                            <span className="truncate pr-2">{t.payee}</span>
                            <span className="font-mono font-bold text-white">${t.amount}</span>
                          </div>
                        ))}
                      </div>

                      {/* Txs C */}
                      {compareCount === 3 && (
                        <div className="p-2 rounded bg-white/5 border border-white/10">
                          <div className="font-semibold text-amber-400 mb-1 font-mono text-[11px]">
                            {monthC} Key Transactions ({cat.txsC.length} txs):
                          </div>
                          {cat.txsC.slice(0, 3).map((t) => (
                            <div key={t.id} className="flex justify-between py-0.5 text-slate-300 text-[11px]">
                              <span className="truncate pr-2">{t.payee}</span>
                              <span className="font-mono font-bold text-white">${t.amount}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Category Variance & Drivers Table */}
      <Card className="border-white/10">
        <Title className="text-white">Category Variance & Attribution (Variance Analysis)</Title>
        <Subtitle className="text-slate-400">
          Detailed delta analysis per category (green denotes reductions/savings, red indicates spikes).
        </Subtitle>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#08120A]/80 text-slate-400 font-mono border-b border-white/10">
              <tr>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">{monthA}</th>
                <th className="py-2.5 px-3">{monthB}</th>
                <th className="py-2.5 px-3 text-right">Delta ({monthB} - {monthA})</th>
                {compareCount === 3 && (
                  <>
                    <th className="py-2.5 px-3">{monthC}</th>
                    <th className="py-2.5 px-3 text-right">Delta ({monthC} - {monthB})</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {allComparedCategories.map((c) => (
                <tr key={c.name} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-2.5 px-3 font-medium text-white">{c.name}</td>
                  <td className="py-2.5 px-3 font-mono text-lime-300">${c.amtA.toLocaleString('en-US')}</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-300">${c.amtB.toLocaleString('en-US')}</td>
                  <td className="py-2.5 px-3 font-mono text-right">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-bold ${
                        c.deltaBA <= 0
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {c.deltaBA > 0 ? '+' : ''}${c.deltaBA.toLocaleString('en-US')}
                    </span>
                  </td>
                  {compareCount === 3 && (
                    <>
                      <td className="py-2.5 px-3 font-mono text-amber-300">${c.amtC.toLocaleString('en-US')}</td>
                      <td className="py-2.5 px-3 font-mono text-right">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-bold ${
                            c.deltaCB <= 0
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {c.deltaCB > 0 ? '+' : ''}${c.deltaCB.toLocaleString('en-US')}
                        </span>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}