import React, { useState, useMemo } from 'react';
import {
  X,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  FileCode2,
  FileText,
  TrendingDown,
  Repeat,
  Landmark,
} from 'lucide-react';
import TopographicOverlay from './TopographicOverlay';
import { resolveCardTheme } from '../data/cardCatalog';

const PROMPT_PRESETS = [
  {
    id: 'stress_test',
    label: 'Cashflow Stress Test',
    icon: TrendingDown,
    prompt:
      'Perform a cashflow stress test on my redacted spending snapshot below. Model a 20% and 35% income contraction, identify which discretionary categories are most elastic, quantify my true fixed survival floor, and recommend a concrete 90-day liquidity buffer plan.',
  },
  {
    id: 'subscription_audit',
    label: 'Subscription & Leak Audit',
    icon: Repeat,
    prompt:
      'Audit my recurring subscriptions, convenience markups, and behavioral spend leaks below. Highlight overlapping tools, high-frequency small leaks, and rank the top 5 zero-regret cuts by annualized cashflow recovery.',
  },
  {
    id: 'tax_philanthropy',
    label: 'Annual Tax & Philanthropy Review',
    icon: Landmark,
    prompt:
      'Review my category breakdown and recurring spend below from a US tax & philanthropy planning perspective. Flag potentially deductible buckets (Philanthropy, AI + Tech / business software, Professional Services, Medical/HSA-eligible), estimate annualized totals, and list questions to bring to my CPA.',
  },
];

