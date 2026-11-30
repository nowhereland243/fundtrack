import React, { useState, useMemo } from 'react';
import { Card, Metric, Text, Title, Subtitle } from './tremor/Card';
import { Badge } from './tremor/Badge';
import {
  X,
  Filter,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Search,
  Check,
  TrendingDown,
  Info,
  Calendar,
  Layers,
} from 'lucide-react';
import TopographicOverlay from './TopographicOverlay';
import { useModalBackClose } from '../utils/useModalBackClose';

export function OutlierModal({
  isOpen,
  onClose,
  candidateOutliers = [],
  allCandidateOutliers = [],
  excludedTxIds = new Set(),
  onToggleExclude,
  onBatchSetExcluded,
  outlierStats = {},
  dateFilter = { mode: 'all' },
}) {
  const isFilteredScope = dateFilter && dateFilter.mode !== 'all';
  const activeScopeName =
    dateFilter.mode === 'month' || dateFilter.mode === 'single'
      ? dateFilter.month
      : dateFilter.mode === 'preset'
      ? dateFilter.label || dateFilter.preset
      : 'All Months';

  const [viewScope, setViewScope] = useState('active'); // 'active' | 'all'
  const [searchTerm, setSearchTerm] = useState('');

  useModalBackClose(isOpen, onClose);
  const [minAmountFilter, setMinAmountFilter] = useState(500);

  // Pool of candidate outliers based on active toggle
  const activePool = useMemo(() => {
    if (!isFilteredScope || viewScope === 'all') {
      return allCandidateOutliers && allCandidateOutliers.length > 0 ? allCandidateOutliers : candidateOutliers;
    }
    return candidateOutliers;
  }, [isFilteredScope, viewScope, candidateOutliers, allCandidateOutliers]);

  // Filtered candidates by search and threshold
  const filteredCandidates = useMemo(() => {
    return activePool.filter((tx) => {
      const amt = Number(tx.amount) || 0;
      if (amt < minAmountFilter) return false;

      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const p = (tx.payee || '').toLowerCase();
        const c = (tx.category || '').toLowerCase();
        if (!p.includes(term) && !c.includes(term)) return false;
      }
      return true;
    });
  }, [activePool, minAmountFilter, searchTerm]);

  if (!isOpen) return null;

  // Presets
  const applyCoreRecommended = () => {
    const recommendedIds = activePool
      .filter((tx) => {
        const p = (tx.payee || '').toLowerCase();
        const c = (tx.category || '').toLowerCase();
        const amt = Number(tx.amount) || 0;
        return (
          p.includes('airbnb') ||
          p.includes('comme des') ||
          p.includes('ssense') ||
          p.includes('bode') ||
          p.includes('delta') ||
          p.includes('united polaris') ||
          p.includes('westfair') ||
          p.includes('park city') ||
          p.includes('amangiri') ||
          (amt >= 3000 && (c.includes('vacation') || c.includes('shopping') || c.includes('looks') || c.includes('Travel')))
        );
      })
      .map((tx) => tx.id);

    const merged = new Set(excludedTxIds);
    recommendedIds.forEach((id) => merged.add(id));
    onBatchSetExcluded(merged);
  };

  const applyThresholdPreset = (threshold) => {
    const ids = activePool
      .filter((tx) => Number(tx.amount) >= threshold)
      .map((tx) => tx.id);
    const merged = new Set(excludedTxIds);
    ids.forEach((id) => merged.add(id));
    onBatchSetExcluded(merged);
  };

  const clearAllExclusions = () => {
    onBatchSetExcluded(new Set());
  };

  const selectAllFiltered = () => {
    const newSet = new Set(excludedTxIds);
    filteredCandidates.forEach((tx) => newSet.add(tx.id));
    onBatchSetExcluded(newSet);
  };

  const deselectAllFiltered = () => {
    const newSet = new Set(excludedTxIds);
    filteredCandidates.forEach((tx) => newSet.delete(tx.id));
    onBatchSetExcluded(newSet);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-6 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] bg-[#0B180E] border border-white/10 rounded-[24px] sm:rounded-[36px] shadow-2xl flex flex-col overflow-hidden text-slate-100 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <TopographicOverlay className="opacity-15 pointer-events-none" />

        {/* Modal Header */}
        <div className="p-6 sm:p-7 border-b border-white/10 bg-[#0E1F13]/90 backdrop-blur-md flex items-start justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-lime-400/10 border border-lime-400/30 text-lime-400 flex-shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-white">
                  Outlier &amp; Large Spend Exclusion
                </h3>
                <Badge color="lime" size="xs">Normalize Living Baseline</Badge>
                {isFilteredScope && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-mono">
                    Scope: {activeScopeName}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-emerald-200/70 mt-1 leading-relaxed">
                Select or auto-exclude one-time vacations, runway fashion, and equipment upgrades to eliminate extreme spikes and reveal your true daily lifestyle run-rate.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-emerald-200/60 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0 cursor-pointer"
            title="Close Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scope Selector (Only visible when a date filter is active) */}
        {isFilteredScope && (
          <div className="px-6 py-2.5 bg-[#08120A] border-b border-white/10 flex items-center justify-between text-xs font-mono z-10">
            <span className="text-emerald-200/70">Candidate Outliers Source:</span>
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setViewScope('active')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  viewScope === 'active'
                    ? 'bg-lime-400 text-neutral-950 font-bold'
                    : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                {activeScopeName} Only ({candidateOutliers.length} txs)
              </button>
              <button
                onClick={() => setViewScope('all')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  viewScope === 'all'
                    ? 'bg-lime-400 text-neutral-950 font-bold'
                    : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                All History ({allCandidateOutliers.length || candidateOutliers.length} txs)
              </button>
            </div>
          </div>
        )}

        {/* Live Impact KPI Bar */}
        <div className="p-4 sm:p-6 bg-[#08120A]/70 border-b border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 relative z-10">
          {/* Card 1: Raw Total */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.04] border border-white/10">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60 block">
              Raw Total Living Spend
            </span>
            <span className="text-lg sm:text-2xl font-bold font-mono text-white mt-1 block tracking-tight">
              ${(outlierStats.rawTotalSpend || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
            <span className="text-[11px] text-emerald-200/50 font-mono block mt-1">
              {isFilteredScope ? `Scope: ${activeScopeName}` : `Unfiltered Avg $${(outlierStats.rawAvgMonthly || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}/mo`}
            </span>
          </div>

          {/* Card 2: Excluded Outliers */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30">
            <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300 block flex items-center justify-between">
              <span>Excluded Outliers</span>
              <span className="font-mono text-xs">{outlierStats.excludedCount || 0} txs</span>
            </span>
            <span className="text-lg sm:text-2xl font-bold font-mono text-rose-400 mt-1 block tracking-tight">
              -${(outlierStats.excludedAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
            <span className="text-[11px] text-rose-300/80 font-mono block mt-1">
              One-off &amp; irregular spends
            </span>
          </div>

          {/* Card 3: Normalized Baseline */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 block">
              Normalized Baseline Total
            </span>
            <span className="text-lg sm:text-2xl font-bold font-mono text-emerald-400 mt-1 block tracking-tight">
              ${(outlierStats.normalizedTotalSpend || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
            <span className="text-[11px] text-emerald-300/80 font-mono block mt-1">
              Core lifestyle run-rate
            </span>
          </div>

          {/* Card 4: Normalized Monthly Run-Rate */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 block flex items-center justify-between">
              <span>Normalized Monthly Run-Rate</span>
              <TrendingDown className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            </span>
            <span className="text-lg sm:text-2xl font-bold font-mono text-amber-400 mt-1 block tracking-tight">
              ${(outlierStats.normalizedAvgMonthly || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
            <span className="text-[11px] text-amber-300/80 font-mono block mt-1">
              Spike Reduction -${(outlierStats.monthlySaved || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}/mo
            </span>
          </div>
        </div>

        {/* Quick Presets Strip */}
        <div className="px-6 py-3.5 border-b border-white/10 bg-[#0B180E] flex flex-wrap items-center justify-between gap-3 text-xs relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-emerald-200/60 font-mono text-[11px] uppercase mr-1">Quick Presets:</span>
            <button
              onClick={applyCoreRecommended}
              className="px-3 py-1.5 rounded-xl bg-lime-400 text-neutral-950 font-bold shadow-md shadow-lime-400/20 transition-all cursor-pointer flex items-center gap-1.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-neutral-950" />
              <span>Smart Recommended: Exclude Core One-Offs</span>
            </button>
            <button
              onClick={() => applyThresholdPreset(1500)}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-200/80 border border-white/10 font-mono text-xs transition-colors cursor-pointer"
            >
              Exclude Single Tx &gt; $1,500
            </button>
            <button
              onClick={() => applyThresholdPreset(2000)}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-200/80 border border-white/10 font-mono text-xs transition-colors cursor-pointer"
            >
              Exclude Single Tx &gt; $2,000
            </button>
            <button
              onClick={clearAllExclusions}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-200/60 hover:text-white border border-white/10 transition-colors flex items-center gap-1.5 text-xs cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset (Keep All)</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 font-mono text-xs">
            <button
              onClick={selectAllFiltered}
              className="text-emerald-400 hover:underline cursor-pointer"
            >
              Select All Filtered
            </button>
            <span className="text-emerald-200/30">·</span>
            <button
              onClick={deselectAllFiltered}
              className="text-emerald-400 hover:underline cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="px-6 py-3.5 border-b border-white/10 bg-[#08120A]/70 flex flex-wrap items-center justify-between gap-3 text-xs relative z-10">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-emerald-200/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search payee or category (e.g. Flight, Hotel, Electronics)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#08120A] border border-white/15 text-white placeholder-emerald-200/40 focus:outline-none focus:border-lime-400 text-xs font-mono transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 font-mono">
            <span className="text-emerald-200/60 text-[11px]">Min Threshold:</span>
            {[500, 1000, 1500, 2000].map((amt) => (
              <button
                key={amt}
                onClick={() => setMinAmountFilter(amt)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  minAmountFilter === amt
                    ? 'bg-lime-400 text-neutral-950 font-bold'
                    : 'bg-white/5 hover:bg-white/10 text-emerald-200/70 border border-white/10'
                }`}
              >
                &ge; ${amt}
              </button>
            ))}
            <span className="text-emerald-200/40 text-[11px] ml-2">
              (Total {filteredCandidates.length} txs)
            </span>
          </div>
        </div>

        {/* Transactions List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5 max-h-[50vh] relative z-10 no-scrollbar">
          {filteredCandidates.length === 0 ? (
            <div className="py-12 px-6 text-center rounded-2xl bg-white/[0.02] border border-white/10 max-w-md mx-auto my-6 space-y-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-semibold text-white">
                No Large Outlier Spends (&ge; ${minAmountFilter}) in {activeScopeName}
              </h4>
              <p className="text-xs text-emerald-200/70 leading-relaxed">
                All transactions in this period are consistent daily living expenses. To audit and exclude one-off luxury or travel spikes from other months:
              </p>
              {isFilteredScope && (
                <button
                  onClick={() => setViewScope('all')}
                  className="px-4 py-2 rounded-xl bg-lime-400 text-neutral-950 font-bold text-xs font-mono transition-transform hover:scale-105 cursor-pointer shadow-md shadow-lime-400/20"
                >
                  Review All-History Outliers ({allCandidateOutliers.length} Txs)
                </button>
              )}
            </div>
          ) : (
            filteredCandidates.map((tx) => {
              const isExcluded = excludedTxIds.has(tx.id);
              const tag = tx.tag;

              return (
                <div
                  key={tx.id}
                  onClick={() => onToggleExclude(tx.id)}
                  className={`flex items-center justify-between p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                    isExcluded
                      ? 'bg-rose-500/10 border-rose-500/40 hover:bg-rose-500/15'
                      : 'bg-white/[0.03] border-white/10 hover:border-lime-400/40 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 pr-3">
                    {/* Custom Checkbox */}
                    <div
                      className={`w-5 h-5 rounded-lg flex items-center justify-center flex-shrink-0 transition-all border ${
                        isExcluded
                          ? 'bg-rose-500 border-rose-400 text-white shadow-sm'
                          : 'border-white/20 bg-white/5 hover:border-lime-400'
                      }`}
                    >
                      {isExcluded && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    {/* Transaction Details */}
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white tracking-tight truncate">
                          {tx.payee}
                        </span>
                        {tag && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium border ${
                              tag.color === 'rose'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                : tag.color === 'purple'
                                ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                : tag.color === 'cyan'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : 'bg-white/10 text-emerald-200 border-white/10'
                            }`}
                          >
                            {tag.label}
                          </span>
                        )}
                        {isExcluded && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono font-semibold">
                            Excluded
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-emerald-200/60 font-mono">
                        <span>{tx.date}</span>
                        <span>&bull;</span>
                        <span className="text-emerald-100">{tx.category}</span>
                        <span>&bull;</span>
                        <span className="text-emerald-200/40">{tx.account}</span>
                      </div>
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="text-right flex-shrink-0">
                    <span
                      className={`text-base sm:text-lg font-bold font-mono tabular-nums ${
                        isExcluded ? 'text-rose-400 line-through opacity-75' : 'text-white'
                      }`}
                    >
                      ${Number(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[10px] text-emerald-200/50 block font-mono">
                      {isExcluded ? 'Click to Restore' : 'Click to Exclude'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-[#0E1F13]/90 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2 text-xs text-emerald-200/70 font-mono">
            <Info className="w-4 h-4 text-emerald-400" />
            <span>
              Currently excluded <strong className="text-white">{outlierStats.excludedCount || 0}</strong> txs, removing <strong className="text-rose-400">${(outlierStats.excludedAmount || 0).toLocaleString()}</strong> in irregular noise.
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs tracking-tight transition-all shadow-lg shadow-emerald-500/20 cursor-pointer font-sans"
          >
            Done &amp; Apply Baseline
          </button>
        </div>
      </div>
    </div>
  );
}
export default OutlierModal;
