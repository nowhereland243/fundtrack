import React, { useState, useMemo } from 'react';
import { Card, Metric, Text, Title, Subtitle } from '../components/tremor/Card';
import { Badge } from '../components/tremor/Badge';
import {
  Repeat,
  ShieldCheck,
  Search,
  Filter,
  CreditCard,
  CheckCircle,
  Sparkles,
  Tv,
  HeartPulse,
  Crown,
  Shirt,
  Cpu,
  Zap,
} from 'lucide-react';
import { PriceHikesAndOverlapsCard } from '../components/PriceHikesAndOverlapsCard';
import { CardPayoffCard } from '../components/CardPayoffCard';
import { ScopeBadge } from '../components/ScopeBadge';
import { AlertInboxCard } from '../components/AlertInboxCard';

export function SubscriptionsTab({
  data,
  priceHikesAndOverlaps,
  cardPayoffPlan,
  extraMonthly = 400,
  onChangeExtraMonthly,
  walletCards = [],
  onSaveCardEntry,
  onSaveCreditPulse,
  openAlerts = [],
  coverageGaps = null,
  watchedBills = {},
  onToggleWatchBill,
  onDismissAlert,
  onInspectAlert,
  onOpenAiInbox,
  showCardPayoff = true,
  showAlertInbox = true,
}) {
  const recurring = data?.recurringSubscriptions || [];
  const summary = data?.summary || {};
  const isSingleMonth = summary.monthsCount === 1;
  const activeMonthStr = data?.months?.[0]?.month || 'Active Month';

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSuite, setSelectedSuite] = useState('all'); // 'all' | 'ai' | 'health' | 'streaming' | 'wardrobe' | 'annual'

  // Curated Collections
  const collections = useMemo(() => {
    const aiItems = recurring.filter((r) =>
      [
        'OpenAI ChatGPT Pro',
        'Modal Cloud GPU Compute',
        'RunwayML Creative Suite',
        'ElevenLabs Voice AI',
        'Midjourney Mega Plan',
        'Anthropic Claude Team',
        'Cursor AI Developer Suite',
        'Perplexity Pro Search',
        'Notion AI Workspace',
        'Figma Organization Suite',
        'Linear / Vercel Pro Cloud',
        'GitHub Enterprise & Copilot',
        'Replicate Serverless AI',
      ].includes(r.payee)
    );

    const healthItems = recurring.filter((r) =>
      [
        'Remedy Place Social Wellness Club · NAD+ IV & Biohacking Tier',
        'Equinox Hudson Yards Tier X',
        'Mindful Therapy & Wellness',
        'Fullscript Wellness Supplements',
        'Whoop 4.0 Peak Performance Bio-Telemetry',
      ].includes(r.payee)
    );

    const streamingItems = recurring.filter((r) =>
      [
        'YouTube TV 4K & NBA League Pass',
        'Apple One Premier & AppleCare+ All-Device',
        'Max Ultimate Ad-Free 4K Streaming',
        'Criterion Channel Arthouse Cinema',
        'The New York Times & The Athletic All Access',
      ].includes(r.payee)
    );

    const wardrobeLivingItems = recurring.filter((r) =>
      [
        'Verizon Fios Gigabit Fiber',
        'ConEd Clean Energy & Power',
        'Jeeves of Belgravia Luxury Dry Cleaning & Wardrobe Concierge',
        'Uber One VIP Dining & Rides Membership',
      ].includes(r.payee)
    );

    const annualItems = recurring.filter((r) => r.cadence === 'annual');

    return {
      ai: {
        id: 'ai',
        title: 'AI & Developer Suite',
        icon: Cpu,
        items: aiItems.length > 0 ? aiItems : recurring.filter((r) => r.category === 'AI + Tech'),
        monthly: (aiItems.length > 0 ? aiItems : recurring.filter((r) => r.category === 'AI + Tech')).reduce((acc, r) => acc + (Number(r.avgAmount) || 0), 0),
        subtitle: aiItems.length > 0 ? '13 essential tools (ChatGPT Pro, Modal GPU, ElevenLabs, Claude, Cursor, Figma)' : 'Recurring software, cloud & AI developer tools',
        color: 'lime',
      },
      health: {
        id: 'health',
        title: 'Health & Wellness Protocol',
        icon: HeartPulse,
        items: healthItems.length > 0 ? healthItems : recurring.filter((r) => r.category === 'Health' || r.category === 'Medical'),
        monthly: (healthItems.length > 0 ? healthItems : recurring.filter((r) => r.category === 'Health' || r.category === 'Medical')).reduce((acc, r) => acc + (Number(r.avgAmount) || 0), 0),
        subtitle: healthItems.length > 0 ? 'Remedy Place NAD+ IV club, Equinox Tier X, Mindful Therapy, Whoop & Fullscript' : 'Recurring fitness, medical & wellness memberships',
        color: 'emerald',
      },
      streaming: {
        id: 'streaming',
        title: 'Streaming & Media',
        icon: Tv,
        items: streamingItems.length > 0 ? streamingItems : recurring.filter((r) => /youtube|netflix|spotify|hulu|max|apple|criterion|nytimes|disney/i.test(r.payee || '')),
        monthly: (streamingItems.length > 0 ? streamingItems : recurring.filter((r) => /youtube|netflix|spotify|hulu|max|apple|criterion|nytimes|disney/i.test(r.payee || ''))).reduce((acc, r) => acc + (Number(r.avgAmount) || 0), 0),
        subtitle: streamingItems.length > 0 ? 'YouTube TV 4K NBA, Apple One Premier + AppleCare, Max 4K, Criterion & NYT' : 'Recurring video, music, cloud storage & news memberships',
        color: 'amber',
      },
      wardrobe: {
        id: 'wardrobe',
        title: 'Utilities & Living Infrastructure',
        icon: Shirt,
        items: wardrobeLivingItems.length > 0 ? wardrobeLivingItems : recurring.filter((r) => r.category === 'Utility' || r.category === 'House Keeping'),
        monthly: (wardrobeLivingItems.length > 0 ? wardrobeLivingItems : recurring.filter((r) => r.category === 'Utility' || r.category === 'House Keeping')).reduce((acc, r) => acc + (Number(r.avgAmount) || 0), 0),
        subtitle: wardrobeLivingItems.length > 0 ? 'Jeeves of Belgravia dry cleaning, Uber One VIP, Verizon gigabit fiber & ConEd' : 'Recurring internet, power, housing utilities & mobility',
        color: 'mint',
      },
      annual: {
        id: 'annual',
        title: 'Annual Memberships & Dues',
        icon: Crown,
        items: annualItems,
        monthly: annualItems.reduce((acc, r) => acc + (Number(r.totalSpent) || 0), 0),
        subtitle: annualItems.length > 0 ? `${annualItems.length} annual membership & fee milestones detected` : 'No annual-cadence charges in current filter scope',
        color: 'rose',
      },
    };
  }, [recurring]);

  // Filtered List
  const filteredList = useMemo(() => {
    return recurring.filter((item) => {
      const matchesSearch =
        item.payee.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.account || '').toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;

      if (selectedSuite === 'all') return true;
      if (selectedSuite === 'ai') return collections.ai.items.some((i) => i.payee === item.payee);
      if (selectedSuite === 'health') return collections.health.items.some((i) => i.payee === item.payee);
      if (selectedSuite === 'streaming') return collections.streaming.items.some((i) => i.payee === item.payee);
      if (selectedSuite === 'wardrobe') return collections.wardrobe.items.some((i) => i.payee === item.payee);
      if (selectedSuite === 'annual') return item.cadence === 'annual';

      return true;
    });
  }, [recurring, searchTerm, selectedSuite, collections]);

  // Summary figures
  const monthlyMonthlyItems = recurring.filter((r) => r.cadence !== 'annual');
  const totalMonthlyRunRate = monthlyMonthlyItems.reduce((acc, r) => acc + (Number(r.avgAmount) || 0), 0);
  const totalAnnualDues = collections.annual.monthly;
  const currentScopeTotal = recurring.reduce((acc, r) => acc + (Number(r.totalSpent) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Smart Card Payoff & Credit Pulse (Top of Page 4) */}
      {showCardPayoff && (
        <CardPayoffCard
          payoffPlan={cardPayoffPlan}
          extraMonthly={extraMonthly}
          onChangeExtraMonthly={onChangeExtraMonthly}
          walletCards={walletCards}
          onSaveCardEntry={onSaveCardEntry}
          onSaveCreditPulse={onSaveCreditPulse}
        />
      )}

      {/* 2-Column Row: Quiet Price Hikes & Overlaps + Recurring Bills Ledger Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {showCardPayoff && (
          <PriceHikesAndOverlapsCard analysis={priceHikesAndOverlaps} compact={true} />
        )}

        <Card showContour={false} className="p-4 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Recurring Bills Ledger
                </h3>
                <p className="text-xs text-emerald-200/70 mt-0.5">
                  Monthly run-rate, annual VIP dues &amp; payment rails
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-emerald-200 border border-white/15 whitespace-nowrap flex-shrink-0">
                SUBSCRIPTIONS
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Monthly Run-Rate</div>
                <div className="text-base sm:text-xl xl:text-2xl font-black font-mono text-white mt-0.5 tabular-nums whitespace-nowrap">
                  ${Math.round(totalMonthlyRunRate).toLocaleString('en-US')}/mo
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Active Providers</div>
                <div className="text-base sm:text-xl xl:text-2xl font-black font-mono text-white mt-0.5 tabular-nums whitespace-nowrap">
                  {recurring.length}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] text-emerald-200/65 truncate">Annual VIP Dues</div>
                <div className="text-base sm:text-xl xl:text-2xl font-black font-mono text-white mt-0.5 tabular-nums whitespace-nowrap">
                  ${Math.round(totalAnnualDues).toLocaleString('en-US')}/yr
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {recurring.slice(0, 3).map((item, idx) => (
                <div
                  key={`${item.payee}-${idx}`}
                  className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-emerald-100 font-medium truncate">
                    {item.payee} &middot; {item.cadence === 'annual' ? 'Annual' : 'Monthly'}
                  </span>
                  <span className="font-mono font-bold text-white flex-shrink-0">
                    ${Math.round(Number(item.avgAmount) || 0).toLocaleString('en-US')}/{item.cadence === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Repeat className="w-6 h-6 text-lime-400" />
              <span>Bills, Cards &amp; Subscriptions</span>
            </h2>
            <ScopeBadge scope="FILTERED PERIOD" />
          </div>
          <p className="text-xs sm:text-sm text-emerald-200/70 mt-1">
            Audit recurring obligations across software, health, streaming, utilities &amp; annual membership dues
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-2 rounded-xl text-xs font-mono self-start sm:self-auto">
          <span className="text-emerald-200/60 font-mono whitespace-nowrap">
            {isSingleMonth ? `${activeMonthStr} Outlay:` : 'Monthly Fixed Floor:'}
          </span>
          <span className="font-bold text-lime-400 whitespace-nowrap">
            ${isSingleMonth ? currentScopeTotal.toLocaleString('en-US', { minimumFractionDigits: 2 }) : `${totalMonthlyRunRate.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} /mo`}
          </span>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outlays */}
        <Card decoration="top" decorationColor="lime" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <Text className="font-medium text-emerald-200/70 truncate">
              {isSingleMonth ? `${activeMonthStr} Outlay` : 'Total Fixed Outlays'}
            </Text>
            <Badge color="lime" className="whitespace-nowrap flex-shrink-0">{isSingleMonth ? '1 Month' : `${summary.monthsCount || 22} Mos Scope`}</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${currentScopeTotal.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </Metric>
          <Subtitle>
            {isSingleMonth ? `Exact subscription charges in ${activeMonthStr}` : 'Cumulative automated debits across active timeline'}
          </Subtitle>
        </Card>

        {/* Monthly Fixed Burn Rate */}
        <Card decoration="top" decorationColor="emerald" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <Text className="font-medium text-emerald-200/70 truncate">Monthly Run-Rate</Text>
            <Badge color="emerald" className="whitespace-nowrap flex-shrink-0">Baseline Floor</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${totalMonthlyRunRate.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            <span className="text-sm font-normal text-emerald-200/70 font-sans"> /mo</span>
          </Metric>
          <Subtitle>
            Pure recurring run-rate excluding one-off annual milestones
          </Subtitle>
        </Card>

        {/* Active Providers */}
        <Card decoration="top" decorationColor="amber" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <Text className="font-medium text-emerald-200/70 truncate">Recurring Providers</Text>
            <Badge color="amber" className="whitespace-nowrap flex-shrink-0">{recurring.length} Active</Badge>
          </div>
          <Metric className="mt-2 text-white font-mono">
            {recurring.length}
            <span className="text-sm font-normal text-emerald-200/70 font-sans"> services</span>
          </Metric>
          <Subtitle>
            {monthlyMonthlyItems.length} monthly subscriptions + {collections.annual.items.length} annual milestones
          </Subtitle>
        </Card>

        {/* Annualized Fixed Baseline */}
        <Card decoration="top" decorationColor="rose" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <Text className="font-medium text-emerald-200/70 truncate">Annual Dues &amp; Fees</Text>
            <Badge color="rose" className="whitespace-nowrap flex-shrink-0">{collections.annual.items.length} Milestones</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${totalAnnualDues.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            <span className="text-sm font-normal text-emerald-200/70 font-sans"> /yr</span>
          </Metric>
          <Subtitle>
            {collections.annual.items.length > 0
              ? collections.annual.items.slice(0, 3).map((i) => i.payee.split(' ')[0]).join(', ')
              : 'Annual memberships & card dues'}
          </Subtitle>
        </Card>
      </div>

      {/* Curated Collection Showcase Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Collection 1: AI Suite */}
        <div
          onClick={() => setSelectedSuite(selectedSuite === 'ai' ? 'all' : 'ai')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden backdrop-blur-xl ${
            selectedSuite === 'ai'
              ? 'bg-lime-400/10 border-lime-400 shadow-lg shadow-lime-400/10 ring-1 ring-lime-400'
              : 'bg-[#0D1A10]/90 border-white/10 hover:border-lime-400/50 hover:bg-[#0D1A10]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-lime-400/20 text-lime-400">
                <Cpu className="w-4 h-4" />
              </span>
              <span className="text-sm font-bold text-white font-sans tracking-tight">AI &amp; Dev Stack</span>
            </div>
            <span className="text-xs font-mono font-bold text-lime-400 bg-lime-400/10 px-2 py-0.5 rounded-full border border-lime-400/30 whitespace-nowrap flex-shrink-0">
              ${collections.ai.monthly.toFixed(0)}/mo
            </span>
          </div>
          <p className="text-xs text-emerald-200/70 leading-relaxed mb-3">
            {collections.ai.subtitle}
          </p>
          <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300/80 pt-2 border-t border-white/10">
            <span>{collections.ai.items.length} tools connected</span>
            <span className="text-lime-400 font-semibold">{selectedSuite === 'ai' ? '✓ Filtered' : 'Click to filter'}</span>
          </div>
        </div>

        {/* Collection 2: Longevity & Biohacking */}
        <div
          onClick={() => setSelectedSuite(selectedSuite === 'health' ? 'all' : 'health')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden backdrop-blur-xl ${
            selectedSuite === 'health'
              ? 'bg-emerald-500/10 border-emerald-400 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-400'
              : 'bg-[#0D1A10]/90 border-white/10 hover:border-emerald-400/50 hover:bg-[#0D1A10]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                <HeartPulse className="w-4 h-4" />
              </span>
              <span className="text-sm font-bold text-white font-sans tracking-tight">Longevity &amp; Biohacking</span>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/30 whitespace-nowrap flex-shrink-0">
              ${collections.health.monthly.toFixed(0)}/mo
            </span>
          </div>
          <p className="text-xs text-emerald-200/70 leading-relaxed mb-3">
            {collections.health.subtitle}
          </p>
          <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300/80 pt-2 border-t border-white/10">
            <span>{collections.health.items.length} health protocols</span>
            <span className="text-emerald-400 font-semibold">{selectedSuite === 'health' ? '✓ Filtered' : 'Click to filter'}</span>
          </div>
        </div>

        {/* Collection 3: 4K Streaming & Sports */}
        <div
          onClick={() => setSelectedSuite(selectedSuite === 'streaming' ? 'all' : 'streaming')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden backdrop-blur-xl ${
            selectedSuite === 'streaming'
              ? 'bg-amber-500/10 border-amber-400 shadow-lg shadow-amber-500/10 ring-1 ring-amber-400'
              : 'bg-[#0D1A10]/90 border-white/10 hover:border-amber-400/50 hover:bg-[#0D1A10]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
                <Tv className="w-4 h-4" />
              </span>
              <span className="text-sm font-bold text-white font-sans tracking-tight">4K Streaming &amp; Sports</span>
            </div>
            <span className="text-xs font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/30 whitespace-nowrap flex-shrink-0">
              ${collections.streaming.monthly.toFixed(0)}/mo
            </span>
          </div>
          <p className="text-xs text-emerald-200/70 leading-relaxed mb-3">
            {collections.streaming.subtitle}
          </p>
          <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300/80 pt-2 border-t border-white/10">
            <span>{collections.streaming.items.length} entertainment feeds</span>
            <span className="text-amber-400 font-semibold">{selectedSuite === 'streaming' ? '✓ Filtered' : 'Click to filter'}</span>
          </div>
        </div>
      </div>

      {/* Subscriptions Table Card */}
      <Card showContour={true}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <Title>
              <CreditCard className="w-5 h-5 text-lime-400 inline mr-1" />
              <span>Recurring Subscriptions &amp; Milestones Ledger</span>
            </Title>
            <Subtitle>
              Showing {filteredList.length} of {recurring.length} automated obligations &bull; Scope:{' '}
              <span className="text-white font-mono font-semibold">
                {isSingleMonth ? `${activeMonthStr} (1 mo)` : `${summary.monthsCount || 22} Months Continuous`}
              </span>
            </Subtitle>
          </div>

          {/* Quick Suite Chips & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full sm:w-auto min-w-0">
            {/* Suite selector buttons (single-row horizontal rail on mobile) */}
            <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-1 bg-[#08120A] p-1 rounded-xl border border-white/15 w-full sm:w-auto max-w-full">
              {[
                { id: 'all', label: 'All' },
                { id: 'ai', label: `AI (${collections.ai.items.length})` },
                { id: 'health', label: `Health (${collections.health.items.length})` },
                { id: 'streaming', label: `Media (${collections.streaming.items.length})` },
                { id: 'wardrobe', label: `Living (${collections.wardrobe.items.length})` },
                { id: 'annual', label: `Annual (${collections.annual.items.length})` },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setSelectedSuite(btn.id)}
                  className={`px-2.5 py-1.5 text-[11px] rounded-lg font-mono transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                    selectedSuite === btn.id
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'text-emerald-200/70 hover:text-white'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-52 flex-shrink-0">
              <Search className="w-3.5 h-3.5 text-emerald-200/50 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search payee, card or category..."
                className="bg-[#08120A] border border-white/15 text-xs rounded-xl pl-8 pr-3 py-1.5 text-white focus:outline-none focus:border-lime-400 w-full font-mono"
              />
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="mt-4 overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-white/10 text-emerald-200/60 font-mono uppercase tracking-wider">
                <th className="pb-3 font-semibold pl-2">Merchant / Service Provider</th>
                <th className="pb-3 font-semibold">Payment Rail</th>
                <th className="pb-3 font-semibold">Category</th>
                <th className="pb-3 font-semibold text-center">Cadence</th>
                <th className="pb-3 font-semibold text-right">Cadence Rate</th>
                <th className="pb-3 font-semibold text-center">Months Active</th>
                <th className="pb-3 font-semibold text-center">Tx Count</th>
                <th className="pb-3 font-semibold text-right pr-2">
                  {isSingleMonth ? 'Month Outlay' : 'Total Outlay'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {filteredList.map((item, idx) => {
                const isAnnual = item.cadence === 'annual';
                const isHighlight =
                  item.payee.includes('Remedy') ||
                  item.payee.includes('ChatGPT') ||
                  item.payee.includes('Modal') ||
                  item.payee.includes('Platinum');

                return (
                  <tr
                    key={item.payee + idx}
                    className={`hover:bg-white/[0.06] transition-colors ${
                      isHighlight ? 'bg-lime-400/[0.03]' : ''
                    }`}
                  >
                    {/* Payee Name */}
                    <td className="py-3 pl-2 max-w-[280px] truncate">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isAnnual ? 'bg-amber-400' : 'bg-lime-400'
                          }`}
                        />
                        <span className="font-medium text-slate-100 truncate block">
                          {item.payee}
                        </span>
                      </div>
                    </td>

                    {/* Payment Rail Card Chip */}
                    <td className="py-3">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-emerald-100/90">
                        <CreditCard className="w-3 h-3 text-emerald-400/80" />
                        <span className="truncate max-w-[130px]">{item.account || 'Corporate Card'}</span>
                      </span>
                    </td>

                    {/* Category */}
                    <td className="py-3">
                      <Badge
                        color={
                          item.category === 'AI + Tech'
                            ? 'lime'
                            : item.category === 'Health'
                            ? 'emerald'
                            : item.category === 'Medical'
                            ? 'mint'
                            : item.category === 'House Keeping'
                            ? 'amber'
                            : item.category === 'Utility'
                            ? 'emerald'
                            : 'rose'
                        }
                        size="xs"
                      >
                        {item.category}
                      </Badge>
                    </td>

                    {/* Cadence */}
                    <td className="py-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase ${
                          isAnnual
                            ? 'bg-amber-400/15 text-amber-300 border border-amber-400/30'
                            : 'bg-emerald-400/15 text-emerald-300 border border-emerald-400/30'
                        }`}
                      >
                        {isAnnual ? 'Annual' : 'Monthly'}
                      </span>
                    </td>

                    {/* Monthly Avg / Cadence Rate */}
                    <td className="py-3 text-right font-mono font-bold text-white">
                      ${Number(item.avgAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      <span className="text-[10px] text-emerald-200/60 font-sans">
                        {isAnnual ? '/yr avg' : '/mo'}
                      </span>
                    </td>

                    {/* Months Count */}
                    <td className="py-3 text-center font-mono text-emerald-200/80">
                      <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-xs">
                        {item.monthsCount} {item.monthsCount === 1 ? 'mo' : 'mos'}
                      </span>
                    </td>

                    {/* Tx Count */}
                    <td className="py-3 text-center font-mono text-emerald-200/60">
                      {item.txCount} {item.txCount === 1 ? 'tx' : 'txs'}
                    </td>

                    {/* Total Spent */}
                    <td className="py-3 text-right pr-2 font-mono font-bold text-lime-400">
                      ${Number(item.totalSpent).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredList.length === 0 && (
          <div className="py-8 text-center text-emerald-200/50 text-xs font-mono">
            No matching subscriptions or milestones found for active filter
          </div>
        )}
      </Card>

      {/* Dynamic Cost Structure Analysis */}
      <Card showContour={true} className="border-lime-500/25">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-lime-400/10 border border-lime-400/20 text-lime-400 flex-shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-2 w-full">
            <h4 className="text-base font-semibold text-white">Recurring Cost Structure &amp; Protocol Breakdown</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-300 pt-1">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="font-semibold text-lime-400 block mb-1 font-mono uppercase text-[10px] tracking-wider">
                  AI &amp; Developer Stack (${collections.ai.monthly.toFixed(0)}/mo)
                </span>
                <p className="text-emerald-100/80 leading-relaxed text-xs">
                  {collections.ai.items.length > 0
                    ? `${collections.ai.items.length} software & AI subscriptions (${collections.ai.items.slice(0, 4).map((i) => i.payee).join(', ')}) tracked in this scope.`
                    : 'No recurring AI or developer software subscriptions detected in the current scope.'}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="font-semibold text-emerald-400 block mb-1 font-mono uppercase text-[10px] tracking-wider">
                  Health &amp; Wellness (${collections.health.monthly.toFixed(0)}/mo)
                </span>
                <p className="text-emerald-100/80 leading-relaxed text-xs">
                  {collections.health.items.length > 0
                    ? `${collections.health.items.length} recurring health & wellness protocols (${collections.health.items.slice(0, 3).map((i) => i.payee).join(', ')}).`
                    : 'No recurring health or wellness memberships detected in the current scope.'}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="font-semibold text-amber-300 block mb-1 font-mono uppercase text-[10px] tracking-wider">
                  Annual Milestones (${totalAnnualDues.toFixed(0)}/yr)
                </span>
                <p className="text-emerald-100/80 leading-relaxed text-xs">
                  {collections.annual.items.length > 0
                    ? `${collections.annual.items.length} annual dues & memberships (${collections.annual.items.slice(0, 3).map((i) => i.payee).join(', ')}).`
                    : 'No annual-cadence renewals or membership fees detected in the current scope.'}
                </p>
              </div>
            </div>
          </div>
        </div>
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
        />
      )}
    </div>
  );
}
