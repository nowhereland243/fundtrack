/**
 * Dynamic Wallet Card Catalog for FundTrack (Zero-PII OSS Edition)
 * Dynamically builds wallet cards from unique `tx.account` values in transactions
 * and styles each card by issuer keyword.
 */

const ISSUER_THEMES = [
  {
    id: 'ramp',
    match: (acc) => acc.includes('ramp'),
    issuer: 'Ramp',
    brand: 'Ramp',
    tierLabel: 'VISA CORPORATE',
    network: 'VISA Corporate',
    chipType: 'platinum',
    policyType: 'Commercial Corporate Charge Line',
    spendingLimit: 'Dynamic Commercial Limit',
    bgGradient: 'from-[#1C261C] via-[#101710] to-[#060A06]',
    borderStyle: 'border-lime-400/50',
    textColor: 'text-white',
    subtextColor: 'text-lime-200/80',
    accentColor: '#A3E635',
    badgeBg: 'bg-lime-400 text-neutral-950 font-black',
    watermarkColor: 'rgba(163, 230, 53, 0.12)',
    benefit: 'Automated Expense Controls · Virtual Cards',
  },
  {
    id: 'mercury',
    match: (acc) => acc.includes('mercury') || acc.includes(' io'),
    issuer: 'Mercury',
    brand: 'Mercury IO',
    tierLabel: 'MERCURY IO',
    network: 'Mastercard',
    chipType: 'silver',
    policyType: 'Venture & Founder Corporate Line',
    spendingLimit: 'Dynamic Operating Cap',
    bgGradient: 'from-[#231A35] via-[#161022] to-[#0A0710]',
    borderStyle: 'border-purple-400/40',
    textColor: 'text-white',
    subtextColor: 'text-purple-200/80',
    accentColor: '#C084FC',
    badgeBg: 'bg-purple-500 text-white',
    watermarkColor: 'rgba(192, 132, 252, 0.10)',
    benefit: 'Treasury Cashback · Startup Operating Rail',
  },
  {
    id: 'robinhood',
    match: (acc) => acc.includes('robinhood'),
    issuer: 'Robinhood',
    brand: 'Robinhood Gold',
    tierLabel: 'GOLD EDITION',
    network: 'VISA Signature',
    chipType: 'gold',
    policyType: 'Rewards Revolving Line',
    spendingLimit: 'Revolving Credit Line',
    bgGradient: 'from-[#2D2411] via-[#1E1709] to-[#0D0A03]',
    borderStyle: 'border-amber-400/60',
    textColor: 'text-amber-100',
    subtextColor: 'text-amber-200/80',
    accentColor: '#F59E0B',
    badgeBg: 'bg-amber-400 text-neutral-950 font-black',
    watermarkColor: 'rgba(245, 158, 11, 0.12)',
    benefit: 'Flat Cashback · Zero Foreign Transaction Fee',
  },
  {
    id: 'venmo',
    match: (acc) => acc.includes('venmo'),
    issuer: 'Venmo',
    brand: 'Venmo',
    tierLabel: 'SOCIAL REWARDS',
    network: 'Mastercard',
    chipType: 'silver',
    policyType: 'Consumer Social Rewards Line',
    spendingLimit: 'Revolving Credit Line',
    bgGradient: 'from-[#008CFF] via-[#0066CC] to-[#003D7A]',
    borderStyle: 'border-blue-400/50',
    textColor: 'text-white',
    subtextColor: 'text-sky-100/80',
    accentColor: '#38BDF8',
    badgeBg: 'bg-sky-400 text-slate-950 font-black',
    watermarkColor: 'rgba(255, 255, 255, 0.12)',
    benefit: 'Auto-Top Spend Category Cashback',
  },
  {
    id: 'amex_gold',
    match: (acc) => (acc.includes('amex') || acc.includes('american express')) && acc.includes('gold'),
    issuer: 'American Express',
    brand: 'Amex',
    tierLabel: 'GOLD',
    network: 'American Express',
    chipType: 'gold',
    policyType: 'Charge Card · Preferred Rewards',
    spendingLimit: 'Dynamic Charge Line',
    bgGradient: 'from-[#FDE68A] via-[#F59E0B] to-[#D97706]',
    borderStyle: 'border-amber-300',
    textColor: 'text-amber-950',
    subtextColor: 'text-amber-900/80',
    accentColor: '#D97706',
    badgeBg: 'bg-amber-950 text-amber-100',
    watermarkColor: 'rgba(180, 83, 9, 0.10)',
    benefit: '4x Dining & Supermarkets · 3x Flights',
  },
  {
    id: 'amex_blue',
    match: (acc) => (acc.includes('amex') || acc.includes('american express')) && acc.includes('blue'),
    issuer: 'American Express',
    brand: 'Amex',
    tierLabel: 'BLUE CASH',
    network: 'American Express',
    chipType: 'silver',
    policyType: 'Cashback Revolving Credit Line',
    spendingLimit: 'Revolving Credit Line',
    bgGradient: 'from-[#0284C7] via-[#0369A1] to-[#0C4A6E]',
    borderStyle: 'border-sky-300/60',
    textColor: 'text-white',
    subtextColor: 'text-sky-100/80',
    accentColor: '#38BDF8',
    badgeBg: 'bg-sky-400 text-slate-950 font-black',
    watermarkColor: 'rgba(56, 189, 248, 0.12)',
    benefit: 'Supermarket & Transit Cashback',
  },
  {
    id: 'amex',
    match: (acc) => acc.includes('amex') || acc.includes('american express') || acc.includes('platinum'),
    issuer: 'American Express',
    brand: 'Amex',
    tierLabel: 'PLATINUM',
    network: 'American Express',
    chipType: 'platinum',
    policyType: 'No Pre-Set Spending Limit',
    spendingLimit: 'Dynamic Charge Line',
    bgGradient: 'from-[#E2E8F0] via-[#CBD5E1] to-[#94A3B8]',
    borderStyle: 'border-white/70',
    textColor: 'text-slate-900',
    subtextColor: 'text-slate-700',
    accentColor: '#38BDF8',
    badgeBg: 'bg-slate-900 text-white',
    watermarkColor: 'rgba(30, 41, 59, 0.08)',
    benefit: '5x Flights & Hotels · Global Lounge Access',
  },
  {
    id: 'chase_ink',
    match: (acc) => acc.includes('chase') && (acc.includes('ink') || acc.includes('business') || acc.includes('biz')),
    issuer: 'Chase',
    brand: 'Chase',
    tierLabel: 'INK BUSINESS',
    network: 'VISA Business',
    chipType: 'gold',
    policyType: 'Commercial Cloud & SaaS Line',
    spendingLimit: 'Commercial Credit Line',
    bgGradient: 'from-[#111827] via-[#064E3B] to-[#022C22]',
    borderStyle: 'border-emerald-400/50',
    textColor: 'text-white',
    subtextColor: 'text-emerald-200/80',
    accentColor: '#34D399',
    badgeBg: 'bg-emerald-500 text-neutral-950 font-black',
    watermarkColor: 'rgba(52, 211, 153, 0.08)',
    benefit: '3x Software, Cloud & Telecommunications',
  },
  {
    id: 'chase_debit',
    match: (acc) => acc.includes('chase') && (acc.includes('checking') || acc.includes('debit')),
    issuer: 'Chase',
    brand: 'Chase',
    tierLabel: 'CHECKING / DEBIT',
    network: 'VISA Debit',
    chipType: 'silver',
    policyType: 'Liquid Checking Settlement',
    spendingLimit: 'Liquid Checking Balance',
    bgGradient: 'from-[#124285] via-[#0D3268] to-[#071E42]',
    borderStyle: 'border-blue-300/30',
    textColor: 'text-white',
    subtextColor: 'text-blue-200/80',
    accentColor: '#60A5FA',
    badgeBg: 'bg-blue-500 text-white',
    watermarkColor: 'rgba(255, 255, 255, 0.08)',
    benefit: 'Direct ACH & Primary Cash Liquidity',
  },
  {
    id: 'chase',
    match: (acc) => acc.includes('chase') || acc.includes('sapphire') || acc.includes('freedom'),
    issuer: 'Chase',
    brand: 'Chase',
    tierLabel: acc => (acc.includes('freedom') ? 'FREEDOM' : 'SAPPHIRE RESERVE'),
    network: 'VISA Infinite',
    chipType: 'silver',
    policyType: 'Primary Dining & Travel Reserve',
    spendingLimit: 'Revolving Credit Line',
    bgGradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0B1120]',
    borderStyle: 'border-blue-400/50',
    textColor: 'text-white',
    subtextColor: 'text-blue-200/80',
    accentColor: '#60A5FA',
    badgeBg: 'bg-blue-500 text-white',
    watermarkColor: 'rgba(56, 189, 248, 0.10)',
    benefit: '3x Travel & Dining · Primary Rental Coverage',
  },
  {
    id: 'boa',
    match: (acc) => acc.includes('boa') || acc.includes('bofa') || acc.includes('bank of america'),
    issuer: 'Bank of America',
    brand: 'Bank of America',
    tierLabel: (acc) => (acc.includes('checking') || acc.includes('debit') ? 'ADVANTAGE CHECKING' : 'PREFERRED REWARDS'),
    network: (acc) => (acc.includes('checking') || acc.includes('debit') ? 'Debit / ACH' : 'Mastercard'),
    chipType: 'silver',
    policyType: 'Preferred Rewards & Core Settlement',
    spendingLimit: 'Dynamic Account Line',
    bgGradient: 'from-[#1E293B] via-[#7F1D1D] to-[#450A0A]',
    borderStyle: 'border-rose-400/40',
    textColor: 'text-white',
    subtextColor: 'text-rose-200/80',
    accentColor: '#FB7185',
    badgeBg: 'bg-rose-500 text-white',
    watermarkColor: 'rgba(255, 255, 255, 0.08)',
    benefit: 'Preferred Rewards · Core ACH & Living',
  },
  {
    id: 'citi',
    match: (acc) => acc.includes('citi') || acc.includes('strata') || acc.includes('double cash'),
    issuer: 'Citi',
    brand: 'Citi',
    tierLabel: (acc) => (acc.includes('strata') ? 'STRATA PREMIER' : 'DOUBLE CASH'),
    network: 'Mastercard',
    chipType: 'silver',
    policyType: 'Flat Cashback & Travel Points',
    spendingLimit: 'Revolving Credit Line',
    bgGradient: 'from-[#0284C7] via-[#0F172A] to-[#020617]',
    borderStyle: 'border-cyan-400/40',
    textColor: 'text-white',
    subtextColor: 'text-cyan-200/80',
    accentColor: '#22D3EE',
    badgeBg: 'bg-cyan-400 text-neutral-950 font-black',
    watermarkColor: 'rgba(56, 189, 248, 0.12)',
    benefit: '2% Flat Cashback / 3x Travel & Groceries',
  },
  {
    id: 'capital_one',
    match: (acc) => acc.includes('capital one') || acc.includes('venture') || acc.includes('savor'),
    issuer: 'Capital One',
    brand: 'Capital One',
    tierLabel: (acc) => (acc.includes('savor') ? 'SAVOR' : 'VENTURE X'),
    network: 'VISA Infinite',
    chipType: 'platinum',
    policyType: 'Premium Travel & Dining Line',
    spendingLimit: 'Revolving Credit Line',
    bgGradient: 'from-[#18181B] via-[#09090B] to-[#000000]',
    borderStyle: 'border-slate-500/50',
    textColor: 'text-slate-100',
    subtextColor: 'text-slate-300/80',
    accentColor: '#94A3B8',
    badgeBg: 'bg-slate-200 text-slate-950 font-black',
    watermarkColor: 'rgba(255, 255, 255, 0.06)',
    benefit: 'Zero FX Fees · Priority Pass Lounge Access',
  },
  {
    id: 'apple',
    match: (acc, pm) => acc.includes('apple') || pm.includes('apple'),
    issuer: 'Apple',
    brand: 'Apple Card',
    tierLabel: 'TITANIUM',
    network: 'Mastercard',
    chipType: 'silver',
    policyType: 'Apple Pay Titanium Line',
    spendingLimit: 'Daily Cash Credit Line',
    bgGradient: 'from-[#F8FAFC] via-[#E2E8F0] to-[#CBD5E1]',
    borderStyle: 'border-white/80',
    textColor: 'text-neutral-800',
    subtextColor: 'text-neutral-600',
    accentColor: '#171717',
    badgeBg: 'bg-neutral-900 text-white',
    watermarkColor: 'rgba(0, 0, 0, 0.05)',
    benefit: '2% Daily Cash via Apple Pay',
  },
];