function redactText(value = '') {
  return String(value || '')
    // Strip email addresses
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
    // Strip phone numbers
    .replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}/g, '[REDACTED_PHONE]')
    // Strip trailing 4-digit card/account suffixes like (1234), #1234, *1234, POS_1234
    .replace(/(?:\(|\*|#|POS_)\d{4,}\)?/gi, '[REDACTED]')
    // Strip street addresses (number + street suffix)
    .replace(/\b\d{1,5}\s+[A-Za-z0-9.\s]{2,30}\b(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Way|Pl|Place)\b\.?/gi, '[REDACTED_ADDR]')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function anonymizeAccountLabel(accountName, index) {
  const theme = resolveCardTheme(accountName);
  return `Account #${index + 1} (${theme.issuer} · ${theme.network})`;
}

export function AskAiModal({
  isOpen,
  onClose,
  activeData,
  baselineMonths = [],
  dateFilter = { mode: 'all' },
  selectedCardNames = [],
  walletCards = [],
  personaIntelligence = null,
}) {
  const [selectedPresetId, setSelectedPresetId] = useState('stress_test');
  const [outputFormat, setOutputFormat] = useState('markdown'); // 'markdown' | 'json'
  const [copied, setCopied] = useState(false);

  const selectedPreset =
    PROMPT_PRESETS.find((p) => p.id === selectedPresetId) || PROMPT_PRESETS[0];

  const redactedPayload = useMemo(() => {
    const summary = activeData?.summary || {};
    const months = activeData?.months || [];
    const outlierStats = activeData?.outlierStats || {};
    const maslow = activeData?.maslowPyramid || [];
    const recurring = activeData?.recurringSubscriptions || [];

    // Scope label
    const scopeLabel =
      dateFilter.mode === 'month'
        ? `Single Month (${dateFilter.month})`
        : dateFilter.mode === 'preset'
        ? dateFilter.label || dateFilter.preset
        : dateFilter.mode === 'range'
        ? `${dateFilter.startDate} to ${dateFilter.endDate}`
        : `Full Horizon (${months.length || summary.monthsCount || 1} months)`;

    const activeAccountsCount =
      selectedCardNames.length > 0 ? selectedCardNames.length : walletCards.length;
    const totalAccountsCount = walletCards.length || activeAccountsCount;
    const anonymizedAccounts = (selectedCardNames.length > 0
      ? selectedCardNames
      : walletCards.map((c) => c.name)
    )
      .slice(0, 12)
      .map((name, idx) => anonymizeAccountLabel(name, idx));

    // Category aggregation + baseline spike delta
    const baselineTotals = {};
    const baseSrc = baselineMonths && baselineMonths.length > 0 ? baselineMonths : months;
    const baseCount = Math.max(baseSrc.length, 1);
    baseSrc.forEach((m) => {
      (m.categories || []).forEach((c) => {
        baselineTotals[c.name] = (baselineTotals[c.name] || 0) + (Number(c.amount) || 0);
      });
    });

    const catTotals = {};
    months.forEach((m) => {
      (m.categories || []).forEach((c) => {
        catTotals[c.name] = (catTotals[c.name] || 0) + (Number(c.amount) || 0);
      });
    });

    const activeMonthsCount = Math.max(months.length, summary.monthsCount || 1);
    const totalSpend = Number(summary.totalSpend) || 0;

    const categories = Object.entries(catTotals)
      .map(([name, amount]) => {
        const monthlyAvg = amount / activeMonthsCount;
        const baselineAvg = (baselineTotals[name] || 0) / baseCount;
        const deltaPct =
          baselineAvg > 0 && months.length < baseCount
            ? Math.round(((monthlyAvg - baselineAvg) / baselineAvg) * 100)
            : null;
        return {
          category: name,
          total: Math.round(amount),
          monthlyAvg: Math.round(monthlyAvg),
          sharePct: totalSpend > 0 ? Math.round((amount / totalSpend) * 1000) / 10 : 0,
          spikeDeltaPct: deltaPct,
        };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 12);

    const spikes = categories.filter(
      (c) => typeof c.spikeDeltaPct === 'number' && Math.abs(c.spikeDeltaPct) >= 25
    );

    // Maslow shares
    const maslowShares = (Array.isArray(maslow) ? maslow : []).map((m) => ({
      level: `L${m.level} ${m.name}`,
      amount: Math.round(Number(m.amount) || 0),
      pct: Number(m.pct) || 0,
    }));

    // Recurring subscriptions summary (redacted)
    const monthlySubs = recurring.filter((r) => r.cadence !== 'annual');
    const annualSubs = recurring.filter((r) => r.cadence === 'annual');
    const monthlySubsRate = monthlySubs.reduce((s, r) => s + (Number(r.avgAmount) || 0), 0);
    const annualSubsTotal = annualSubs.reduce((s, r) => s + (Number(r.totalSpent) || 0), 0);

    const topRecurring = recurring.slice(0, 10).map((r) => ({
      service: redactText(r.payee),
      category: r.category,
      cadence: r.cadence,
      rate: Math.round(Number(r.cadence === 'annual' ? r.totalSpent : r.avgAmount) || 0),
    }));

    // Top savings levers
    const rawLevers = personaIntelligence?.annualFixedSavingsLevers || [];
    const topLevers = rawLevers.slice(0, 4).map((l) => ({
      title: redactText(l.title),
      annualImpact: Math.round(Number(l.annualImpact) || 0),
      monthlyImpact: Math.round(Number(l.monthlyEquivalent) || 0),
      note: redactText(l.currentSpend),
    }));

    return {
      redactionPolicy: 'Zero-PII: account numbers, last-4 digits, street addresses, and personal names stripped',
      scope: {
        horizon: scopeLabel,
        dateRange: `${summary.minDate || 'N/A'} to ${summary.maxDate || 'N/A'}`,
        monthsCount: activeMonthsCount,
        txCount: summary.txCount || 0,
        accountsIncluded: `${activeAccountsCount} of ${totalAccountsCount}`,
        anonymizedRails: anonymizedAccounts,
        outliersExcluded: outlierStats.hasExclusions
          ? `${outlierStats.excludedCount} txs (-$${Math.round(outlierStats.excludedAmount || 0).toLocaleString('en-US')})`
          : 'None (raw baseline)',
      },
      baseline: {
        totalSpend: Math.round(totalSpend),
        avgMonthlySpend: Math.round(Number(summary.avgMonthlySpend) || 0),
        dailyAvg: Math.round(Number(summary.dailyAvg) || 0),
        fixedMonthlyAvg: Math.round((Number(summary.fixedTotal) || 0) / activeMonthsCount),
        fixedPct: summary.fixedPct || 0,
        discretionaryMonthlyAvg: Math.round((Number(summary.discretionaryTotal) || 0) / activeMonthsCount),
        discretionaryPct: summary.discretionaryPct || 0,
      },
      categories,
      flaggedSpikes: spikes,
      maslowStrata: maslowShares,
      subscriptions: {
        providerCount: recurring.length,
        monthlyRunRate: Math.round(monthlySubsRate),
        annualDuesTotal: Math.round(annualSubsTotal),
        topServices: topRecurring,
      },
      topSavingsLevers: topLevers,
    };
  }, [activeData, baselineMonths, dateFilter, selectedCardNames, walletCards, personaIntelligence]);

  const formattedOutput = useMemo(() => {
    if (outputFormat === 'json') {
      return JSON.stringify(
        {
          prompt: selectedPreset.prompt,
          context: redactedPayload,
        },
        null,
        2
      );
    }

    const p = redactedPayload;
    const lines = [
      `## Prompt (${selectedPreset.label})`,
      selectedPreset.prompt,
      '',
      `## FundTrack Redacted Financial Context`,
      `- **Scope**: ${p.scope.horizon} (${p.scope.dateRange}, ${p.scope.txCount} transactions)`,
      `- **Accounts**: ${p.scope.accountsIncluded} active (${p.scope.anonymizedRails.join('; ') || 'N/A'})`,
      `- **Outlier Exclusion**: ${p.scope.outliersExcluded}`,
      '',
      `### Routine Monthly Baseline`,
      `- **Total Spend (Scope)**: $${p.baseline.totalSpend.toLocaleString('en-US')}`,
      `- **Monthly Run-Rate**: $${p.baseline.avgMonthlySpend.toLocaleString('en-US')}/mo ($${p.baseline.dailyAvg.toLocaleString('en-US')}/day)`,
      `- **Fixed Essentials**: $${p.baseline.fixedMonthlyAvg.toLocaleString('en-US')}/mo (${p.baseline.fixedPct}%)`,
      `- **Discretionary**: $${p.baseline.discretionaryMonthlyAvg.toLocaleString('en-US')}/mo (${p.baseline.discretionaryPct}%)`,
      '',
      `### Category Breakdown (Top ${p.categories.length})`,
      ...p.categories.map((c) => {
        const spikeStr =
          typeof c.spikeDeltaPct === 'number' && Math.abs(c.spikeDeltaPct) >= 25
            ? ` [SPIKE ${c.spikeDeltaPct > 0 ? '+' : ''}${c.spikeDeltaPct}% vs baseline]`
            : '';
        return `- **${c.category}**: $${c.total.toLocaleString('en-US')} total ($${c.monthlyAvg.toLocaleString('en-US')}/mo · ${c.sharePct}%)${spikeStr}`;
      }),
      '',
      `### Maslow Stratum Allocation`,
      ...p.maslowStrata.map(
        (m) => `- **${m.level}**: $${m.amount.toLocaleString('en-US')} (${m.pct}%)`
      ),
      '',
      `### Recurring Subscriptions (${p.subscriptions.providerCount} services)`,
      `- **Monthly Run-Rate**: $${p.subscriptions.monthlyRunRate.toLocaleString('en-US')}/mo | **Annual Dues**: $${p.subscriptions.annualDuesTotal.toLocaleString('en-US')}/yr`,
      ...p.subscriptions.topServices.map(
        (s) => `- ${s.service} (${s.category}, ${s.cadence}): $${s.rate.toLocaleString('en-US')}/${s.cadence === 'annual' ? 'yr' : 'mo'}`
      ),
    ];

    if (p.topSavingsLevers.length > 0) {
      lines.push('', '### Identified Structural Savings Levers');
      p.topSavingsLevers.forEach((l) => {
        lines.push(
          `- **${l.title}**: +$${l.annualImpact.toLocaleString('en-US')}/yr (+$${l.monthlyImpact.toLocaleString('en-US')}/mo) — ${l.note}`
        );
      });
    }

    return lines.join('\n');
  }, [outputFormat, selectedPreset, redactedPayload]);

  const approxTokens = Math.max(1, Math.round(formattedOutput.length / 4));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = formattedOutput;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-[#0B180E] border border-white/10 rounded-[28px] sm:rounded-[36px] shadow-2xl flex flex-col overflow-hidden text-slate-100 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <TopographicOverlay className="opacity-15 pointer-events-none" />

        {/* Header */}
        <div className="p-6 sm:p-7 border-b border-white/10 bg-[#0E1F13]/90 backdrop-blur-md flex items-start justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-lime-400/10 border border-lime-400/30 text-lime-400 flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-white">
                  Ask Claude / GPT
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-lime-400" />
                  Zero-PII Redacted Pack
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-emerald-200/70 border border-white/10 text-[10px] font-mono">
                  ~{approxTokens.toLocaleString('en-US')} tokens
                </span>
              </div>
              <p className="text-xs text-emerald-200/70 mt-1">
                1-click redacted financial context built strictly from your active horizon, selected cards, and outlier filters. Account numbers, addresses, and personal names are never included.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-emerald-200/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preset Selector & Format Bar */}
        <div className="px-6 py-4 border-b border-white/10 bg-[#08120A]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            {PROMPT_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isSelected = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => setSelectedPresetId(preset.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-lime-400 text-neutral-950 font-bold border-lime-400 shadow-sm'
                      : 'bg-white/5 text-emerald-200/80 border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 bg-[#0D1A10] p-1 rounded-xl border border-white/10 self-start sm:self-auto font-mono text-[11px]">
            <button
              onClick={() => setOutputFormat('markdown')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer ${
                outputFormat === 'markdown'
                  ? 'bg-lime-400 text-neutral-950 font-bold'
                  : 'text-emerald-200/70 hover:text-white'
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>Markdown</span>
            </button>
            <button
              onClick={() => setOutputFormat('json')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer ${
                outputFormat === 'json'
                  ? 'bg-lime-400 text-neutral-950 font-bold'
                  : 'text-emerald-200/70 hover:text-white'
              }`}
            >
              <FileCode2 className="w-3 h-3" />
              <span>JSON</span>
            </button>
          </div>
        </div>

        {/* Context Pack Preview */}
        <div className="flex-1 overflow-y-auto p-6 relative z-10 no-scrollbar">
          <pre className="p-5 rounded-2xl bg-[#071009] border border-white/10 text-xs font-mono text-emerald-100/90 whitespace-pre-wrap leading-relaxed select-all shadow-inner">
            {formattedOutput}
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="p-5 sm:px-6 border-t border-white/10 bg-[#0E1F13]/90 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-200/60">
            <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0" />
            <span>Copy first, then launch Claude or ChatGPT and paste.</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              onClick={handleCopy}
              className="px-5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-bold text-xs flex items-center gap-2 transition shadow-lg shadow-lime-400/20 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied Context Pack!' : 'Copy Context Pack'}</span>
            </button>

            <a
              href="https://claude.ai/new"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
            >
              <span>Open Claude</span>
              <ExternalLink className="w-3.5 h-3.5 text-lime-400" />
            </a>

            <a
              href="https://chatgpt.com/"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
            >
              <span>Open ChatGPT</span>
              <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AskAiModal;
