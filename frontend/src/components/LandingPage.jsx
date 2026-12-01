import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Upload,
  ShieldCheck,
  Sparkles,
  HeartPulse,
  TrendingUp,
  CreditCard,
  Compass,
  Receipt,
  Bot,
  Lock,
  Layers,
  Terminal,
  ExternalLink,
  Palette,
  Github,
  Clock,
  CheckCircle2,
  Star,
  Repeat,
  Cloud,
  Smartphone,
  Gift,
} from 'lucide-react';
import { FUNDTRACK_THEMES } from '../data/themes';
import {
  HERO_COMMAND_TABS,
  CORE_PILLARS,
  PLATFORM_HIGHLIGHTS,
  ENRICHMENT_SAMPLES,
  BANK_CONNECTIONS,
  SAFETY_CERTIFICATIONS,
  SETUP_PATHS,
  LANDING_COPY,
  GITHUB_REPO_URL,
} from '../data/onboardingConfig';

const CHAPTER_META = [
  {
    id: 'pulse',
    label: 'Pulse',
    icon: HeartPulse,
    highlights: [
      { label: 'Money Pulse', value: '84 / 100', tone: 'text-lime-400' },
      { label: 'Top Spike', value: 'Travel +42%', tone: 'text-sky-300' },
      { label: 'Discretionary', value: '76.3%', tone: 'text-emerald-300' },
    ],
  },
  {
    id: 'cashflow',
    label: 'Cashflow',
    icon: TrendingUp,
    highlights: [
      { label: 'Essentials', value: '23.7%', tone: 'text-emerald-300' },
      { label: 'Lifestyle Flex', value: '52.1%', tone: 'text-lime-400' },
      { label: 'Savings Headroom', value: '24.2%', tone: 'text-sky-300' },
    ],
  },
  {
    id: 'habits',
    label: 'Habits',
    icon: Sparkles,
    highlights: [
      { label: 'Little Taps (<$25)', value: '$1,840/yr', tone: 'text-lime-400' },
      { label: 'Groceries Share', value: '41%', tone: 'text-emerald-300' },
      { label: 'Growth & Learning', value: '18%', tone: 'text-sky-300' },
    ],
  },
  {
    id: 'bills',
    label: 'Bills & Cards',
    icon: CreditCard,
    highlights: [
      { label: 'Recurring Run-Rate', value: '$612/mo', tone: 'text-lime-400' },
      { label: 'Price Hikes', value: '2 Flagged', tone: 'text-sky-300' },
      { label: 'Overlaps', value: '1 Detected', tone: 'text-emerald-300' },
    ],
  },
  {
    id: 'future',
    label: 'Future',
    icon: Compass,
    highlights: [
      { label: '5Y Compound', value: '+$48,200', tone: 'text-lime-400' },
      { label: '10Y Compound', value: '+$114,900', tone: 'text-emerald-300' },
      { label: 'Persona', value: 'Tech Founder', tone: 'text-sky-300' },
    ],
  },
  {
    id: 'receipts',
    label: 'Receipts',
    icon: Receipt,
    highlights: [
      { label: 'Instant Search', value: '2,391 txs', tone: 'text-lime-400' },
      { label: 'Rule Override', value: 'Persistent', tone: 'text-emerald-300' },
      { label: 'CSV Export', value: 'Formula-Safe', tone: 'text-sky-300' },
    ],
  },
];

// Concept A 6px Ring strict 6-color cold spectrum
const RING_SEGMENTS = [
  { label: 'Essentials', pct: 26, color: '#A3E635', dash: '132 528', offset: 0 },
  { label: 'Groceries & Food', pct: 22, color: '#4ADE80', dash: '112 528', offset: -138 },
  { label: 'AI + Tech', pct: 18, color: '#2DD4BF', dash: '91 528', offset: -256 },
  { label: 'Travel', pct: 15, color: '#38BDF8', dash: '75 528', offset: -353 },
  { label: 'Health & Looks', pct: 11, color: '#818CF8', dash: '54 528', offset: -434 },
  { label: 'Philanthropy', pct: 8, color: '#E2E8F0', dash: '38 528', offset: -494 },
];

const PILLAR_ICONS = {
  multicard: CreditCard,
  security: Lock,
  automation: Repeat,
  cloud247: Cloud,
  free: Gift,
  mobile: Smartphone,
  design: Layers,
  ai: Bot,
};