const DEFAULT_LUXURY_THEME = {
  id: 'obsidian_emerald',
  issuer: 'Private Rail',
  brand: 'FundTrack Rail',
  tierLabel: 'VERIFIED ACCOUNT',
  network: 'VISA',
  chipType: 'silver',
  policyType: 'Connected Financial Account',
  spendingLimit: 'Synced Rail Balance',
  bgGradient: 'from-[#0F2417] via-[#0A180F] to-[#050C07]',
  borderStyle: 'border-emerald-400/35',
  textColor: 'text-white',
  subtextColor: 'text-emerald-200/80',
  accentColor: '#4ADE80',
  badgeBg: 'bg-lime-400 text-neutral-950 font-black',
  watermarkColor: 'rgba(74, 222, 128, 0.10)',
  benefit: 'Real-Time Categorization & Forensic Tracking',
};

function extractSafeLast4(accountName) {
  const match = String(accountName || '').match(/\((\d{4})\)\s*$/);
  return match ? match[1] : '••••';
}

function slugifyId(name, index) {
  const slug = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return slug || `account_${index + 1}`;
}

/**
 * Resolve rich visual styling for any account name + optional paymentMethod.
 */
export function resolveCardTheme(accountName = '', paymentMethod = '') {
  const acc = String(accountName || '').toLowerCase();
  const pm = String(paymentMethod || '').toLowerCase();
  const matched = ISSUER_THEMES.find((t) => t.match(acc, pm)) || DEFAULT_LUXURY_THEME;

  const tierLabel =
    typeof matched.tierLabel === 'function' ? matched.tierLabel(acc) : matched.tierLabel;
  const network =
    typeof matched.network === 'function' ? matched.network(acc) : matched.network;
  const last4 = extractSafeLast4(accountName);
  const displayName = accountName || 'Primary Account';

  return {
    id: slugifyId(displayName, 0),
    name: displayName,
    issuer: matched.issuer,
    brand: matched.brand,
    productFullName: displayName,
    tierLabel,
    last4,
    cardNumber: last4 !== '••••' ? `•••• •••• •••• ${last4}` : '•••• •••• •••• ••••',
    network,
    chipType: matched.chipType,
    policyType: matched.policyType,
    spendingLimit: matched.spendingLimit,
    bgGradient: matched.bgGradient,
    borderStyle: matched.borderStyle,
    textColor: matched.textColor,
    subtextColor: matched.subtextColor,
    accentColor: matched.accentColor,
    badgeBg: matched.badgeBg,
    watermarkColor: matched.watermarkColor,
    benefit: matched.benefit,
  };
}

/**
 * Dynamically builds the wallet card catalog from unique `tx.account` values
 * present in `allTransactions`, ordered by total transaction volume descending.
 */
export function buildCardCatalogFromTransactions(allTransactions = []) {
  if (!Array.isArray(allTransactions) || allTransactions.length === 0) {
    return [];
  }

  const volumeByAccount = new Map();
  for (const tx of allTransactions) {
    const accountName = (tx?.account || '').trim();
    if (!accountName) continue;
    const prev = volumeByAccount.get(accountName) || 0;
    volumeByAccount.set(accountName, prev + (Number(tx.amount) || 0));
  }

  const sortedAccounts = Array.from(volumeByAccount.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([accountName]) => accountName);

  return sortedAccounts.map((accountName, index) => {
    const theme = resolveCardTheme(accountName);
    return {
      ...theme,
      id: `${slugifyId(accountName, index)}_${index}`,
    };
  });
}
