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

export function loadLocalProfile() {
  const parsed = safeStorageGet(PROFILE_KEY, null);
  if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_LOCAL_PROFILE };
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
  };
}

export function saveLocalProfile(profile) {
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
