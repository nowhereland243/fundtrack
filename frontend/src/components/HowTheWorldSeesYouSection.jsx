import React, { useState, useMemo, useEffect } from 'react';
import {
  Compass,
  Sparkles,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Award,
  Lightbulb,
  CheckCheck,
  Cpu,
  Heart,
  Palette,
  Utensils,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Eye,
  Scale,
  Zap,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Tv,
  Car,
  Check,
} from 'lucide-react';
import { computePersonaIntelligence } from '../data/personaIntelligenceEngine';
import { ScopeBadge } from './ScopeBadge';

export default function HowTheWorldSeesYouSection({
  allTransactions = [],
  activeTransactions,
  activeMonth,
  isDemo,
}) {
  const sourceTransactions =
    Array.isArray(activeTransactions) && activeTransactions.length > 0
      ? activeTransactions
      : allTransactions;

  const intelligence = useMemo(() => {
    return computePersonaIntelligence(sourceTransactions, { isDemo });
  }, [sourceTransactions, isDemo]);

  // Default to latest month
  const availableMonths = useMemo(() => {
    if (!intelligence?.sortedMonths) return [];
    // Show the last 6 months for clear, immediate MoM comparison
    return [...intelligence.sortedMonths].slice(-6).reverse();
  }, [intelligence]);

  const [selectedMonth, setSelectedMonth] = useState(() => {
    if (activeMonth && availableMonths.includes(activeMonth)) return activeMonth;
    return availableMonths[0] || '';
  });

  useEffect(() => {
    if (activeMonth && availableMonths.includes(activeMonth)) {
      setSelectedMonth(activeMonth);
    } else if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [activeMonth, availableMonths, selectedMonth]);

  const [activePerspective, setActivePerspective] = useState('both'); // 'external' | 'internal' | 'both'
  const [isSimulatorActive, setIsSimulatorActive] = useState(false);
  const [savingsHorizon, setSavingsHorizon] = useState('monthly'); // 'monthly' | 'annual'

  // 4 Pillars Dropdown / Expand State (Minimal words, glanceable by default)
  const [expandedPillars, setExpandedPillars] = useState({
    compute: false,
    longevity: false,
    curation: false,
    nutrition: false,
  });

  const togglePillar = (id) => {
    setExpandedPillars((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isAnyPillarExpanded = Object.values(expandedPillars).some(Boolean);
  const toggleAllPillars = () => {
    const nextVal = !isAnyPillarExpanded;
    setExpandedPillars({
      compute: nextVal,
      longevity: nextVal,
      curation: nextVal,
      nutrition: nextVal,
    });
  };

  if (!intelligence) return null;

  const currentMonthData =
    intelligence.monthlyDeltas[selectedMonth] ||
    intelligence.monthlyDeltas[availableMonths[0]] ||
    Object.values(intelligence.monthlyDeltas)[0];
  const baselineMonthly = intelligence.baselineMonthlyAverage;
  const totalMonthsCount = intelligence.sortedMonths.length || 1;
  const archetype = intelligence.archetype || {};

  return (
    <section className="bg-[#0B180E]/95 backdrop-blur-2xl text-white rounded-[32px] sm:rounded-[36px] p-6 sm:p-8 lg:p-10 shadow-2xl border border-white/10 transition-all space-y-10 relative overflow-hidden my-12">
      {/* Background Subtle Gradient Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-lime-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* ========================================================
          1. HEADER & ARCHETYPE BANNER
      ======================================================== */}
      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-lime-400/10 text-lime-400 border border-lime-400/20">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono tracking-widest uppercase text-lime-400 font-bold">
                Behavioral Telemetry &middot; Persona Synthesis
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-white font-sans mt-0.5">
                How the World Sees You
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ScopeBadge scope="ADAPTIVE" />
            <div className="px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 flex items-center gap-2 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
              <span className="text-emerald-200/80">Intentionality Alignment:</span>
              <span className="font-bold text-lime-300">{intelligence.identityAlignmentScore}%</span>
            </div>
          </div>
        </div>

        {/* Primary Persona Hero Card */}
        <div className="p-6 sm:p-7 rounded-[28px] bg-gradient-to-r from-emerald-950/40 via-[#0D1A10] to-lime-950/20 border border-lime-400/20 shadow-xl relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/10 border border-lime-400/30 text-lime-400 text-xs font-mono font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{archetype.badge}</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {archetype.title}
              </h3>
              <p className="text-xs sm:text-sm text-emerald-200/80 leading-relaxed font-sans">
                {archetype.summary}
              </p>
            </div>

            {/* Dissonance & Lens Switcher */}
            <div className="bg-[#08120A] p-1.5 rounded-2xl border border-white/10 shrink-0 w-full sm:w-auto">
              <div className="text-[10px] font-mono text-emerald-200/50 px-2 py-1 uppercase tracking-wider">
                Compare Perspective Lenses:
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => setActivePerspective('both')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl transition cursor-pointer ${
                    activePerspective === 'both'
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'text-emerald-200/60 hover:text-white'
                  }`}
                >
                  Both Lenses
                </button>
                <button
                  onClick={() => setActivePerspective('external')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl transition cursor-pointer ${
                    activePerspective === 'external'
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'text-emerald-200/60 hover:text-white'
                  }`}
                >
                  External Facet
                </button>
                <button
                  onClick={() => setActivePerspective('internal')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl transition cursor-pointer ${
                    activePerspective === 'internal'
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'text-emerald-200/60 hover:text-white'
                  }`}
                >
                  Internal Driver
                </button>
              </div>
            </div>
          </div>

          {/* Perspective Comparison Card */}
          {(activePerspective === 'both' || activePerspective === 'external' || activePerspective === 'internal') && (
            <div className="mt-5 pt-5 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
              {(activePerspective === 'both' || activePerspective === 'external') && (
                <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono text-lime-400 text-[11px] font-semibold uppercase tracking-wider">
                    <Eye className="w-3.5 h-3.5" />
                    <span>The External Algorithmic Lens (How Merchants & Banks Profile You)</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    {archetype.externalLens}
                  </p>
                </div>
              )}

              {(activePerspective === 'both' || activePerspective === 'internal') && (
                <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono text-emerald-300 text-[11px] font-semibold uppercase tracking-wider">
                    <Scale className="w-3.5 h-3.5" />
                    <span>The Internal Intentionality Lens (What Your Choices Truly Mean)</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    {archetype.internalLens}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          2. THE 4 BEHAVIORAL PILLARS (GLANCEABLE TAGS & DROPDOWN)
      ======================================================== */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-lime-400" />
            <h4 className="text-lg font-semibold text-white tracking-tight">
              The 4 Pillars of Your Financial Identity
            </h4>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleAllPillars}
              className="text-xs font-mono text-emerald-300/80 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 transition cursor-pointer"
            >
              {isAnyPillarExpanded ? 'Collapse Details' : 'Expand Details'}
            </button>
            <span className="text-xs font-mono text-emerald-200/50 hidden sm:inline">Ground-truth telemetry</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {intelligence.pillars.map((pillar) => {
            const Icon =
              pillar.id === 'compute'
                ? Cpu
                : pillar.id === 'longevity'
                ? Heart
                : pillar.id === 'curation'
                ? Palette
                : Utensils;

            const isExpanded = !!expandedPillars[pillar.id];

            return (
              <div
                key={pillar.id}
                className="p-6 rounded-[28px] bg-[#0D1A10] border border-white/10 hover:border-lime-400/40 transition-all shadow-xl space-y-4 group"
              >
                {/* Top Row: Straightforward Tag (Glanceable) + Status Badge */}
                <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md text-[10.5px] font-mono font-bold uppercase tracking-wider bg-lime-400/15 text-lime-300 border border-lime-400/30">
                      {pillar.plainTag}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-200/50 hidden sm:inline">
                      {pillar.plainSubtext}
                    </span>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-[10.5px] font-mono font-medium bg-white/5 text-emerald-200/70 border border-white/10 shrink-0">
                    {pillar.badge}
                  </span>
                </div>

                {/* Second Row: Icon + Sophisticated Title */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 text-lime-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h5 className="font-semibold text-white text-base tracking-tight">{pillar.title}</h5>
                      <span className="text-xs font-mono text-emerald-200/60">{pillar.subtext}</span>
                    </div>
                  </div>

                  {/* Minimal Words Dropdown Toggle Button */}
                  <button
                    onClick={() => togglePillar(pillar.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-white/5 hover:bg-white/10 text-emerald-300 border border-white/10 transition cursor-pointer shrink-0"
                    title={isExpanded ? 'Collapse narrative' : 'Read detailed analysis'}
                  >
                    <span>{isExpanded ? 'Details ▴' : 'Details ▾'}</span>
                  </button>
                </div>

                {/* 1-Line Punchy Tagline */}
                <div className="text-xs font-medium text-emerald-300 font-mono">
                  &ldquo;{pillar.headline}&rdquo;
                </div>

                {/* 3 Quick-Glance Micro Stats */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-center font-mono">
                  {pillar.stats.map((s, idx) => (
                    <div key={idx} className="p-2 rounded-xl bg-white/[0.02] border border-white/5">
                      <div className="text-[10px] text-emerald-200/50 uppercase tracking-wider">{s.label}</div>
                      <div className="text-xs font-bold text-white mt-0.5">{s.value}</div>
                    </div>
                  ))}
                </div>

                {/* Dropdown Deep-Dive Philosophical Narrative (Expanded on demand) */}
                {isExpanded && (
                  <div className="pt-3 border-t border-white/10 text-xs text-slate-300 leading-relaxed font-sans bg-black/20 p-3.5 rounded-xl border border-white/5 space-y-2 animate-fadeIn">
                    <div className="text-[11px] font-mono text-lime-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Forensic Narrative Analysis</span>
                    </div>
                    <p>{pillar.narrative}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================
          3. MONTH-OVER-MONTH EVOLUTION & SPEND LINE CHART
      ======================================================== */}
      <div className="space-y-6 pt-4 border-t border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono tracking-widest uppercase text-lime-400 font-bold">
              Month-over-Month Forensic Trajectory
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
              Monthly Financial Evolution & Smart Guidance
            </h3>
            <p className="text-xs text-emerald-200/70 mt-1">
              Select any recent month or click points on the trajectory chart to inspect what climbed, what compressed, and core wins.
            </p>
          </div>

          {/* Month Selector Pills */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#08120A] p-1.5 rounded-2xl border border-white/10 self-start sm:self-auto font-mono text-xs">
            {availableMonths.map((m) => {
              const isSelected = selectedMonth === m;
              const shortLabel = m.replace('20', '');
              return (
                <button
                  key={m}
                  onClick={() => setSelectedMonth(m)}
                  className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                    isSelected
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'text-emerald-200/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* 22-Month Spend Line Chart with Average Line */}
        <SpendTrajectoryLineChart
          series={intelligence.monthlySpendSeries}
          baselineAvg={baselineMonthly}
          selectedMonth={selectedMonth}
          onSelectMonth={setSelectedMonth}
        />

        {/* Selected Month KPI Highlights Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
          <div className="p-4 rounded-2xl bg-[#0D1A10] border border-white/10">
            <span className="text-[11px] text-emerald-200/50 uppercase tracking-wider block">
              {selectedMonth} Total Outlay
            </span>
            <div className="text-2xl font-bold text-white mt-1">
              ${Number(currentMonthData.totalSpend).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-emerald-200/60 mt-1 block">
              Across {currentMonthData.txCount} verified charges
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#0D1A10] border border-white/10">
            <span className="text-[11px] text-emerald-200/50 uppercase tracking-wider block">
              MoM Trajectory (vs {currentMonthData.previousMonth || 'Prior'})
            </span>
            <div className="flex items-center gap-1.5 text-2xl font-bold mt-1">
              {currentMonthData.momDiff <= 0 ? (
                <span className="text-lime-400 flex items-center">
                  <ArrowDownRight className="w-5 h-5 mr-0.5" />
                  -${Math.abs(currentMonthData.momDiff).toFixed(0)} ({currentMonthData.momPct.toFixed(1)}%)
                </span>
              ) : (
                <span className="text-amber-400 flex items-center">
                  <ArrowUpRight className="w-5 h-5 mr-0.5" />
                  +${currentMonthData.momDiff.toFixed(0)} (+{currentMonthData.momPct.toFixed(1)}%)
                </span>
              )}
            </div>
            <span className="text-[11px] text-emerald-200/60 mt-1 block">
              {currentMonthData.momDiff <= 0 ? 'Disciplined compression' : 'Targeted capital expansion'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#0D1A10] border border-white/10">
            <span className="text-[11px] text-emerald-200/50 uppercase tracking-wider block">
              Vs {totalMonthsCount}-Month Baseline (${Math.round(baselineMonthly).toLocaleString('en-US')})
            </span>
            <div className="flex items-center gap-1.5 text-2xl font-bold mt-1">
              {currentMonthData.vsAvgDiff <= 0 ? (
                <span className="text-lime-400 flex items-center">
                  <ArrowDownRight className="w-5 h-5 mr-0.5" />
                  -${Math.abs(currentMonthData.vsAvgDiff).toFixed(0)} ({Math.abs(currentMonthData.vsAvgPct).toFixed(1)}%)
                </span>
              ) : (
                <span className="text-amber-400 flex items-center">
                  <ArrowUpRight className="w-5 h-5 mr-0.5" />
                  +${currentMonthData.vsAvgDiff.toFixed(0)} (+{currentMonthData.vsAvgPct.toFixed(1)}%)
                </span>
              )}
            </div>
            <span className="text-[11px] text-emerald-200/60 mt-1 block">
              {currentMonthData.vsAvgDiff <= 0 ? 'Below historical burn rate' : 'Above historical run-rate'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#0D1A10] border border-white/10">
            <span className="text-[11px] text-emerald-200/50 uppercase tracking-wider block">
              Discretionary Share
            </span>
            <div className="text-2xl font-bold text-white mt-1">
              {currentMonthData.discretionaryRatio.toFixed(1)}%
            </div>
            <span className="text-[11px] text-emerald-200/60 mt-1 block">
              Fixed essentials: {(100 - currentMonthData.discretionaryRatio).toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Detailed Category Surges vs Savings Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Surges (What Climbed) */}
          <div className="p-6 rounded-[28px] bg-[#0D1A10] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-400/10 text-amber-400">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h4 className="font-semibold text-white text-base">What Climbed in {selectedMonth}</h4>
              </div>
              <span className="text-xs font-mono text-amber-300">
                {currentMonthData.surges.length} categories expanded
              </span>
            </div>

            {currentMonthData.surges.length === 0 ? (
              <div className="py-8 text-center text-emerald-200/50 text-xs font-mono">
                No material category surges recorded this month &mdash; exceptional baseline stability!
              </div>
            ) : (
              <div className="space-y-2.5">
                {currentMonthData.surges.slice(0, 4).map((s, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between font-mono text-xs"
                  >
                    <span className="font-sans font-medium text-slate-200">{s.category}</span>
                    <div className="text-right">
                      <span className="font-bold text-amber-400">
                        +${s.diff.toFixed(0)}
                      </span>
                      <span className="text-[10px] text-emerald-200/50 ml-1.5">
                        (+{s.pct.toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Savings (What Compressed) */}
          <div className="p-6 rounded-[28px] bg-[#0D1A10] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-lime-400/10 text-lime-400">
                  <TrendingDown className="w-4 h-4" />
                </div>
                <h4 className="font-semibold text-white text-base">What Dropped in {selectedMonth}</h4>
              </div>
              <span className="text-xs font-mono text-lime-400">
                {currentMonthData.savings.length} categories compressed
              </span>
            </div>

            {currentMonthData.savings.length === 0 ? (
              <div className="py-8 text-center text-emerald-200/50 text-xs font-mono">
                Spending matched or slightly exceeded prior month across all categories.
              </div>
            ) : (
              <div className="space-y-2.5">
                {currentMonthData.savings.slice(0, 4).map((s, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between font-mono text-xs"
                  >
                    <span className="font-sans font-medium text-slate-200">{s.category}</span>
                    <div className="text-right">
                      <span className="font-bold text-lime-400">
                        -${Math.abs(s.diff).toFixed(0)}
                      </span>
                      <span className="text-[10px] text-emerald-200/50 ml-1.5">
                        ({s.pct.toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Wins & Areas to Watch */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs font-sans">
          {/* Wins (What You Did Exceptionally Well) */}
          <div className="p-6 rounded-[28px] bg-gradient-to-b from-lime-950/20 to-[#0D1A10] border border-lime-400/20 space-y-3.5">
            <div className="flex items-center gap-2 font-mono text-lime-400 text-xs font-semibold uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>What You Did Exceptionally Well in {selectedMonth}</span>
            </div>
            <div className="space-y-3">
              {currentMonthData.wins.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-lime-400/10 text-lime-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3" />
                  </div>
                  <div>
                    <span className="font-semibold text-white block">{w.title}</span>
                    <span className="text-emerald-200/70 leading-relaxed block mt-0.5">{w.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Focus Areas (Where You Can Keep an Eye) */}
          <div className="p-6 rounded-[28px] bg-gradient-to-b from-amber-950/20 to-[#0D1A10] border border-amber-400/20 space-y-3.5">
            <div className="flex items-center gap-2 font-mono text-amber-400 text-xs font-semibold uppercase tracking-wider">
              <Lightbulb className="w-4 h-4" />
              <span>Spending Vectors to Keep an Eye On</span>
            </div>
            <div className="space-y-3">
              {currentMonthData.focusAreas.length === 0 ? (
                <div className="text-emerald-200/60 leading-relaxed">
                  No anomalous spending alerts for this month. Your allocations are adhering tightly to your historical discipline baseline.
                </div>
              ) : (
                currentMonthData.focusAreas.map((f, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-amber-400/10 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                      <AlertIcon className="w-3 h-3" />
                    </div>
                    <div>
                      <span className="font-semibold text-white block">{f.title}</span>
                      <span className="text-emerald-200/70 leading-relaxed block mt-0.5">{f.desc}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          4. ACTIONABLE SAVINGS LEVERS & CASHFLOW OPTIMIZATION
      ======================================================== */}
      {(() => {
        const isMonthly = savingsHorizon === 'monthly';
        const activeLevers = isMonthly
          ? (currentMonthData?.savingsLevers || intelligence.annualFixedSavingsLevers.slice(0, 3))
          : (intelligence.annualFixedSavingsLevers || []);
        const activeSavingsTotal = isMonthly
          ? (currentMonthData?.monthlySavingsTotal || 991)
          : intelligence.totalAnnualSavingsPotential;

        return (
          <div className="space-y-6 pt-4 border-t border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono tracking-widest uppercase text-lime-400 font-bold">
                  Capital Efficiency &amp; Savings
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
                  Where You Can Save More
                </h3>
                <p className="text-xs text-emerald-200/70 mt-1 max-w-2xl font-sans">
                  {isMonthly
                    ? `Month-specific tactical optimizations derived from what actually leaked or surged in ${selectedMonth}. Target friction without lifestyle downgrade.`
                    : 'Structural lifestyle optimizations identified from recurring fixed obligations in your ledger. Eliminate friction and compound free cashflow.'}
                </p>
              </div>

              {/* Monthly Action Plan vs Annual Wealth Horizon Switcher */}
              <div className="flex items-center gap-1.5 bg-[#08120A] p-1.5 rounded-2xl border border-white/10 shrink-0 font-mono text-xs">
                <button
                  onClick={() => setSavingsHorizon('monthly')}
                  className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-medium ${
                    isMonthly
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'text-emerald-200/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Monthly Plan ({selectedMonth})
                </button>
                <button
                  onClick={() => setSavingsHorizon('annual')}
                  className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-medium ${
                    !isMonthly
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'text-emerald-200/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Annual Fixed Horizon (${intelligence.totalAnnualSavingsPotential.toLocaleString('en-US', { maximumFractionDigits: 0 })}/yr)
                </button>
              </div>
            </div>

            {/* Levers Grid: 3 cols for dynamic monthly, 4 cols for fixed annual */}
            <div className={`grid grid-cols-1 ${isMonthly ? 'md:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-4`}>
              {activeLevers.map((lever) => {
                const LeverIcon =
                  lever.icon === 'Tv' ? Tv :
                  lever.icon === 'Car' ? Car :
                  lever.icon === 'ShieldCheck' ? ShieldCheck :
                  lever.icon === 'CheckCheck' ? CheckCheck :
                  lever.icon === 'Palette' ? Palette :
                  lever.icon === 'Sparkles' ? Sparkles : Utensils;

                return (
                  <div
                    key={lever.id}
                    className="p-5 rounded-2xl bg-[#0D1A10] border border-white/10 hover:border-lime-400/30 transition shadow-lg space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-xl bg-lime-400/10 text-lime-400 flex items-center justify-center">
                          <LeverIcon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-mono font-bold text-lime-300">
                          {isMonthly ? `+$${Math.round(lever.monthlyImpact).toLocaleString('en-US')}/mo` : `+$${Math.round(lever.annualImpact).toLocaleString('en-US')}/yr`}
                        </span>
                      </div>

                      <h5 className="font-semibold text-white text-sm tracking-tight">{lever.title}</h5>

                      <div className="text-[11px] font-mono text-emerald-200/50">
                        {lever.currentSpend}
                      </div>

                      <div className="space-y-1.5 font-sans">
                        {isMonthly ? (
                          <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                            <span className="text-[10.5px] font-mono uppercase tracking-wider text-lime-400 font-bold block">
                              Monthly Action for {selectedMonth}:
                            </span>
                            <p className="text-xs text-slate-200 leading-relaxed">
                              {lever.monthlyAction || lever.tweak}
                            </p>
                          </div>
                        ) : (
                          <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                            <span className="text-[10.5px] font-mono uppercase tracking-wider text-lime-400 font-bold block">
                              Annual Strategy:
                            </span>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {lever.tweak}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs font-mono text-emerald-300 mt-2">
                      <span>{isMonthly ? 'Monthly Win:' : 'Projected Yield:'}</span>
                      <span className="font-bold text-lime-400">
                        {isMonthly ? (lever.monthlyRoi || `+$${lever.monthlyImpact.toFixed(0)}/mo cash`) : (lever.annualRoi || lever.roi)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Wealth Acceleration & Cashflow Boost Box */}
            <div className="p-6 rounded-[28px] bg-gradient-to-r from-emerald-950/60 via-[#0D1A10] to-[#08120A] border border-lime-400/30 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono text-lime-400 font-bold uppercase tracking-wider">
                  {isMonthly ? `Immediate Cashflow Recovery · ${selectedMonth}` : 'Long-Term Capital Optimization · Annual Fixed'}
                </span>
                <h4 className="text-xl font-bold text-white tracking-tight">
                  {isMonthly
                    ? `Boost ${selectedMonth} Free Cashflow by +$${Math.round(activeSavingsTotal).toLocaleString('en-US')}/month`
                    : `Liberate $${intelligence.totalAnnualSavingsPotential.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}/year into Cashflow`}
                </h4>
                <p className="text-xs text-emerald-200/70 max-w-xl font-sans">
                  {isMonthly
                    ? `Targeting these ${activeLevers.length} friction points identified in your ${selectedMonth} transactions keeps +$${Math.round(activeSavingsTotal).toLocaleString('en-US')} in liquid cashflow, ready to deploy into high-yield reserves, seed investments, or travel.`
                    : `Re-investing this friction-free delta into portfolio or seed capital at an 8% compounding yield produces approximately +$${Math.round(intelligence.threeYearCompoundWealth).toLocaleString('en-US')} in 3 years.`}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0 font-mono text-center">
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] text-emerald-200/50 uppercase block">
                    {isMonthly ? `${selectedMonth} Recovery` : 'Annual Delta'}
                  </span>
                  <span className="text-lg font-bold text-lime-400 block mt-0.5">
                    {isMonthly
                      ? `+$${Math.round(activeSavingsTotal).toLocaleString('en-US')}/mo`
                      : `+$${Math.round(intelligence.totalAnnualSavingsPotential).toLocaleString('en-US')}/yr`}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-lime-400/10 border border-lime-400/30">
                  <span className="text-[10px] text-lime-400 uppercase block">
                    {isMonthly ? 'Living Quality' : '3-Yr Portfolio Value'}
                  </span>
                  <span className="text-lg font-bold text-white block mt-0.5">
                    {isMonthly
                      ? '100% Retained'
                      : `+$${Math.round(intelligence.threeYearCompoundWealth).toLocaleString('en-US')}`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}

// ========================================================
// MULTI-MONTH SPEND TRAJECTORY LINE CHART COMPONENT
// ========================================================
function SpendTrajectoryLineChart({ series = [], baselineAvg = 0, selectedMonth, onSelectMonth }) {
  const [hoveredMonth, setHoveredMonth] = useState(null);

  if (!series || series.length === 0) return null;

  const padLeft = 60;
  const padRight = 35;
  const padTop = 32;
  const padBottom = 38;
  const totalWidth = 880;
  const totalHeight = 220;
  const chartWidth = totalWidth - padLeft - padRight;
  const chartHeight = totalHeight - padTop - padBottom;

  const totals = series.map((d) => Number(d.total) || 0);
  const dataMin = Math.min(...totals, baselineAvg || totals[0] || 0);
  const dataMax = Math.max(...totals, baselineAvg || totals[0] || 1000);
  const yMin = Math.max(0, Math.floor((dataMin * 0.75) / 500) * 500);
  const yMax = Math.max(yMin + 1000, Math.ceil((dataMax * 1.1) / 500) * 500);
  const yRange = yMax - yMin || 1;
  const gridTicks = [
    Math.round(yMin + yRange * 0.25),
    Math.round(yMin + yRange * 0.55),
    Math.round(yMin + yRange * 0.85),
  ];

  const getY = (val) => padTop + chartHeight - ((val - yMin) / yRange) * chartHeight;
  const getX = (idx) => (series.length <= 1 ? padLeft + chartWidth / 2 : padLeft + (idx / (series.length - 1)) * chartWidth);

  const points = series.map((d, i) => ({
    x: getX(i),
    y: getY(d.total),
    month: d.month,
    total: d.total,
    shortLabel: d.shortLabel,
    diffFromAvg: d.diffFromAvg,
  }));

  // Smooth Bezier Curve generator
  let linePath = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    linePath += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)},${(padTop + chartHeight).toFixed(1)} L ${points[0].x.toFixed(1)},${(padTop + chartHeight).toFixed(1)} Z`;
  const avgY = getY(baselineAvg);
  const roundedAvg = Math.round(baselineAvg).toLocaleString('en-US');
  const firstLabel = series[0]?.shortLabel || '';
  const lastLabel = series[series.length - 1]?.shortLabel || '';

  // Active or hovered point data
  const activePt = points.find((p) => p.month === (hoveredMonth || selectedMonth)) || points[points.length - 1];

  return (
    <div className="p-6 rounded-[28px] bg-[#0D1A10] border border-white/10 shadow-xl space-y-3 font-mono">
      {/* Chart Legend & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-lime-400" />
          <span className="font-semibold text-white tracking-wide">
            {series.length}-Month Spend Velocity Trajectory
          </span>
          <span className="text-[11px] text-emerald-200/50 hidden md:inline">
            ({firstLabel} &ndash; {lastLabel})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-lime-400 inline-block" />
            <span className="text-emerald-200/70">Monthly Spend</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-b border-dashed border-[#E5B869] inline-block" />
            <span className="text-[#E5B869] font-medium">{series.length}M Baseline Avg (${roundedAvg})</span>
          </div>

          <span className="text-emerald-200/40 hidden sm:inline">&bull; Click node to isolate</span>
        </div>
      </div>

      {/* SVG Container with Horizontal Scroll for Mobile */}
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${totalWidth} ${totalHeight}`}
          className="w-full h-auto min-w-[700px] select-none"
        >
          <defs>
            <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A3E635" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#A3E635" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines */}
          {gridTicks.map((gridVal) => {
            const gy = getY(gridVal);
            return (
              <g key={gridVal}>
                <line
                  x1={padLeft}
                  y1={gy}
                  x2={padLeft + chartWidth}
                  y2={gy}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 10}
                  y={gy + 3.5}
                  fill="rgba(255,255,255,0.3)"
                  fontSize="10"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  {gridVal >= 1000 ? `$${(gridVal / 1000).toFixed(gridVal % 1000 === 0 ? 0 : 1)}k` : `$${gridVal}`}
                </text>
              </g>
            );
          })}

          {/* Average Baseline Reference Line (Golden Dashed) */}
          <line
            x1={padLeft}
            y1={avgY}
            x2={padLeft + chartWidth}
            y2={avgY}
            stroke="#E5B869"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            opacity="0.9"
          />

          {/* Average Line Badge Label (Positioned on the Left Side to prevent overlap) */}
          <g transform={`translate(${padLeft + 12}, ${avgY})`}>
            <rect
              x="0"
              y="-18"
              width="196"
              height="18"
              rx="5"
              fill="#08120A"
              stroke="#E5B869"
              strokeWidth="1"
              opacity="0.95"
            />
            <text
              x="98"
              y="-5.5"
              fill="#E5B869"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="bold"
              textAnchor="middle"
            >
              {series.length}M Baseline Avg: ${roundedAvg}/mo
            </text>
          </g>

          {/* Area Fill Under Curve */}
          <path d={areaPath} fill="url(#spendGradient)" />

          {/* Spend Trajectory Curve Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#A3E635"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Month Data Nodes */}
          {points.map((p) => {
            const isSelected = selectedMonth === p.month;
            const isHovered = hoveredMonth === p.month;

            return (
              <g key={p.month} className="cursor-pointer">
                {/* Active / Hovered Indicator */}
                {isSelected && (
                  <>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="12"
                      fill="#A3E635"
                      fillOpacity="0.15"
                      className="animate-ping"
                    />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="8"
                      fill="#08120A"
                      stroke="#A3E635"
                      strokeWidth="2.5"
                    />
                    <circle cx={p.x} cy={p.y} r="3.5" fill="#A3E635" />
                  </>
                )}

                {!isSelected && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 5.5 : 3.5}
                    fill={p.total > baselineAvg ? '#E5B869' : '#A3E635'}
                    stroke="#08120A"
                    strokeWidth="1.5"
                    className="transition-all"
                  />
                )}

                {/* Big Transparent Hit Area */}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="16"
                  fill="transparent"
                  onClick={() => onSelectMonth(p.month)}
                  onMouseEnter={() => setHoveredMonth(p.month)}
                  onMouseLeave={() => setHoveredMonth(null)}
                />
              </g>
            );
          })}

          {/* Active Node Floating Tooltip Card */}
          {activePt && (
            <g
              transform={`translate(${Math.min(
                Math.max(activePt.x, 80),
                totalWidth - 90
              )}, ${Math.max(activePt.y - 28, 14)})`}
            >
              <rect
                x="-52"
                y="-14"
                width="104"
                height="22"
                rx="6"
                fill="#08120A"
                stroke="#A3E635"
                strokeWidth="1"
                filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))"
              />
              <text
                x="0"
                y="1.5"
                fill="#FFFFFF"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="bold"
                textAnchor="middle"
              >
                ${Math.round(activePt.total).toLocaleString()}
              </text>
            </g>
          )}

          {/* X-Axis Month Labels */}
          {points.map((p, idx) => {
            const isSelected = selectedMonth === p.month;
            // Show label every 2-3 months or if selected
            const shouldShow =
              idx === 0 ||
              idx === points.length - 1 ||
              idx % 3 === 0 ||
              isSelected;

            if (!shouldShow) return null;

            return (
              <text
                key={p.month}
                x={p.x}
                y={padTop + chartHeight + 20}
                fill={isSelected ? '#A3E635' : 'rgba(255,255,255,0.4)'}
                fontSize={isSelected ? '10.5' : '9.5'}
                fontWeight={isSelected ? 'bold' : 'normal'}
                fontFamily="monospace"
                textAnchor="middle"
                className="cursor-pointer hover:fill-white transition-colors"
                onClick={() => onSelectMonth(p.month)}
              >
                {p.shortLabel}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function AlertIcon(props) {
  return <Lightbulb {...props} />;
}
