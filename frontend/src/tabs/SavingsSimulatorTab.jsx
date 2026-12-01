import React, { useState } from 'react';
import { Card, Metric, Text, Title, Subtitle } from '../components/tremor/Card';
import { Badge } from '../components/tremor/Badge';
import { DonutChart } from '../components/tremor/DonutChart';
import { BarList } from '../components/tremor/BarList';
import TopographicOverlay from '../components/TopographicOverlay';
import {
  Scissors,
  DollarSign,
  TrendingDown,
  Sparkles,
  Sliders,
  Plane,
  ShoppingBag,
  Bike,
  Car,
  Wine,
  Gift,
  CheckCircle2,
  Award,
} from 'lucide-react';

import { computeCompoundProjection } from '../data/healthMetricsEngine';
import { ScopeBadge, IntentionCue } from '../components/ScopeBadge';
import { AreaChart } from '../components/tremor/AreaChart';
import { MaslowPyramidTab } from './MaslowPyramidTab';
import HowTheWorldSeesYouSection from '../components/HowTheWorldSeesYouSection';
import { PluginCardSlot } from '../components/PluginCardSlot';
import { ChevronDown, ChevronRight } from 'lucide-react';

export function SavingsSimulatorTab({
  data,
  fullHorizonMonths = [],
  hourlyRate = null,
  safetyCushion = null,
  effectiveTransactions = [],
  activeMonth,
  isDemo = false,
  personaIntelligence = null,
  pluginRuns = [],
  showLongHorizon = true,
}) {
  const [showMaslowDetail, setShowMaslowDetail] = useState(false);
  const [showIdentityDetail, setShowIdentityDetail] = useState(false);
  const summary = data?.summary || {};
  const activeTxs = data?.activeTransactions || data?.allTransactions || [];
  const discTotal = summary.discretionaryTotal ?? 0;
  const discPct = summary.discretionaryPct ?? 0;
  const monthsCount = Math.max(1, summary.monthsCount || 1);
  const fullHorizonAvgMonthly =
    fullHorizonMonths.length > 0
      ? fullHorizonMonths.reduce((s, m) => s + (Number(m.total) || 0), 0) / fullHorizonMonths.length
      : summary.avgMonthlySpend || 0;
  const [annualReturnPct, setAnnualReturnPct] = useState(7);

  // Filter discretionary transactions dynamically for active horizon
  const discretionaryTxs = activeTxs
    .filter((t) => t.isDiscretionary)
    .sort((a, b) => b.amount - a.amount);

  // Group by category dynamically from active discretionary transactions
  const catSums = {};
  discretionaryTxs.forEach((t) => {
    const c = t.category || 'Other';
    catSums[c] = (catSums[c] || 0) + (Number(t.amount) || 0);
  });

  const takeoutAmt = catSums['Takeouts'] || 0;
  const rideAmt = catSums['Local Travel - Private'] || 0;
  const looksAmt = (catSums['On the looks'] || 0) + (catSums['Shopping'] || 0);
  const vacationAmt = catSums['Vacation'] || 0;

  // Monthly baselines dynamically derived
  const monthlyDiscBurn = discTotal / monthsCount;
  const monthlyTakeout = takeoutAmt / monthsCount;
  const monthlyPrivateRide = rideAmt / monthsCount;
  const monthlyShoppingLooks = looksAmt / monthsCount;
  const monthlyVacation = vacationAmt / monthsCount;

  // Sliders state
  const [takeoutCut, setTakeoutCut] = useState(30); // percentage
  const [rideCut, setRideCut] = useState(40); // percentage
  const [shoppingCut, setShoppingCut] = useState(25); // percentage
  const [vacationCut, setVacationCut] = useState(15); // percentage

  // Savings calculations
  const takeoutSavingMo = monthlyTakeout * (takeoutCut / 100);
  const rideSavingMo = monthlyPrivateRide * (rideCut / 100);
  const shoppingSavingMo = monthlyShoppingLooks * (shoppingCut / 100);
  const vacationSavingMo = monthlyVacation * (vacationCut / 100);

  const totalMonthlySavings = takeoutSavingMo + rideSavingMo + shoppingSavingMo + vacationSavingMo;
  const totalAnnualSavings = totalMonthlySavings * 12;

  // Group by category with dynamic values and luxury palette
  const discCategories = [
    { name: 'Vacation & Travel (Vacation)', amount: Math.round(vacationAmt), monthly: Math.round(vacationAmt / monthsCount), pct: discTotal > 0 ? ((vacationAmt / discTotal) * 100).toFixed(1) : '0.0', icon: Plane, color: '#A3E635' },
    { name: 'Runway Apparel & Looks (Looks)', amount: Math.round(catSums['On the looks'] || 0), monthly: Math.round((catSums['On the looks'] || 0) / monthsCount), pct: discTotal > 0 ? (((catSums['On the looks'] || 0) / discTotal) * 100).toFixed(1) : '0.0', icon: ShoppingBag, color: '#E07A5F' },
    { name: 'Delivery & Takeouts (Takeouts)', amount: Math.round(takeoutAmt), monthly: Math.round(takeoutAmt / monthsCount), pct: discTotal > 0 ? ((takeoutAmt / discTotal) * 100).toFixed(1) : '0.0', icon: Bike, color: '#E5B869' },
    { name: 'Curated Retail (Shopping)', amount: Math.round(catSums['Shopping'] || 0), monthly: Math.round((catSums['Shopping'] || 0) / monthsCount), pct: discTotal > 0 ? (((catSums['Shopping'] || 0) / discTotal) * 100).toFixed(1) : '0.0', icon: ShoppingBag, color: '#10B981' },
    { name: 'Private Rides Lyft/Uber (Rides)', amount: Math.round(rideAmt), monthly: Math.round(rideAmt / monthsCount), pct: discTotal > 0 ? ((rideAmt / discTotal) * 100).toFixed(1) : '0.0', icon: Car, color: '#A3E635' },
    { name: 'Social Evenings & Bars (Going Out)', amount: Math.round(catSums['Dining out'] || 0), monthly: Math.round((catSums['Dining out'] || 0) / monthsCount), pct: discTotal > 0 ? (((catSums['Dining out'] || 0) / discTotal) * 100).toFixed(1) : '0.0', icon: Wine, color: '#10B981' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero: What This Turns Into (Upgraded Wave 3) */}
      {showLongHorizon && (() => {
        const proj = computeCompoundProjection(totalMonthlySavings, {
          annualRate: annualReturnPct / 100,
          hourlyRate: hourlyRate || 75,
        });
        const hoursPerMonth = Math.round((proj.hoursOfLifeSavedPerYear || 0) / 12);
        const cushionMonthsSaved =
          safetyCushion && safetyCushion.monthlyEssentialBurn > 0 && totalMonthlySavings > 0
            ? Math.max(
                1,
                Math.round(
                  (safetyCushion.nextTargetAmount || safetyCushion.monthlyEssentialBurn * 3) /
                    Math.max(1, totalMonthlySavings * 2)
                )
              )
            : 3;

        return (
          <Card showContour={false} className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white tracking-tight">What This Turns Into</h3>
                <p className="text-xs text-emerald-200/75 font-mono mt-0.5">
                  Your 10-year ripple &middot; <span className="whitespace-nowrap">+${proj.year10.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span> potential from small everyday tweaks
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30 whitespace-nowrap flex-shrink-0">
                UPGRADED &middot; WAVE 3
              </span>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-100/80 leading-relaxed flex items-start gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime-400 flex-shrink-0 mt-0.5 whitespace-nowrap">
                INTENTION
              </span>
              <span>
                How to read this: Skip the spreadsheet math—slide a few everyday tweaks to see how fast they move your big goals.
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {/* Left: Quick Sliders + Result Summary */}
              <div className="lg:col-span-6 p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">Cut Delivery Apps</span>
                    <span className="font-mono font-bold text-emerald-300 whitespace-nowrap flex-shrink-0 tabular-nums">
                      -{takeoutCut}% (${Math.round(takeoutSavingMo)}/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="70"
                    step="5"
                    value={takeoutCut}
                    onChange={(e) => setTakeoutCut(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">Trim Rideshares</span>
                    <span className="font-mono font-bold text-emerald-300 whitespace-nowrap flex-shrink-0 tabular-nums">
                      -{rideCut}% (${Math.round(rideSavingMo)}/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="80"
                    step="5"
                    value={rideCut}
                    onChange={(e) => setRideCut(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
                  />
                </div>

                <div className="pt-2 border-t border-white/10 text-xs font-mono text-emerald-100/90 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span>Result:</span>
                  <strong className="text-emerald-300 whitespace-nowrap">
                    3-mo cushion {cushionMonthsSaved} mos sooner
                  </strong>
                  <span className="whitespace-nowrap">&middot; &#8776; {hoursPerMonth} hrs/mo work saved</span>
                </div>
              </div>

              {/* Right: 1Y/5Y/10Y Ripple Curve */}
              <div className="lg:col-span-6 p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono tabular-nums">
                  <div className="flex items-center gap-2 text-emerald-200/70">
                    <span className="whitespace-nowrap">
                      1Y: <strong className="text-white">${proj.year1.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong>
                    </span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="whitespace-nowrap">
                      5Y: <strong className="text-emerald-300">${proj.year5.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong>
                    </span>
                  </div>
                  <span className="text-emerald-300 font-bold whitespace-nowrap">
                    +${proj.year10.toLocaleString('en-US', { maximumFractionDigits: 0 })} (10Y)
                  </span>
                </div>
                <AreaChart
                  data={proj.series}
                  index="label"
                  categories={['compounded', 'principalOnly']}
                  categoryLabels={{ compounded: `${annualReturnPct}% Compounded`, principalOnly: 'Cash Saved Only' }}
                  colors={['#4ADE80', '#64748B']}
                  height={145}
                />
              </div>
            </div>
          </Card>
        );
      })()}

      {/* Bottom 2-Column Row: Life Balance (Maslow) + Your Money Identity (4 Pillars) */}
      {(() => {
        const rawPyramid = data?.maslowPyramid;
        const pyramid = Array.isArray(rawPyramid)
          ? rawPyramid
          : rawPyramid && typeof rawPyramid === 'object'
          ? Object.values(rawPyramid).filter((v) => v && typeof v === 'object')
          : [];
        const l12 = pyramid.filter((p) => p.level <= 2).reduce((s, p) => s + (Number(p.pct) || 0), 0);
        const l35 = Math.max(0, 100 - Math.round(l12));
        const topStratum = [...pyramid].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))[0];
        const food = data?.foodBreakdown || {};
        const pillars = Array.isArray(personaIntelligence?.pillars) ? personaIntelligence.pillars : [];

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {/* Left: Life Balance (Survival vs. Flourishing) */}
              <Card showContour={false} className="p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight">
                        Life Balance (Survival vs. Flourishing)
                      </h3>
                      <p className="text-xs text-emerald-200/70 mt-0.5">
                        5-tier geological stratum breakdown
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-emerald-200 border border-white/15 whitespace-nowrap flex-shrink-0">
                      MASLOW STRATUM
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] sm:text-[11px] text-emerald-200/65 whitespace-nowrap truncate">Survival (L1–L2)</div>
                      <div className="text-xl sm:text-2xl font-black font-mono text-white mt-0.5 tabular-nums">
                        {Math.round(l12)}%
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] sm:text-[11px] text-emerald-200/65 whitespace-nowrap truncate">Flourish (L3–L5)</div>
                      <div className="text-xl sm:text-2xl font-black font-mono text-emerald-300 mt-0.5 tabular-nums">
                        {l35}%
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] sm:text-[11px] text-emerald-200/65 whitespace-nowrap truncate">Top Stratum</div>
                      <div className="text-base sm:text-lg font-bold text-sky-400 mt-1 truncate">
                        {topStratum?.name?.split(' ')[0] || 'Experiences'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowMaslowDetail((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-mono text-lime-400 hover:underline cursor-pointer"
                  >
                    <span>{showMaslowDetail ? 'Hide 5-Tier Stratum' : 'Explore 5-Tier Stratum'}</span>
                    {showMaslowDetail ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </Card>

              {/* Right: Your Money Identity (4 Pillars) */}
              <Card showContour={false} className="p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight">
                        Your Money Identity (4 Pillars)
                      </h3>
                      <p className="text-xs text-emerald-200/70 mt-0.5">
                        Relocated from global footer to keep other pages clutter-free
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-emerald-200 border border-white/15 whitespace-nowrap flex-shrink-0">
                      IDENTITY
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {pillars.length > 0 ? (
                      pillars.slice(0, 4).map((p) => (
                        <div key={p.id || p.title} className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                          <div className="text-[11px] text-emerald-200/65 truncate">{p.title}</div>
                          <div className="text-sm sm:text-base font-bold font-mono text-white mt-0.5 truncate">
                            {p.metric || (p.monthlyAvg ? `$${Math.round(p.monthlyAvg)}/mo` : p.badge || 'Active')}
                          </div>
                        </div>
                      ))
                    ) : (
                      <>
                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                          <div className="text-[11px] text-emerald-200/65">Compute &amp; AI</div>
                          <div className="text-sm font-bold font-mono text-white mt-0.5">
                            ${Math.round((catSums['AI + Tech'] || 0) / monthsCount)}/mo
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                          <div className="text-[11px] text-emerald-200/65">Longevity</div>
                          <div className="text-sm font-bold font-mono text-white mt-0.5">
                            ${Math.round(((catSums['Health'] || 0) + (catSums['Medical'] || 0)) / monthsCount)}/mo
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                          <div className="text-[11px] text-emerald-200/65">Curation</div>
                          <div className="text-sm font-bold font-mono text-white mt-0.5">
                            ${Math.round(((catSums['Shopping'] || 0) + (catSums['On the looks'] || 0)) / monthsCount)}/mo
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                          <div className="text-[11px] text-emerald-200/65">Nutrition</div>
                          <div className="text-sm font-bold font-mono text-white mt-0.5">
                            {Math.round(food.groceriesPct ?? 0)}% Home
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowIdentityDetail((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-mono text-lime-400 hover:underline cursor-pointer"
                  >
                    <span>{showIdentityDetail ? 'Hide Identity Breakdown' : 'Open Full Identity Breakdown'}</span>
                    {showIdentityDetail ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </Card>
            </div>

            {showMaslowDetail && (
              <div className="pt-2">
                <MaslowPyramidTab data={data} />
              </div>
            )}

            {showIdentityDetail && (
              <div className="pt-2">
                <HowTheWorldSeesYouSection
                  allTransactions={effectiveTransactions}
                  activeTransactions={activeTxs}
                  activeMonth={activeMonth}
                  isDemo={isDemo}
                />
              </div>
            )}
          </div>
        );
      })()}

      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Scissors className="w-6 h-6 text-amber-400" />
            Discretionary Spend Audit &amp; Savings Simulator
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200/70 mt-1">
            Which lifestyle outlays are elastic? How can subtle adjustments generate compounding annual savings while maintaining elite lifestyle quality?
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-2 rounded-xl text-xs font-mono self-start sm:self-auto flex-wrap">
          <span className="text-emerald-200/60 whitespace-nowrap">Total Discretionary Pool:</span>
          <span className="text-amber-400 font-bold whitespace-nowrap">${discTotal.toLocaleString()}</span>
          <span className="text-emerald-200/40 whitespace-nowrap">({discPct}%)</span>
        </div>
      </div>

      {/* Discretionary Category Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {discCategories.slice(0, 3).map((cat) => (
          <Card key={cat.name} decoration="top" decorationColor="amber" showContour={true} className="p-5 sm:p-6 lg:p-7">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-mono uppercase tracking-wider text-emerald-200/80 flex items-center gap-1.5 min-w-0 truncate">
                <cat.icon className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span className="truncate">{cat.name}</span>
              </span>
              <Badge color="amber" size="xs" className="flex-shrink-0 whitespace-nowrap">{cat.pct}%</Badge>
            </div>
            <Metric className="mt-2 text-white">
              ${cat.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </Metric>
            <Subtitle>
              Est. ${cat.monthly}/mo &bull; High optimization flexibility
            </Subtitle>
          </Card>
        ))}
      </div>

      {/* Interactive Savings Simulator Box */}
      <Card showContour={true} className="border-lime-500/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-lime-400 flex-shrink-0" />
              <Title>Interactive Savings Simulator: Drag sliders to model annual liquidity yield</Title>
            </div>
            <Subtitle>
              Fine-tune discretionary consumption frequencies without sacrificing core life satisfaction
            </Subtitle>
          </div>

          <Badge color="lime" size="md" className="whitespace-nowrap flex-shrink-0 self-start md:self-auto">
            <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
            Live Simulation Active
          </Badge>
        </div>

        {/* 4 Interactive Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-6">
          {/* Slider 1: Takeouts */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-start justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5 min-w-0">
                <Bike className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>Takeout &amp; Delivery Optimization (More Home Cooking)</span>
              </span>
              <span className="font-mono text-lime-400 font-bold whitespace-nowrap flex-shrink-0 tabular-nums">
                -${takeoutSavingMo.toFixed(0)}/mo
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="70"
              step="5"
              value={takeoutCut}
              onChange={(e) => setTakeoutCut(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
            />
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-emerald-200/60 font-mono">
              <span className="whitespace-nowrap">Reduce {takeoutCut}%</span>
              <span className="whitespace-nowrap">Baseline: ${monthlyTakeout.toFixed(0)}/mo</span>
              <span className="text-lime-400 font-semibold whitespace-nowrap">Save ${(takeoutSavingMo * 12).toFixed(0)}/yr</span>
            </div>
          </div>

          {/* Slider 2: Private Rides */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-start justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5 min-w-0">
                <Car className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Private Rides (Lyft/Uber to Public Transit Conversion)</span>
              </span>
              <span className="font-mono text-lime-400 font-bold whitespace-nowrap flex-shrink-0 tabular-nums">
                -${rideSavingMo.toFixed(0)}/mo
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="80"
              step="5"
              value={rideCut}
              onChange={(e) => setRideCut(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
            />
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-emerald-200/60 font-mono">
              <span className="whitespace-nowrap">Reduce {rideCut}%</span>
              <span className="whitespace-nowrap">Baseline: ${monthlyPrivateRide.toFixed(0)}/mo</span>
              <span className="text-lime-400 font-semibold whitespace-nowrap">Save ${(rideSavingMo * 12).toFixed(0)}/yr</span>
            </div>
          </div>

          {/* Slider 3: Fashion & Looks */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-start justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5 min-w-0">
                <ShoppingBag className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>Runway Fashion &amp; Retail Budget Cap</span>
              </span>
              <span className="font-mono text-lime-400 font-bold whitespace-nowrap flex-shrink-0 tabular-nums">
                -${shoppingSavingMo.toFixed(0)}/mo
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="5"
              value={shoppingCut}
              onChange={(e) => setShoppingCut(Number(e.target.value))}
              className="w-full accent-rose-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
            />
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-emerald-200/60 font-mono">
              <span className="whitespace-nowrap">Reduce {shoppingCut}%</span>
              <span className="whitespace-nowrap">Baseline: ${monthlyShoppingLooks.toFixed(0)}/mo</span>
              <span className="text-lime-400 font-semibold whitespace-nowrap">Save ${(shoppingSavingMo * 12).toFixed(0)}/yr</span>
            </div>
          </div>

          {/* Slider 4: Vacations */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-start justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5 min-w-0">
                <Plane className="w-4 h-4 text-lime-400 flex-shrink-0" />
                <span>Vacation Early-Bird Booking &amp; Travel Optimization</span>
              </span>
              <span className="font-mono text-lime-400 font-bold whitespace-nowrap flex-shrink-0 tabular-nums">
                -${vacationSavingMo.toFixed(0)}/mo
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              step="5"
              value={vacationCut}
              onChange={(e) => setVacationCut(Number(e.target.value))}
              className="w-full accent-lime-400 cursor-pointer h-1.5 bg-white/10 rounded-lg"
            />
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-emerald-200/60 font-mono">
              <span className="whitespace-nowrap">Optimize {vacationCut}%</span>
              <span className="whitespace-nowrap">Baseline: ${monthlyVacation.toFixed(0)}/mo</span>
              <span className="text-lime-400 font-semibold whitespace-nowrap">Save ${(vacationSavingMo * 12).toFixed(0)}/yr</span>
            </div>
          </div>
        </div>

        {/* Big Savings Result Card + Wave 3: What This Turns Into (1Y/5Y/10Y) */}
        <div className="mt-6 p-4 sm:p-6 rounded-2xl bg-[#08120A]/90 border border-lime-400/30 relative overflow-hidden space-y-5 sm:space-y-6 shadow-2xl">
          <TopographicOverlay className="opacity-15" />
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Award className="w-5 h-5 text-lime-400 flex-shrink-0" />
                <span className="text-xs font-semibold uppercase tracking-wider text-lime-400 font-mono whitespace-nowrap">
                  What This Turns Into
                </span>
                <ScopeBadge scope="FILTERED PERIOD" />
              </div>
              <div className="text-3xl sm:text-4xl font-black text-white font-mono mt-1">
                +${totalAnnualSavings.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                <span className="text-sm font-normal text-emerald-200/60 font-sans"> / yr freed</span>
              </div>
              <p className="text-xs text-emerald-200/70 mt-1">
                Frees up <strong className="text-lime-400 font-mono font-bold">+${totalMonthlySavings.toFixed(0)}/mo</strong>
                {monthsCount === 1 && fullHorizonAvgMonthly > 0 && (
                  <span className="ml-2 text-emerald-200/60 font-mono">
                    (Selected month vs full-horizon avg ${Math.round(fullHorizonAvgMonthly).toLocaleString()}/mo)
                  </span>
                )}
              </p>
            </div>

            {(() => {
              const proj = computeCompoundProjection(totalMonthlySavings, {
                annualRate: annualReturnPct / 100,
                hourlyRate,
              });
              return (
                <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full md:w-auto">
                  <div className="p-2.5 sm:p-3 rounded-xl bg-white/5 border border-white/10 min-w-0">
                    <div className="text-[10px] font-mono uppercase text-emerald-200/60 whitespace-nowrap">1 Year</div>
                    <div className="text-sm sm:text-base font-bold font-mono text-white mt-0.5 tabular-nums whitespace-nowrap">
                      ${proj.year1.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-white/5 border border-white/10 min-w-0">
                    <div className="text-[10px] font-mono uppercase text-emerald-200/60 whitespace-nowrap">5 Years</div>
                    <div className="text-sm sm:text-base font-bold font-mono text-emerald-300 mt-0.5 tabular-nums whitespace-nowrap">
                      ${proj.year5.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-lime-400/10 border border-lime-400/30 min-w-0">
                    <div className="text-[10px] font-mono uppercase text-lime-300 whitespace-nowrap">10 Years</div>
                    <div className="text-sm sm:text-base font-bold font-mono text-lime-400 mt-0.5 tabular-nums whitespace-nowrap">
                      ${proj.year10.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {(() => {
            const proj = computeCompoundProjection(totalMonthlySavings, {
              annualRate: annualReturnPct / 100,
              hourlyRate,
            });
            return (
              <div className="relative z-10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-mono">
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <span className="text-emerald-200/75 whitespace-nowrap">
                      Assumed annual return: <strong className="text-lime-400">{annualReturnPct}%</strong>
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="1"
                      value={annualReturnPct}
                      onChange={(e) => setAnnualReturnPct(Number(e.target.value))}
                      className="w-28 sm:w-40 accent-lime-400 cursor-pointer"
                    />
                  </div>
                  {proj.hoursOfLifeSavedPerYear !== null && (
                    <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-lime-300 whitespace-nowrap self-start sm:self-auto">
                      ~{proj.hoursOfLifeSavedPerYear} hours of life reclaimed / yr
                    </span>
                  )}
                </div>

                <AreaChart
                  data={proj.series}
                  index="label"
                  categories={['compounded', 'principalOnly']}
                  categoryLabels={{ compounded: `${annualReturnPct}% Compounded`, principalOnly: 'Cash Saved Only' }}
                  colors={['#A3E635', '#38BDF8']}
                  height={180}
                />

                <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 text-[11px] font-mono py-0.5">
                  {proj.milestones.map((ms) => (
                    <span key={ms.target} className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-emerald-100 whitespace-nowrap flex-shrink-0">
                      ${(ms.target / 1000).toFixed(0)}k: {ms.years !== null ? `~${ms.years} yrs` : '—'}
                    </span>
                  ))}
                </div>
                <IntentionCue text="Turns small monthly tweaks into 1Y, 5Y, and 10Y compounded outcomes so trade-offs feel concrete." />
              </div>
            );
          })()}
        </div>
      </Card>

      {/* Discretionary High-Ticket Examples Table */}
      <Card showContour={true}>
        <div className="flex items-start sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="min-w-0">
            <Title>Discretionary Spend Audit &amp; Optimization Candidates</Title>
            <Subtitle>Representative high-elasticity outlays serving as primary optimization vectors</Subtitle>
          </div>
          <Badge color="amber" className="whitespace-nowrap flex-shrink-0">Top 8 Elastic Spends</Badge>
        </div>

        <div className="mt-4 overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-white/10 text-emerald-200/60 font-mono uppercase">
                <th className="pb-3 pl-2">Merchant / Expense Item</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Optimization Recommendation</th>
                <th className="pb-3 text-right pr-2">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {discretionaryTxs.slice(0, 8).map((t, idx) => (
                <tr key={t.id || idx} className="hover:bg-white/[0.06] transition-colors">
                  <td className="py-2.5 pl-2 font-medium text-slate-100 max-w-[240px] truncate">
                    {t.payee}
                  </td>
                  <td className="py-2.5 font-mono text-emerald-200/60">{t.date}</td>
                  <td className="py-2.5">
                    <Badge color="amber" size="xs">{t.category}</Badge>
                  </td>
                  <td className="py-2.5 text-emerald-200/80 text-[11px]">
                    {t.category === 'Vacation'
                      ? 'Book lodging and coordinated flights 45–60 days in advance'
                      : t.category === 'On the looks'
                      ? 'Establish a quarterly wardrobe expenditure ceiling'
                      : t.category.includes('Travel')
                      ? 'Substitute public transit or walking for short daytime commutes'
                      : 'Occasional experiential reward; moderate per-item cap'}
                  </td>
                  <td className="py-2.5 text-right pr-2 font-mono font-bold text-lime-400">
                    ${Number(t.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PluginCardSlot pluginRuns={pluginRuns} />
    </div>
  );
}