function renderConnectionLogo(id) {
  if (id === 'plaid') {
    // Iconic woven 4-diamond Plaid-inspired mark
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(163, 230, 53, 0.12)" stroke="rgba(163, 230, 53, 0.35)" />
        <path
          d="M18 7l5 5-5 5-5-5 5-5zm-6 6l5 5-5 5-5-5 5-5zm12 0l5 5-5 5-5-5 5-5zm-6 6l5 5-5 5-5-5 5-5z"
          fill="none"
          stroke="#A3E635"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === 'simplefin') {
    // Bridge-node emblem for SimpleFIN Bridge / Synci
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(56, 189, 248, 0.12)" stroke="rgba(56, 189, 248, 0.35)" />
        <path
          d="M8 22c3.5-6 16.5-6 20 0M10 22v4M26 22v4M18 17v9"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="18" cy="12" r="2.2" fill="#38BDF8" />
      </svg>
    );
  }
  if (id === 'synci') {
    // Globe-arc emblem for Synci (EU/NZ SimpleFIN protocol)
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(45, 212, 191, 0.12)" stroke="rgba(45, 212, 191, 0.35)" />
        <circle cx="18" cy="18" r="8" fill="none" stroke="#2DD4BF" strokeWidth="1.8" />
        <path d="M10.5 18h15M18 10c2.8 2.4 2.8 13.6 0 16M18 10c-2.8 2.4-2.8 13.6 0 16" fill="none" stroke="#2DD4BF" strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === 'enablebanking') {
    // EU/UK PSD2 Open Banking ring-node emblem
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(129, 140, 248, 0.14)" stroke="rgba(129, 140, 248, 0.38)" />
        <circle cx="18" cy="18" r="7.5" fill="none" stroke="#818CF8" strokeWidth="1.8" strokeDasharray="3.5 2.5" />
        <path d="M14.5 18.2l2.3 2.3 4.7-5" fill="none" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === 'lunchflow') {
    // Global multi-rail flow waves emblem for Lunch Flow
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(45, 212, 191, 0.14)" stroke="rgba(45, 212, 191, 0.38)" />
        <path
          d="M9 14c3-3 6 3 9 0s6 3 9 0M9 22c3-3 6 3 9 0s6 3 9 0"
          fill="none"
          stroke="#2DD4BF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="18" cy="18" r="2" fill="#4ADE80" />
      </svg>
    );
  }
  // Shielded CSV file mark
  return (
    <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="rgba(74, 222, 128, 0.12)" stroke="rgba(74, 222, 128, 0.35)" />
      <path
        d="M12 9h8l5 5v13a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2z"
        fill="none"
        stroke="#4ADE80"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M14 19h8M14 23h5" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function renderSafetyLogo(id) {
  if (id === 'openssf') {
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="rgba(163, 230, 53, 0.12)" stroke="rgba(163, 230, 53, 0.4)" />
        <path d="M16 7l7 3v5c0 4.5-3 8.2-7 9.8-4-1.6-7-5.3-7-9.8v-5l7-3z" fill="none" stroke="#A3E635" strokeWidth="1.7" />
        <path d="M13 16l2 2 4-4" fill="none" stroke="#A3E635" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === 'codeql') {
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="rgba(56, 189, 248, 0.12)" stroke="rgba(56, 189, 248, 0.4)" />
        <path d="M12 12l-4 4 4 4M20 12l4 4-4 4M17.5 10l-3 12" fill="none" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === 'ci') {
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="rgba(74, 222, 128, 0.12)" stroke="rgba(74, 222, 128, 0.4)" />
        <circle cx="16" cy="16" r="6" fill="none" stroke="#4ADE80" strokeWidth="1.8" />
        <path d="M13.5 16l1.8 1.8 3.4-3.6" fill="none" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === 'owasp') {
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="rgba(45, 212, 191, 0.12)" stroke="rgba(45, 212, 191, 0.4)" />
        <rect x="10.5" y="14.5" width="11" height="8" rx="2" fill="none" stroke="#2DD4BF" strokeWidth="1.7" />
        <path d="M13 14.5v-2.2a3 3 0 0 1 6 0v2.2" fill="none" stroke="#2DD4BF" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'csp') {
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="rgba(129, 140, 248, 0.12)" stroke="rgba(129, 140, 248, 0.4)" />
        <path d="M10 11h12v10H10z" fill="none" stroke="#818CF8" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M14 15l2 2 3-3" fill="none" stroke="#818CF8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="rgba(226, 232, 240, 0.1)" stroke="rgba(226, 232, 240, 0.35)" />
      <path d="M10 21V11l4 4 4-4v10M21 11v10" fill="none" stroke="#E2E8F0" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const HABITS_HEATMAP_CELLS = [
  1, 2, 0, 3, 2, 4, 3,
  0, 1, 2, 1, 3, 4, 2,
  2, 0, 1, 2, 4, 3, 1,
  1, 3, 2, 0, 2, 4, 3,
  0, 2, 1, 3, 2, 1, 2,
];

function renderChapterVisual(chapterId, totalSpend, monthsCount, txCount) {
  const avgMonth = Math.round(totalSpend / Math.max(1, monthsCount));

  if (chapterId === 'cashflow') {
    const buckets = [
      { label: 'Essentials & Housing', pct: 23.7, amount: '$2,770', color: '#4ADE80' },
      { label: 'Lifestyle & Flex', pct: 52.1, amount: '$6,090', color: '#A3E635' },
      { label: 'Recurring Bills', pct: 11.4, amount: '$1,330', color: '#2DD4BF' },
      { label: 'Savings Headroom', pct: 24.2, amount: '$2,830', color: '#38BDF8' },
    ];
    return (
      <div data-preview-visual="cashflow" className="w-full space-y-4">
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
          <span className="text-emerald-200/70 uppercase tracking-wider whitespace-nowrap truncate">
            4-Bucket Paycheck Flow
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-sky-300 whitespace-nowrap flex-shrink-0">
            Hide $ Ready
          </span>
        </div>
        <div className="space-y-3">
          {buckets.map((b) => (
            <div key={b.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-emerald-100/90">{b.label}</span>
                <span className="text-white font-semibold">
                  {b.amount} <span className="text-emerald-200/60">({b.pct}%)</span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/5 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(100, b.pct * 1.45)}%`, backgroundColor: b.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (chapterId === 'habits') {
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const tones = [
      'bg-white/5 border-white/5',
      'bg-emerald-900/50 border-emerald-700/30',
      'bg-emerald-600/50 border-emerald-500/40',
      'bg-lime-400/50 border-lime-400/50',
      'bg-lime-400 border-lime-300',
    ];
    return (
      <div data-preview-visual="habits" className="w-full space-y-4">
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
          <span className="text-emerald-200/70 uppercase tracking-wider whitespace-nowrap truncate">
            Spending Rhythm · 7x5
          </span>
          <span className="text-lime-300 whitespace-nowrap flex-shrink-0">Peak: Fri–Sat</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center font-mono text-[10px] text-emerald-200/60">
          {days.map((d, i) => (
            <div key={`${d}-${i}`}>{d}</div>
          ))}
          {HABITS_HEATMAP_CELLS.map((lvl, idx) => (
            <div
              key={idx}
              className={`h-6 rounded-md border ${tones[lvl] || tones[0]}`}
            />
          ))}
        </div>
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-[11px] font-mono">
          <span className="text-emerald-200/70">Little Taps (&lt;$25)</span>
          <span className="text-lime-400 font-bold">$1,840 / yr</span>
        </div>
      </div>
    );
  }

  if (chapterId === 'bills') {
    const bills = [
      { name: 'Equinox Membership', cycle: 'Monthly', amt: '$295', alert: '+$15 hike' },
      { name: 'OpenAI ChatGPT Plus', cycle: 'Monthly', amt: '$20', alert: null },
      { name: 'Spotify Duo', cycle: 'Monthly', amt: '$17', alert: 'Overlap' },
    ];
    return (
      <div data-preview-visual="bills" className="w-full space-y-3.5">
        {/* Mini Wallet Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1C261C] via-[#101710] to-[#060A06] border border-lime-400/40 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-lime-300/80">
              Primary Wallet Card
            </div>
            <div className="text-sm font-bold text-white mt-0.5">Chase Sapphire</div>
          </div>
          <div className="text-right font-mono">
            <div className="text-[10px] text-emerald-200/60">Recurring</div>
            <div className="text-sm font-bold text-lime-400">$612/mo</div>
          </div>
        </div>
        <div className="space-y-2">
          {bills.map((b) => (
            <div
              key={b.name}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-black/30 border border-white/10 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{b.name}</div>
                <div className="text-[10px] font-mono text-emerald-200/60">{b.cycle}</div>
              </div>
              <div className="flex items-center gap-2 font-mono flex-shrink-0">
                {b.alert && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 whitespace-nowrap flex-shrink-0">
                    {b.alert}
                  </span>
                )}
                <span className="font-bold text-white whitespace-nowrap">{b.amt}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (chapterId === 'future') {
    return (
      <div data-preview-visual="future" className="w-full space-y-4">
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
          <span className="text-emerald-200/70 uppercase tracking-wider whitespace-nowrap truncate">
            1Y–10Y Compound Projection
          </span>
          <span className="text-lime-400 font-bold whitespace-nowrap flex-shrink-0">
            +$114,900 @ 10Y
          </span>
        </div>
        <svg viewBox="0 0 320 150" className="w-full h-36">
          <defs>
            <linearGradient id="futureAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A3E635" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#A3E635" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <path
            d="M 16 130 C 90 124, 175 96, 304 22 L 304 138 L 16 138 Z"
            fill="url(#futureAreaGrad)"
          />
          <path
            d="M 16 130 C 90 124, 175 96, 304 22"
            fill="none"
            stroke="#A3E635"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="70" cy="122" r="4" fill="#38BDF8" />
          <circle cx="185" cy="84" r="4" fill="#4ADE80" />
          <circle cx="304" cy="22" r="5" fill="#A3E635" />
        </svg>
        <div className="grid grid-cols-3 gap-2 font-mono text-center text-[11px]">
          <div className="p-2 rounded-xl bg-black/30 border border-white/10">
            <div className="text-emerald-200/60 text-[10px]">1 Year</div>
            <div className="text-sky-300 font-bold">+$8,400</div>
          </div>
          <div className="p-2 rounded-xl bg-black/30 border border-white/10">
            <div className="text-emerald-200/60 text-[10px]">5 Years</div>
            <div className="text-emerald-300 font-bold">+$48,200</div>
          </div>
          <div className="p-2 rounded-xl bg-black/30 border border-white/10">
            <div className="text-emerald-200/60 text-[10px]">10 Years</div>
            <div className="text-lime-400 font-bold">+$114,900</div>
          </div>
        </div>
      </div>
    );
  }

  if (chapterId === 'receipts') {
    const rows = [
      { date: '2026-11-24', payee: 'Met Museum Membership', cat: 'Philanthropy', amt: '$220.00' },
      { date: '2026-11-22', payee: 'OpenAI ChatGPT Pro', cat: 'AI + Tech', amt: '$20.00' },
      { date: '2026-11-18', payee: "Trader Joe's #104", cat: 'Groceries', amt: '$118.40' },
      { date: '2026-11-14', payee: 'Osteria Del Bio', cat: 'Dining out', amt: '$94.50' },
    ];
    return (
      <div data-preview-visual="receipts" className="w-full space-y-3">
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
          <span className="text-emerald-200/70 uppercase tracking-wider whitespace-nowrap truncate">
            Ledger ({txCount.toLocaleString('en-US')} txs)
          </span>
          <span className="px-2 py-0.5 rounded-full bg-lime-400/15 text-lime-300 border border-lime-400/30 whitespace-nowrap flex-shrink-0">
            1-Click Reclassify
          </span>
        </div>
        <div className="space-y-2">
          {rows.map((r) => (
            <div
              key={`${r.date}-${r.payee}`}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{r.payee}</div>
                <div className="text-[10px] font-mono text-emerald-200/60">
                  {r.date} &bull; <span className="text-emerald-300">{r.cat}</span>
                </div>
              </div>
              <span className="font-mono font-bold text-white flex-shrink-0">{r.amt}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: 'pulse' -> Concept A 6px Ring
  return (
    <div data-preview-visual="pulse" className="flex flex-col items-center justify-center w-full">
      <div className="relative w-48 h-48 flex items-center justify-center">
        <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
          <circle
            cx="100"
            cy="100"
            r="84"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="6"
          />
          {RING_SEGMENTS.map((seg) => (
            <circle
              key={seg.label}
              cx="100"
              cy="100"
              r="84"
              fill="none"
              stroke={seg.color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={seg.dash}
              strokeDashoffset={seg.offset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-200/60">
            Concept A &bull; 6px
          </span>
          <span className="text-2xl font-extrabold text-white font-mono mt-0.5">
            ${avgMonth.toLocaleString('en-US')}
          </span>
          <span className="text-[11px] text-emerald-300/80 font-mono">/ month avg</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 mt-4 text-[11px] font-mono">
        {RING_SEGMENTS.map((seg) => (
          <div key={seg.label} className="flex items-center gap-1.5 text-emerald-100/80">
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span className="truncate">{seg.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LandingPage({
  summary,
  themeId = 'obsidian',
  onSelectTheme,
  copyTone = 'pro',
  onChangeCopyTone,
  onLaunchDemo,
  onOpenCsvModal,
  onOpenSetupWizard,
}) {
  const [activeCmdId, setActiveCmdId] = useState('docker');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState('pulse');
  const [activeSampleIdx, setActiveSampleIdx] = useState(0);
  const [bankRegion, setBankRegion] = useState('us');

  const isEli5 = copyTone === 'eli5' || copyTone === 'genz';
  const copy = LANDING_COPY[isEli5 ? 'eli5' : 'pro'];
  const activeSample = ENRICHMENT_SAMPLES[activeSampleIdx] || ENRICHMENT_SAMPLES[0];

  const activeCmd =
    HERO_COMMAND_TABS.find((t) => t.id === activeCmdId) || HERO_COMMAND_TABS[0];
  const activeChapterMeta =
    CHAPTER_META.find((c) => c.id === activeChapterId) || CHAPTER_META[0];
  const activeChapterCopy = copy.chapters[activeChapterMeta.id] || copy.chapters.pulse;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(activeCmd.command);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  const totalSpend = summary?.totalSpend || 257219;
  const txCount = summary?.txCount || 2391;
  const monthsCount = summary?.monthsCount || 22;

  const topPillars = CORE_PILLARS.slice(0, 4);
  const morePillars = CORE_PILLARS.slice(4);

  return (
    <div className="min-h-screen text-slate-100 flex flex-col antialiased selection:bg-lime-400 selection:text-neutral-950 relative overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#08120A]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-shrink-0">
            <span className="font-extrabold tracking-tight text-white text-base sm:text-2xl font-sans whitespace-nowrap">
              FUNDTRACK
            </span>
            <span className="hidden sm:inline-block text-[10px] uppercase font-mono tracking-widest px-2.5 py-0.5 rounded-full bg-white/10 text-lime-300 border border-white/15 whitespace-nowrap flex-shrink-0">
              v1.0.0
            </span>
          </div>

          <nav className="hidden xl:flex items-center gap-5 text-xs font-medium text-emerald-200/70">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap">
              Why FundTrack
            </a>
            <a href="#how-to-start" className="hover:text-white transition-colors whitespace-nowrap">
              How to Start
            </a>
            <a href="#preview" className="hover:text-white transition-colors whitespace-nowrap">
              Preview
            </a>
            <a href="#security" className="hover:text-white transition-colors whitespace-nowrap">
              Security
            </a>
            <a href="./docs/" className="hover:text-white transition-colors whitespace-nowrap">
              Docs
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            {/* Dev Mode vs Like I'm 5 Copy Tone Switcher */}
            {onChangeCopyTone && (
              <div
                className="flex items-center p-0.5 rounded-xl bg-white/5 border border-white/15 text-[10px] sm:text-[11px] font-semibold"
                role="group"
                aria-label="Language style toggle"
              >
                <button
                  type="button"
                  onClick={() => onChangeCopyTone('pro')}
                  className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    !isEli5
                      ? 'bg-lime-400 text-neutral-950 font-bold'
                      : 'text-emerald-200/70 hover:text-white'
                  }`}
                >
                  Dev Mode
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCopyTone('eli5')}
                  className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    isEli5
                      ? 'bg-lime-400 text-neutral-950 font-bold'
                      : 'text-emerald-200/70 hover:text-white'
                  }`}
                >
                  Like I&apos;m 5
                </button>
              </div>
            )}

            {/* Compact 4-Theme Dot Switcher */}
            <div className="hidden xl:flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/5 border border-white/10">
              <Palette className="w-3.5 h-3.5 text-lime-400 mr-1" />
              {FUNDTRACK_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTheme(t.id)}
                  title={t.name}
                  aria-label={`Switch theme to ${t.name}`}
                  className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                    themeId === t.id
                      ? 'scale-110 border-white ring-2 ring-lime-400/50'
                      : 'border-white/25 opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: t.swatches[2] }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenSetupWizard}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-emerald-100 transition-all cursor-pointer whitespace-nowrap"
            >
              <Terminal className="w-3.5 h-3.5 text-lime-400" />
              <span>Setup Wizard</span>
            </button>

            <button
              type="button"
              onClick={() => onLaunchDemo('pulse')}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-[11px] sm:text-xs font-bold text-neutral-950 whitespace-nowrap transition-all cursor-pointer"
            >
              <span className="sm:hidden">Demo</span>
              <span className="hidden sm:inline">Launch Demo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-20">
        {/* 1. EDITORIAL SPLIT HERO + LIVE ENRICHMENT & COMMAND BAR */}
        <section className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Column: Editorial Headline, CTAs & Proof Strip */}
              <div className="lg:col-span-7 space-y-6 text-left min-w-0">
                {/* Mobile: single-row horizontal swipe rail of eyebrow pills; Desktop: unified single-line pill */}
                <div className="flex sm:hidden items-center flex-nowrap overflow-x-auto no-scrollbar gap-2">
                  {copy.eyebrow.split(' · ').map((segment, idx) => (
                    <span
                      key={segment}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/15 text-[11px] font-mono text-emerald-200 flex-shrink-0 whitespace-nowrap"
                    >
                      {idx === 0 && <ShieldCheck className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />}
                      <span>{segment}</span>
                    </span>
                  ))}
                </div>
                <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/15 text-xs font-mono text-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                  <span className="whitespace-nowrap">{copy.eyebrow}</span>
                </div>

                <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-extrabold tracking-tight text-white leading-[1.06]">
                  {copy.heroTitleLead}
                  <span className="block mt-3 text-lg sm:text-2xl xl:text-[28px] font-extrabold tracking-tight text-lime-400 leading-snug">
                    {copy.heroTitleHighlight}
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-emerald-200/75 max-w-2xl leading-relaxed">
                  {copy.heroSubtitle}
                </p>

                {/* Dual Primary CTAs + Subtle Sandbox Link */}
                <div className="space-y-3 pt-1">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => onLaunchDemo('pulse')}
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 sm:py-3.5 rounded-2xl bg-lime-400 hover:bg-lime-300 text-sm font-bold text-neutral-950 shadow-lg transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span>{copy.ctaDemo}</span>
                      <ArrowRight className="w-4 h-4 flex-shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={onOpenSetupWizard}
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 sm:py-3.5 rounded-2xl bg-[#0D1A10]/95 hover:bg-[#132516] border border-lime-400/40 text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Terminal className="w-4 h-4 text-lime-400 flex-shrink-0" />
                      <span>{copy.ctaSecondary}</span>
                    </button>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={onOpenCsvModal}
                      className="inline-flex items-start gap-1.5 text-left text-xs font-medium text-emerald-300/80 hover:text-lime-300 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-lime-400 flex-shrink-0 mt-0.5" />
                      <span>{copy.csvTrialLink}</span>
                    </button>
                  </div>
                </div>

                {/* Crisp 4-Stat Proof Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10 font-mono">
                  <div className="pt-2">
                    <div className="text-base font-bold text-white">1 or 100+ Cards</div>
                    <div className="text-[11px] text-emerald-200/60">Unified Ledger</div>
                  </div>
                  <div className="pt-2">
                    <div className="text-base font-bold text-lime-400">$0 / mo</div>
                    <div className="text-[11px] text-emerald-200/60">24/7 Private Cloud</div>
                  </div>
                  <div className="pt-2">
                    <div className="text-base font-bold text-white">BYO AI Key</div>
                    <div className="text-[11px] text-emerald-200/60">Gemini · Claude · GPT</div>
                  </div>
                  <div className="pt-2">
                    <div className="text-base font-bold text-emerald-300">100% Yours</div>
                    <div className="text-[11px] text-emerald-200/60">Zero Telemetry</div>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Raw-to-Verified Enrichment & BYO-AI Card */}
              <div
                data-testid="enrichment-preview"
                className="lg:col-span-5 rounded-[28px] border border-white/15 bg-[#0D1A10]/95 backdrop-blur-xl p-5 sm:p-6 shadow-2xl space-y-4 min-w-0"
              >
                <div className="flex items-center justify-between gap-2 flex-nowrap">
                  <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider sm:tracking-widest text-lime-400 whitespace-nowrap truncate">
                    Live Enrichment Pipeline
                  </span>
                  <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-emerald-200 whitespace-nowrap flex-shrink-0">
                    Raw &rarr; Verified Record
                  </span>
                </div>

                <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-2">
                  {ENRICHMENT_SAMPLES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSampleIdx(idx)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
                        idx === activeSampleIdx
                          ? 'bg-lime-400 text-neutral-950 font-bold'
                          : 'bg-white/5 text-emerald-200/75 hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      {s.card}
                    </button>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 space-y-1">
                  <div className="text-[10px] font-mono uppercase text-emerald-200/50">
                    1. Messy Bank Descriptor
                  </div>
                  <div className="text-xs font-mono text-amber-300/90 truncate">
                    {activeSample.raw}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#132516]/90 border border-lime-400/35 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase text-lime-300 whitespace-nowrap">
                      2. Structured, Verified Record
                    </span>
                    <span className="text-sm font-mono font-bold text-white whitespace-nowrap flex-shrink-0">
                      {activeSample.amount}
                    </span>
                  </div>

                  <div>
                    <div className="text-base font-bold text-white">{activeSample.merchant}</div>
                    <div className="text-xs font-mono text-emerald-200/75 mt-0.5">
                      {activeSample.card}
                    </div>
                  </div>

                  <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-2 text-[11px] font-mono">
                    <span className="px-2.5 py-0.5 rounded-full bg-lime-400/15 border border-lime-400/35 text-lime-300 flex-shrink-0 whitespace-nowrap">
                      {activeSample.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/15 text-emerald-100 flex-shrink-0 whitespace-nowrap">
                      {activeSample.tag}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-black/35 border border-white/10 text-[11px] font-mono overflow-x-auto no-scrollbar">
                  <div className="flex items-center gap-2 text-emerald-200/80 flex-shrink-0 whitespace-nowrap">
                    <Bot className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                    <span>AI Agent Layer (Your API Key):</span>
                  </div>
                  <span className="text-lime-300 font-semibold flex-shrink-0 whitespace-nowrap">
                    Gemini · Claude · OpenAI
                  </span>
                </div>
              </div>
            </div>

          {/* orca.dev-style Tabbed 1-Click Copy Command Bar */}
          <div className="max-w-4xl mx-auto text-left">
            <div className="rounded-[24px] border border-white/15 bg-[#0D1A10]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
              {/* Tabs */}
              <div className="flex items-center flex-nowrap justify-between gap-2 px-4 py-2.5 border-b border-white/10 bg-black/25 overflow-x-auto no-scrollbar">
                <div className="flex items-center flex-nowrap gap-2">
                  {HERO_COMMAND_TABS.map((tab) => {
                    const active = tab.id === activeCmdId;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveCmdId(tab.id);
                          setCopiedCmd(false);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-all cursor-pointer ${
                          active
                            ? 'bg-lime-400 text-neutral-950'
                            : 'text-emerald-200/70 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <span className="hidden sm:inline-block text-[10px] font-mono text-emerald-300/80 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 whitespace-nowrap flex-shrink-0">
                  {activeCmd.badge}
                </span>
              </div>

              {/* Command Line */}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 font-mono text-xs sm:text-sm text-emerald-100 overflow-x-auto no-scrollbar whitespace-nowrap">
                  <span className="text-lime-400 select-none mr-2">$</span>
                  <span>{activeCmd.command}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  aria-label="Copy command"
                  className="flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-all cursor-pointer"
                >
                  {copiedCmd ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-lime-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-lime-400" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* Caption + Setup Wizard link */}
              <div className="px-4 sm:px-5 pb-3.5 pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-emerald-200/60 border-t border-white/5">
                <span>{isEli5 ? activeCmd.captionEli5 : activeCmd.caption}</span>
                <button
                  type="button"
                  onClick={onOpenSetupWizard}
                  className="inline-flex items-center gap-1 text-lime-300 hover:text-lime-200 font-medium whitespace-nowrap cursor-pointer self-start sm:self-auto"
                >
                  <span>{copy.wizardLink}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. 8 RANKED CORE VALUE PILLARS (#1 Multi-Card -> #8 AI) */}
        <section id="features" className="space-y-6">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-lime-400">
              {copy.pillarsEyebrow}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
              {copy.pillarsHeading}
            </h2>
          </div>

          {/* Top 4 Priority Pillars (#01 Multi-Card, #02 Security, #03 Automation, #04 24/7 Cloud) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {topPillars.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.id] || Lock;
              const content = isEli5 ? pillar.eli5 : pillar.pro;
              return (
                <div
                  key={pillar.id}
                  className="rounded-[28px] border border-lime-400/25 bg-[#0D1A10]/95 p-6 sm:p-7 space-y-3.5 shadow-xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center text-lime-400 flex-shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-lime-300 whitespace-nowrap flex-shrink-0">
                      {content.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{content.title}</h3>
                  <p className="text-xs text-emerald-200/75 leading-relaxed">{content.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Pillars #04 - #07 (Free for Everyone, Mobile, Modern Design, Works With AI) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {morePillars.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.id] || Sparkles;
              const content = isEli5 ? pillar.eli5 : pillar.pro;
              return (
                <div
                  key={pillar.id}
                  className="rounded-[24px] border border-white/10 bg-[#0D1A10]/90 p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-lime-400 flex-shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-mono text-emerald-300/80 whitespace-nowrap flex-shrink-0">
                      {content.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{content.title}</h3>
                  <p className="text-xs text-emerald-200/70 leading-relaxed">{content.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2B. TRUSTED BANK CONNECTIONS WITH US / EU REGION SWITCH */}
        <section id="connections" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-lime-400">
                {copy.connectionsEyebrow}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                {copy.connectionsHeading}
              </h2>
            </div>

            {/* Clean US/CA vs EU/UK Switcher */}
            <div
              className="inline-flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-1 p-1 rounded-2xl bg-white/5 border border-white/15 self-start md:self-auto flex-shrink-0 max-w-full"
              role="group"
              aria-label="Bank region selector"
            >
              <button
                type="button"
                onClick={() => setBankRegion('us')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                  bankRegion === 'us'
                    ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                    : 'text-emerald-200/75 hover:text-white'
                }`}
              >
                US &amp; Canada
              </button>
              <button
                type="button"
                onClick={() => setBankRegion('eu')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                  bankRegion === 'eu'
                    ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                    : 'text-emerald-200/75 hover:text-white'
                }`}
              >
                Europe &amp; UK
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {BANK_CONNECTIONS.filter((c) => c.regions.includes(bankRegion)).map((conn) => (
              <div
                key={conn.id}
                role="button"
                tabIndex={0}
                onClick={conn.id === 'csv' ? onOpenCsvModal : onOpenSetupWizard}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    (conn.id === 'csv' ? onOpenCsvModal : onOpenSetupWizard)?.();
                  }
                }}
                className={`rounded-[24px] border p-5 space-y-3 transition-colors cursor-pointer hover:border-lime-400/45 ${
                  conn.id === 'plaid' || conn.id === 'enablebanking'
                    ? 'border-lime-400/35 bg-[#132516]/85'
                    : 'border-white/10 bg-[#0D1A10]/95'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0">{renderConnectionLogo(conn.id)}</div>
                    <h3 className="text-base font-bold text-white leading-snug">
                      {conn.name}
                    </h3>
                  </div>
                  {conn.pricingUrl && (
                    <a
                      href={conn.pricingUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={conn.pricingLabel}
                      onClick={(e) => e.stopPropagation()}
                      className="p-1.5 rounded-lg text-emerald-200/50 hover:text-lime-300 hover:bg-white/5 transition-colors flex-shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div>
                  <span className="inline-flex items-center text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/5 border border-white/15 text-emerald-200 w-fit">
                    {conn.tag}
                  </span>
                </div>
                <div className="text-xs font-mono text-lime-300 leading-relaxed">
                  {conn.priceBadge}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. HOW TO START — FOOLPROOF 3-OPTION LAUNCHPAD */}
        <section
          id="how-to-start"
          className="rounded-[32px] border border-white/15 bg-[#0D1A10]/95 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-lime-400">
                {copy.onboardingEyebrow}
              </span>
              <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
                {copy.onboardingHeading}
              </h2>
            </div>
            <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-2">
              <button
                type="button"
                onClick={onOpenSetupWizard}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Open Step-by-Step Guide</span>
              </button>
              <button
                type="button"
                onClick={onOpenCsvModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                <span>Try 10s CSV Sandbox</span>
              </button>
            </div>
          </div>

          {/* 3 Simple Starting Options */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SETUP_PATHS.map((path) => (
              <div
                key={path.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${
                  path.recommended
                    ? 'bg-[#132516]/80 border-lime-400/35'
                    : 'bg-black/25 border-white/10'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center flex-nowrap justify-between overflow-x-auto no-scrollbar gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-200 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full flex-shrink-0 whitespace-nowrap">
                      <Clock className="w-3 h-3 text-lime-400 flex-shrink-0" />
                      <span>Est. {path.estimatedTime}</span>
                    </span>
                    {path.recommended && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-lime-400/15 text-lime-300 border border-lime-400/30 flex-shrink-0 whitespace-nowrap">
                        <Star className="w-2.5 h-2.5 fill-lime-400 text-lime-400 flex-shrink-0" />
                        <span>Recommended</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {isEli5 ? path.eli5Title : path.proTitle}
                    </h3>
                    <p className="text-xs text-emerald-200/70 mt-1 leading-relaxed">
                      {isEli5 ? path.eli5Desc : path.proDesc}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300/80">
                      What you need ({path.cost})
                    </div>
                    <ul className="space-y-1">
                      {path.needs.map((req) => (
                        <li
                          key={req}
                          className="flex items-start gap-1.5 text-[11px] text-emerald-100/85"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-lime-400 flex-shrink-0 mt-0.5" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={path.id === 'sandbox' ? onOpenCsvModal : onOpenSetupWizard}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    path.recommended
                      ? 'bg-lime-400 hover:bg-lime-300 text-neutral-950'
                      : 'bg-white/5 hover:bg-white/10 border border-white/15 text-white'
                  }`}
                >
                  <span>
                    {path.id === 'sandbox' ? 'Try in Browser Now' : 'Show Me Step-by-Step'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 4. CHERRY ON TOP: INTERACTIVE 4-THEME & 6-PAGE STORY PREVIEW */}
        <section id="preview" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-lime-400">
                {copy.previewEyebrow}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                {copy.previewHeading}
              </h2>
            </div>

            {/* 4-Theme Live Morph Switcher */}
            <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-2">
              {FUNDTRACK_THEMES.map((t) => {
                const selected = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t.id)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
                      selected
                        ? 'bg-white/10 border-lime-400/50 text-white'
                        : 'bg-[#0D1A10]/90 border-white/10 text-emerald-200/70 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/30 flex-shrink-0"
                      style={{ backgroundColor: t.swatches[2] }}
                    />
                    <span>{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* App Window Frame */}
          <div className="rounded-[32px] border border-white/15 bg-[#0D1A10]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
            {/* Chapter Tabs Bar */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 bg-black/25 flex items-center flex-nowrap justify-between gap-4 overflow-x-auto no-scrollbar">
              <div className="flex items-center flex-nowrap gap-2">
                {CHAPTER_META.map((ch) => {
                  const Icon = ch.icon;
                  const active = ch.id === activeChapterId;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setActiveChapterId(ch.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-all cursor-pointer ${
                        active
                          ? 'bg-lime-400 text-neutral-950'
                          : 'text-emerald-200/70 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{ch.label}</span>
                    </button>
                  );
                })}
              </div>
              <span className="hidden lg:inline-block text-[11px] font-mono text-emerald-200/60 whitespace-nowrap flex-shrink-0">
                Demo Dataset: {monthsCount} mos &bull; {txCount.toLocaleString('en-US')} txs &bull; $
                {Math.round(totalSpend).toLocaleString('en-US')}
              </span>
            </div>

            {/* Preview Body */}
            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left: Dynamic Chapter-Specific Visual */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-[24px] bg-black/25 border border-white/10 min-h-[290px]">
                {renderChapterVisual(activeChapterMeta.id, totalSpend, monthsCount, txCount)}
              </div>

              {/* Right: Chapter Details */}
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-lime-300 whitespace-nowrap">
                  <span>Chapter: {activeChapterMeta.label}</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {activeChapterCopy.headline}
                </h3>
                <p className="text-sm text-emerald-200/70 leading-relaxed">
                  {activeChapterCopy.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {activeChapterMeta.highlights.map((h) => (
                    <div
                      key={h.label}
                      className="p-3.5 rounded-2xl bg-black/30 border border-white/10"
                    >
                      <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-200/60">
                        {h.label}
                      </div>
                      <div className={`text-base font-bold font-mono mt-1 ${h.tone}`}>
                        {h.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onLaunchDemo(activeChapterMeta.id)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Open {activeChapterMeta.label} in Live Demo</span>
                    <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4B. EXTENSIBLE PLATFORM HIGHLIGHTS (AI INBOX, DUCKDB CLI, TAURI 2, PLUGIN SDK) */}
        <section id="platform" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-lime-400">
                v1.2 Shipped · Ready for v2.0
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
                Extensible Local-First Platform
              </h2>
            </div>
            <span className="text-[11px] font-mono text-emerald-200/60">
              100% backward compatible · zero vendor lock-in
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PLATFORM_HIGHLIGHTS.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-white/10 bg-[#0D1A10]/90 flex flex-col gap-2.5"
              >
                <span className="self-start text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lime-400/15 text-lime-300 border border-lime-400/30">
                  {item.badge}
                </span>
                <h3 className="text-sm font-bold text-white">
                  {isEli5 ? item.titleEli5 : item.titlePro}
                </h3>
                <p className="text-xs text-emerald-200/70 leading-relaxed">
                  {isEli5 ? item.descEli5 : item.descPro}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. SAFETY & SECURITY CERTIFICATION LOGOS */}
        <section id="security" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-lime-400">
                Audited &amp; Openly Verifiable
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
                Safety &amp; Security Certifications
              </h2>
            </div>
            <span className="text-[11px] font-mono text-emerald-200/60">
              Click any badge to inspect the live report
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SAFETY_CERTIFICATIONS.map((cert) => (
              <a
                key={cert.id}
                href={cert.href}
                target="_blank"
                rel="noreferrer"
                className="p-4 rounded-2xl border border-white/10 bg-[#0D1A10]/90 hover:border-lime-400/45 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {renderSafetyLogo(cert.id)}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white truncate">{cert.title}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-lime-400/15 text-lime-300 border border-lime-400/30 flex-shrink-0 whitespace-nowrap">
                        {cert.metric}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-200/65 truncate mt-0.5">
                      {cert.subtitle}
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-lime-400 flex-shrink-0" />
              </a>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#08120A]/90 py-8 px-4 sm:px-6 lg:px-8 text-xs text-emerald-200/50 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-extrabold text-white text-base tracking-tight font-sans whitespace-nowrap">
              FUNDTRACK
            </span>
            <span>&bull; Living Expense Intelligence &bull; Open Source (MIT)</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 font-mono text-[11px] text-emerald-300/70">
            <a href="./docs/" className="text-lime-300 hover:text-lime-200 underline underline-offset-4">
              Documentation
            </a>
            <span>&bull;</span>
            <span>100% Data Sovereignty &bull; Zero Telemetry</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
