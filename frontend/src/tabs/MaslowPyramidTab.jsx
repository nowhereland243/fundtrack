import React, { useState } from 'react';
import { Card, Metric, Text, Title, Subtitle } from '../components/tremor/Card';
import { Badge } from '../components/tremor/Badge';
import {
  Compass,
  Heart,
  Shield,
  Coffee,
  Sparkles,
  Zap,
  TrendingUp,
  CheckCircle,
  Layers,
  ArrowDown,
} from 'lucide-react';
import TopographicOverlay from '../components/TopographicOverlay';

export function MaslowPyramidTab({ data }) {
  const pyramid = Array.isArray(data?.maslowPyramid) ? data.maslowPyramid : [];
  const allTxs = data?.activeTransactions || data?.allTransactions || [];

  const [activeLevel, setActiveLevel] = useState(5); // default to Level 5 Self-actualization

  // Geological stratum mapping inspired by geological bedrock strata ("digs beneath the surface")
  const stratumConfig = {
    5: {
      depth: "SURFACE STRATUM · 0m",
      title: "Self-Actualization & Creative Ambition",
      themeColor: "#A3E635",
      border: "border-lime-400/50",
      bg: "bg-lime-400/10",
      barBg: "bg-lime-400",
      text: "text-lime-400",
      icon: Zap,
    },
    4: {
      depth: "UPPER STRATUM · -1,200m",
      title: "Esteem, Prestige & Mastery",
      themeColor: "#34D399",
      border: "border-emerald-400/50",
      bg: "bg-emerald-400/10",
      barBg: "bg-emerald-400",
      text: "text-emerald-300",
      icon: Sparkles,
    },
    3: {
      depth: "MESO STRATUM · -2,500m",
      title: "Social Connection & Belonging",
      themeColor: "#E07A5F",
      border: "border-rose-400/50",
      bg: "bg-rose-400/10",
      barBg: "bg-rose-400",
      text: "text-rose-300",
      icon: Heart,
    },
    2: {
      depth: "DEEP STRATUM · -3,800m",
      title: "Safety, Security & Resiliency",
      themeColor: "#E5B869",
      border: "border-amber-400/50",
      bg: "bg-amber-400/10",
      barBg: "bg-amber-400",
      text: "text-amber-300",
      icon: Shield,
    },
    1: {
      depth: "BEDROCK FOUNDATION · -5,000m",
      title: "Physiological Baseline Survival",
      themeColor: "#94A3B8",
      border: "border-slate-400/50",
      bg: "bg-slate-400/10",
      barBg: "bg-slate-400",
      text: "text-slate-300",
      icon: Coffee,
    },
  };

  const activeTierData = pyramid.find((p) => p.level === activeLevel) || {
    level: activeLevel,
    title: stratumConfig[activeLevel]?.title || 'Stratum Detail',
    amount: 0,
    pct: 0,
    desc: 'No recorded outlays in this tier for the selected timeframe.',
    categories: [],
  };
  const activeTxs = allTxs
    .filter((t) => t.maslowLevel === activeLevel)
    .sort((a, b) => b.amount - a.amount);

  // High-level philosophical ratio
  const l1 = pyramid.find((p) => p.level === 1)?.amount ?? 0;
  const l2 = pyramid.find((p) => p.level === 2)?.amount ?? 0;
  const l3 = pyramid.find((p) => p.level === 3)?.amount ?? 0;
  const l4 = pyramid.find((p) => p.level === 4)?.amount ?? 0;
  const l5 = pyramid.find((p) => p.level === 5)?.amount ?? 0;

  const survivalTotal = l1 + l2;
  const flourishingTotal = l3 + l4 + l5;
  const total = survivalTotal + flourishingTotal || (data?.summary?.totalSpend ?? 0);
  const survivalPct = total > 0 ? ((survivalTotal / total) * 100).toFixed(1) : '0.0';
  const flourishingPct = total > 0 ? ((flourishingTotal / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0D1A10]/90 border border-white/10 p-5 rounded-[24px] backdrop-blur-xl">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-lime-400" />
            <span>Geological Stratum Forensics: Hierarchy of Spending Needs</span>
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200/70 mt-1">
            Bedrock Spending Architecture &bull; Mapping living expenditures across 5 psychological bedrock tiers.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-[#08120A] border border-white/15 px-4 py-2 rounded-2xl text-xs font-mono">
          <span className="text-emerald-200/60">Survival Baseline vs Flourishing:</span>
          <span className="font-bold text-emerald-400">{survivalPct}%</span>
          <span className="text-white/40">&bull;</span>
          <span className="font-bold text-lime-400">{flourishingPct}%</span>
        </div>
      </div>

      {/* Visual Geological Stratum & Tier Explanations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Geological Stratum Stack (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1 text-xs text-emerald-200/60 font-mono uppercase tracking-wider">
            <span>Click layer to inspect subterranean transactions</span>
            <span>Stratum Depth</span>
          </div>

          {/* Render in reverse order: Level 5 at top, Level 1 at bottom */}
          {[...pyramid].sort((a, b) => b.level - a.level).map((tier) => {
            const conf = stratumConfig[tier.level] || stratumConfig[1];
            const isSelected = activeLevel === tier.level;
            const Icon = conf.icon;

            // Width percentage for inverted geological excavation look
            const widths = {
              5: 'w-full sm:w-[72%]',
              4: 'w-full sm:w-[79%]',
              3: 'w-full sm:w-[86%]',
              2: 'w-full sm:w-[93%]',
              1: 'w-full'
            };

            return (
              <div
                key={tier.level}
                onClick={() => setActiveLevel(tier.level)}
                className={`relative mx-auto ${widths[tier.level]} p-5 rounded-2xl border transition-all duration-200 cursor-pointer overflow-hidden group ${
                  isSelected
                    ? 'border-lime-400 bg-[#162816] shadow-2xl ring-1 ring-lime-400/40 scale-[1.01]'
                    : 'border-white/10 bg-[#0D1A10]/80 hover:bg-[#0D1A10] hover:border-white/20'
                }`}
              >
                <TopographicOverlay className={isSelected ? "opacity-35" : "opacity-15"} variant="stratum" />

                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className={`p-2 rounded-xl ${isSelected ? 'bg-lime-400 text-neutral-950 font-bold' : `${conf.bg} ${conf.text}`} border border-white/10`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="text-[10px] font-mono tracking-widest text-emerald-300/70 uppercase">
                        {conf.depth}
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
                        {tier.title}
                      </h4>
                      <p className="text-xs text-emerald-200/60 truncate mt-0.5">{tier.sub}</p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 font-mono">
                    <span className="text-base sm:text-lg font-black text-white block tracking-tight">
                      ${Number(tier.amount).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </span>
                    <span className={`text-xs font-bold ${isSelected ? 'text-lime-300' : conf.text}`}>
                      {tier.pct}%
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="relative z-10 mt-3 w-full bg-black/40 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`${isSelected ? 'bg-lime-400' : conf.barBg} h-full transition-all duration-500`}
                    style={{ width: `${tier.pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Excavated Tier Intelligence Dossier (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card showContour={true}>
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-lime-400" />
                <span className="font-bold text-white text-sm">
                  {activeTierData.title}
                </span>
              </div>
              <Badge color="lime">Level {activeLevel} Bedrock</Badge>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div className="text-[11px] font-mono text-emerald-300/70 uppercase tracking-wider">
                Stratum Analysis &amp; Allocation
              </div>
              <div className="flex items-baseline justify-between font-mono">
                <span className="text-2xl font-black text-white tracking-tight">
                  ${Number(activeTierData.amount).toLocaleString()}
                </span>
                <span className="text-sm font-bold text-lime-400">
                  {activeTierData.pct}% of total burn
                </span>
              </div>
              <p className="text-xs text-emerald-200/80 leading-relaxed pt-1">
                {activeTierData.desc}
              </p>
            </div>

            {/* Sub-categories */}
            <div className="mt-4 space-y-2">
              <span className="text-xs font-mono text-emerald-200/60 uppercase tracking-wider block">
                Bedrock Categories:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(activeTierData.categories || []).map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-emerald-100 font-medium"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            </div>

            {/* Top Granular Transactions within Tier */}
            <div className="mt-5 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between text-xs mb-3 font-mono">
                <span className="text-emerald-200/70 uppercase">Largest Excavated Charges:</span>
                <span className="text-emerald-300">{activeTxs.length} charges</span>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {activeTxs.slice(0, 8).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-white/5 hover:bg-white/10 transition border border-white/5 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-white truncate">{tx.payee}</div>
                      <div className="text-[10px] text-emerald-200/50 font-mono truncate">{tx.date} &bull; {tx.category}</div>
                    </div>
                    <span className="font-mono font-bold text-white flex-shrink-0">
                      -${Number(tx.amount).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
