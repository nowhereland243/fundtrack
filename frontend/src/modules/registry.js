/**
 * Internal Analytical Module Registry (Phase 11).
 * Separates FundTrack Core from optional, toggleable analytical modules
 * across the 6-page Story Architecture.
 */

const MODULES_STORAGE_KEY = 'fundtrack_enabled_modules_v1';

export const CORE_MODULES = [
  {
    id: 'pulse-overview',
    title: 'Pulse Overview & Donut Rings',
    chapter: 'pulse',
    tier: 'core',
    defaultEnabled: true,
    description: 'Concept A 6-color cold spectrum breakdown, Top-4 drivers, and Month Pace.',
  },
  {
    id: 'cashflow-peaks',
    title: 'Cashflow & Paycheck Flow',
    chapter: 'cashflow',
    tier: 'core',
    defaultEnabled: true,
    description: 'Monthly burn trends, Paycheck Sankey, and One-Offs vs. Everyday.',
  },
  {
    id: 'receipts-ledger',
    title: 'Receipts & Reclassification',
    chapter: 'receipts',
    tier: 'core',
    defaultEnabled: true,
    description: 'Full transaction ledger, Life Moment tagging, and instant reclassification.',
  },
];

export const OPTIONAL_MODULES = [
  {
    id: 'alert-inbox',
    title: 'Open Alerts & Watch Next Bill',
    chapter: 'pulse',
    tier: 'optional',
    defaultEnabled: true,
    description: 'Deterministic price hikes, 3-day duplicate charges, and coverage lag alerts.',
  },
  {
    id: 'spending-rhythm',
    title: 'Spending Rhythm & Little Taps',
    chapter: 'habits',
    tier: 'optional',
    defaultEnabled: true,
    description: 'Day-of-week cadence heatmap and annualized <$25 habit totals.',
  },
  {
    id: 'card-payoff',
    title: 'Card Payoff & Renewal Audit',
    chapter: 'bills',
    tier: 'optional',
    defaultEnabled: true,
    description: 'Auto-APR payoff planner, quiet price hikes, and overlapping subscriptions.',
  },
  {
    id: 'long-horizon-future',
    title: 'What This Turns Into & World View',
    chapter: 'future',
    tier: 'optional',
    defaultEnabled: true,
    description: '1Y/5Y/10Y compounding simulator and behavioral persona intelligence.',
  },
];

export function loadEnabledModules() {
  const defaults = {};
  [...CORE_MODULES, ...OPTIONAL_MODULES].forEach((m) => {
    defaults[m.id] = m.defaultEnabled;
  });
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(MODULES_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    const merged = { ...defaults };
    OPTIONAL_MODULES.forEach((m) => {
      if (typeof parsed[m.id] === 'boolean') {
        merged[m.id] = parsed[m.id];
      }
    });
    return merged;
  } catch {
    return defaults;
  }
}

export function saveEnabledModules(map) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MODULES_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore storage errors
  }
  return map;
}
