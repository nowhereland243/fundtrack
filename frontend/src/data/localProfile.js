/**
 * Local-only profile, Life Moment tags, and Manual APR storage.
 * Stored strictly in browser localStorage — never sent to any remote server.
 */

const PROFILE_KEY = 'fundtrack_local_profile_v1';
const LIFE_MOMENTS_KEY = 'fundtrack_life_moments_v1';
const MANUAL_APRS_KEY = 'fundtrack_manual_aprs_v1';

export const DEFAULT_LOCAL_PROFILE = {
  monthlyTakeHome: null,
  liquidCash: null,
  hourlyRate: null,
  hideAmounts: false,
  creditScore: null,
  creditScoreMonth: null,
  creditLimitTotal: null,
  carriedCards: [],
};

export const DEMO_CARRIED_CARDS = [
  {
    id: 'demo-chase-sapphire',
    account: 'Chase Sapphire',
    balance: 2100,
    apr: 21.9,
    minPayment: 45,
    dueDay: 15,
    promoEnds: '',
  },
  {
    id: 'demo-amex-blue-cash',
    account: 'Amex Blue Cash',
    balance: 700,
    apr: 0,
    minPayment: 35,
    dueDay: 22,
    promoEnds: '2027-08',
  },
];

export const DEMO_LOCAL_PROFILE = {
  monthlyTakeHome: 12500,
  liquidCash: 28500,
  hourlyRate: 75,
  hideAmounts: false,
  creditScore: 748,
  creditScoreMonth: 'Nov',
  creditLimitTotal: 45000,
  carriedCards: DEMO_CARRIED_CARDS,
};

function safeStorageGet(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeStorageSet(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function sanitizeCarriedCards(cards) {
  if (!Array.isArray(cards)) return [];
  return cards
    .filter((c) => c && typeof c === 'object' && String(c.account || '').trim())
    .map((c, idx) => ({
      id: String(c.id || `card-${idx}-${String(c.account).toLowerCase().replace(/[^a-z0-9]/g, '')}`),
      account: String(c.account).trim(),
      balance: Math.max(0, Number(c.balance) || 0),
      apr: Math.max(0, Number(c.apr) || 0),
      minPayment: Math.max(0, Number(c.minPayment) || 0),
      dueDay:
        c.dueDay !== null && c.dueDay !== undefined && Number(c.dueDay) >= 1 && Number(c.dueDay) <= 31
          ? Math.round(Number(c.dueDay))
          : null,
      promoEnds: c.promoEnds ? String(c.promoEnds).trim() : '',
    }));
}

export function loadLocalProfile() {
  const parsed = safeStorageGet(PROFILE_KEY, null);
  if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_LOCAL_PROFILE };
  const rawScore = parsed.creditScore !== null && parsed.creditScore !== undefined ? Number(parsed.creditScore) : null;
  return {
    monthlyTakeHome:
      parsed.monthlyTakeHome !== null && parsed.monthlyTakeHome !== undefined && Number(parsed.monthlyTakeHome) > 0
        ? Number(parsed.monthlyTakeHome)
        : null,
    liquidCash:
      parsed.liquidCash !== null && parsed.liquidCash !== undefined && Number(parsed.liquidCash) >= 0
        ? Number(parsed.liquidCash)
        : null,
    hourlyRate:
      parsed.hourlyRate !== null && parsed.hourlyRate !== undefined && Number(parsed.hourlyRate) > 0
        ? Number(parsed.hourlyRate)
        : null,
    hideAmounts: Boolean(parsed.hideAmounts),
    creditScore: rawScore !== null && rawScore >= 300 && rawScore <= 850 ? Math.round(rawScore) : null,
    creditScoreMonth: parsed.creditScoreMonth ? String(parsed.creditScoreMonth).trim() : null,
    creditLimitTotal:
      parsed.creditLimitTotal !== null && parsed.creditLimitTotal !== undefined && Number(parsed.creditLimitTotal) > 0
        ? Number(parsed.creditLimitTotal)
        : null,
    carriedCards: sanitizeCarriedCards(parsed.carriedCards),
  };
}

export function saveLocalProfile(profile) {
  const rawScore =
    profile?.creditScore !== null && profile?.creditScore !== undefined && profile?.creditScore !== ''
      ? Number(profile.creditScore)
      : null;
  const clean = {
    monthlyTakeHome:
      profile?.monthlyTakeHome !== null && profile?.monthlyTakeHome !== undefined && Number(profile.monthlyTakeHome) > 0
        ? Number(profile.monthlyTakeHome)
        : null,
    liquidCash:
      profile?.liquidCash !== null && profile?.liquidCash !== undefined && Number(profile.liquidCash) >= 0 && profile.liquidCash !== ''
        ? Number(profile.liquidCash)
        : null,
    hourlyRate:
      profile?.hourlyRate !== null && profile?.hourlyRate !== undefined && Number(profile.hourlyRate) > 0
        ? Number(profile.hourlyRate)
        : null,
    hideAmounts: Boolean(profile?.hideAmounts),
    creditScore: rawScore !== null && rawScore >= 300 && rawScore <= 850 ? Math.round(rawScore) : null,
    creditScoreMonth: profile?.creditScoreMonth ? String(profile.creditScoreMonth).trim() : null,
    creditLimitTotal:
      profile?.creditLimitTotal !== null && profile?.creditLimitTotal !== undefined && Number(profile.creditLimitTotal) > 0
        ? Number(profile.creditLimitTotal)
        : null,
    carriedCards: sanitizeCarriedCards(profile?.carriedCards),
  };
  safeStorageSet(PROFILE_KEY, clean);
  return clean;
}

export function loadLifeMoments() {
  const parsed = safeStorageGet(LIFE_MOMENTS_KEY, []);
  return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
}

export function saveLifeMoments(idSet) {
  const arr = Array.from(idSet instanceof Set ? idSet : []);
  safeStorageSet(LIFE_MOMENTS_KEY, arr);
  return new Set(arr);
}

export function loadManualAprs() {
  const parsed = safeStorageGet(MANUAL_APRS_KEY, {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function saveManualAprs(aprsMap) {
  const clean = aprsMap && typeof aprsMap === 'object' ? aprsMap : {};
  safeStorageSet(MANUAL_APRS_KEY, clean);
  return clean;
}
