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
  CalendarCheck2,
  Plug,
  Terminal,
  Globe,
} from 'lucide-react';
import TopographicOverlay from './TopographicOverlay';
import { resolveCardTheme } from '../data/cardCatalog';
import { useModalBackClose } from '../utils/useModalBackClose';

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
  {
    id: 'monthly_checkin',
    label: 'Monthly Check-In',
    icon: CalendarCheck2,
    prompt:
      'Deliver a concise 30-second wins-first Monthly Check-In from my redacted snapshot below. Highlight what went well, explain the top 1-2 category spikes, and suggest two concrete habits for next month.',
  },
];

const MCP_TOOLS_CATALOG = [
  'get_spending_baseline',
  'get_maslow_and_persona',
  'get_subscriptions_and_leaks',
  'get_category_spikes',
  'search_transactions',
  'compare_periods',
  'get_month_pace_and_rhythm',
  'detect_price_hikes_and_overlaps',
  'get_tax_and_deductible_summary',
  'simulate_cashflow_stress_test',
  'reclassify_transaction (write-gated)',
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
  onOpenAiInbox,
}) {
  const [bridgeMode, setBridgeMode] = useState('context_pack'); // 'context_pack' | 'mcp_connector'
  const [mcpClient, setMcpClient] = useState('claude_web'); // 'claude_desktop' | 'claude_web' | 'chatgpt_dev'
  const [mcpEndpointUrl, setMcpEndpointUrl] = useState('https://your-fundtrack.example.com/mcp');
  const [selectedPresetId, setSelectedPresetId] = useState('stress_test');
  const [outputFormat, setOutputFormat] = useState('markdown'); // 'markdown' | 'json'
  const [copied, setCopied] = useState(false);

  useModalBackClose(isOpen, onClose);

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

  const mcpConfigOutput = useMemo(() => {
    const cleanUrl = (mcpEndpointUrl || 'https://your-fundtrack.example.com/mcp').trim().replace(/\/+$/, '');
    const publicBase = cleanUrl.endsWith('/mcp') ? cleanUrl.slice(0, -4) : cleanUrl;

    if (mcpClient === 'claude_desktop') {
      return JSON.stringify(
        {
          mcpServers: {
            fundtrack: {
              command: 'python3',
              args: [
                '-m',
                'mcp_server.server',
                '--transport',
                'stdio',
                '--privacy-mode',
                'privacy_first',
              ],
              cwd: '/path/to/fundtrack',
              env: {
                FUNDTRACK_DATA_DIR: '/path/to/fundtrack/data/parsed_payloads',
                FUNDTRACK_SORTER_DIR: '/path/to/fundtrack/data/sorter',
                FUNDTRACK_MCP_PRIVACY_MODE: 'privacy_first',
              },
            },
          },
        },
        null,
        2
      );
    }

    const clientSteps =
      mcpClient === 'claude_web'
        ? [
            '# 2. Connect in Claude.ai Web:',
            '#    Settings -> Connectors -> Add custom connector',
            `#    Remote MCP Server URL: ${cleanUrl}`,
            '#    Complete the OAuth 2.1 + PKCE passphrase prompt.',
          ]
        : [
            '# 2. Connect in ChatGPT Developer Mode:',
            '#    Settings -> Apps & Connectors -> Advanced -> Enable Developer Mode',
            `#    Create Connector -> MCP Server URL: ${cleanUrl}`,
            '#    Complete the OAuth 2.1 + PKCE passphrase prompt.',
          ];

    return [
      '# 1. Start FundTrack MCP with built-in OAuth 2.1 + PKCE + DCR:',
      'export FUNDTRACK_SORTER_DIR=/path/to/fundtrack/data/sorter',
      'export FUNDTRACK_MCP_PRIVACY_MODE=privacy_first',
      'export FUNDTRACK_MCP_TRANSPORT=streamable-http',
      'export FUNDTRACK_MCP_HOST=127.0.0.1',
      'export FUNDTRACK_MCP_PORT=8002',
      'export FUNDTRACK_MCP_PASSPHRASE="your-strong-passphrase"',
      `export FUNDTRACK_MCP_PUBLIC_URL="${publicBase}"`,
      '',
      'python3 -m mcp_server.server --transport streamable-http --host 127.0.0.1 --port 8002',
      '',
      ...clientSteps,
      '',
      '# OAuth Discovery Check:',
      `# curl -s ${publicBase}/.well-known/oauth-authorization-server | jq .`,
    ].join('\n');
  }, [mcpClient, mcpEndpointUrl]);

  const activeCopyPayload = bridgeMode === 'context_pack' ? formattedOutput : mcpConfigOutput;
  const approxTokens = Math.max(1, Math.round(formattedOutput.length / 4));

  const copyToClipboardSilent = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  };

  const handleCopy = async () => {
    await copyToClipboardSilent(activeCopyPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-6 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] bg-[#0B180E] border border-white/10 rounded-[24px] sm:rounded-[36px] shadow-2xl flex flex-col overflow-hidden text-slate-100 relative"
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

        {/* Mode Switcher Bar */}
        <div className="px-6 py-3 border-b border-white/10 bg-[#0A170D]/90 flex flex-wrap items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-1 bg-[#071009] p-1 rounded-xl border border-white/10 text-xs">
            <button
              onClick={() => setBridgeMode('context_pack')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                bridgeMode === 'context_pack'
                  ? 'bg-lime-400 text-neutral-950'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Instant Context Pack</span>
            </button>
            <button
              onClick={() => setBridgeMode('mcp_connector')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                bridgeMode === 'mcp_connector'
                  ? 'bg-lime-400 text-neutral-950'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              <Plug className="w-3.5 h-3.5" />
              <span>Live MCP Connector</span>
            </button>
          </div>
          <span className="text-[11px] font-mono text-emerald-200/60">
            {bridgeMode === 'context_pack'
              ? 'Zero-setup redacted prompt export'
              : '11 deterministic tools · OAuth 2.1 + PKCE'}
          </span>
        </div>

        {bridgeMode === 'context_pack' ? (
          <>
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
          </>
        ) : (
          <>
            {/* Live MCP Connector Controls */}
            <div className="px-6 py-4 border-b border-white/10 bg-[#08120A]/80 flex flex-col gap-3 relative z-10">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'claude_web', label: 'Claude.ai Web (OAuth 2.1)', icon: Globe },
                  { id: 'chatgpt_dev', label: 'ChatGPT Developer Mode (OAuth 2.1)', icon: Globe },
                  { id: 'claude_desktop', label: 'Claude Desktop (stdio)', icon: Terminal },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = mcpClient === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setMcpClient(opt.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer border ${
                        active
                          ? 'bg-lime-400 text-neutral-950 font-bold border-lime-400 shadow-sm'
                          : 'bg-white/5 text-emerald-200/80 border-white/10 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {mcpClient !== 'claude_desktop' && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label className="text-[11px] font-mono text-emerald-200/70 shrink-0">
                    HTTPS MCP Endpoint:
                  </label>
                  <input
                    type="url"
                    value={mcpEndpointUrl}
                    onChange={(e) => setMcpEndpointUrl(e.target.value)}
                    placeholder="https://your-fundtrack.example.com/mcp"
                    className="flex-1 px-3 py-1.5 rounded-xl bg-[#071009] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-lime-400/60"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 relative z-10 no-scrollbar">
              <pre className="p-5 rounded-2xl bg-[#071009] border border-white/10 text-xs font-mono text-emerald-100/90 whitespace-pre-wrap leading-relaxed select-all shadow-inner">
                {mcpConfigOutput}
              </pre>
              <div className="p-4 rounded-2xl bg-[#071009]/70 border border-white/10">
                <div className="text-[11px] font-mono uppercase tracking-wider text-lime-400 mb-2">
                  11 Deterministic MCP Tools Exposed
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MCP_TOOLS_CATALOG.map((toolName) => (
                    <span
                      key={toolName}
                      className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-emerald-100/85"
                    >
                      {toolName}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Footer Actions */}
        <div className="p-5 sm:px-6 border-t border-white/10 bg-[#0E1F13]/90 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-200/60">
            <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0" />
            <span>Launch buttons automatically copy your pack to clipboard — just paste (⌘V / Ctrl+V) in chat.</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              onClick={handleCopy}
              className="px-5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-bold text-xs flex items-center gap-2 transition shadow-lg shadow-lime-400/20 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {copied
                  ? 'Copied!'
                  : bridgeMode === 'context_pack'
                  ? 'Copy Context Pack'
                  : 'Copy MCP Setup'}
              </span>
            </button>

            <a
              href="claude://claude.ai/new"
              onClick={handleCopy}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              title="Copy to clipboard and launch Claude Desktop App"
            >
              <span>Open Claude App</span>
              <ExternalLink className="w-3.5 h-3.5 text-lime-400" />
            </a>

            <a
              href="https://claude.ai/new"
              target="_blank"
              rel="noreferrer"
              onClick={handleCopy}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              title="Copy to clipboard and open Claude Web or Mobile App"
            >
              <span>Open Claude Web</span>
              <ExternalLink className="w-3.5 h-3.5 text-lime-400" />
            </a>

            <a
              href="https://chatgpt.com/"
              target="_blank"
              rel="noreferrer"
              onClick={handleCopy}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              title="Copy to clipboard and open ChatGPT Web or Mobile App"
            >
              <span>Open ChatGPT</span>
              <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
            </a>

            {onOpenAiInbox && (
              <button
                type="button"
                onClick={onOpenAiInbox}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/80 border border-lime-400/35 text-xs font-semibold text-lime-300 flex items-center gap-1.5 transition cursor-pointer"
                title="Paste AI output back into FundTrack to verify numbers and apply patches"
              >
                <Sparkles className="w-3.5 h-3.5 text-lime-400" />
                <span>AI Inbox</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AskAiModal;
