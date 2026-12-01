/**
 * Deterministic Alert Inbox, Coverage Gap Detector, and AI Patch/Claims Parser.
 * Runs 100% deterministically in-browser on `fullHorizonData` so LLMs never hallucinate math.
 */

const ALERT_STATE_KEY = 'fundtrack_alert_state_v1';

const DEFAULT_ALERT_STATE = {
  dismissed: [],
  watchedBills: {},
};

function safeGet(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeSet(key, val) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch {
    return false;
  }
}

export function normalizeMerchantKey(payee) {
  return String(payee || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function loadAlertState() {
  const raw = safeGet(ALERT_STATE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return { dismissed: [], watchedBills: {} };
  }
  return {
    dismissed: Array.isArray(raw.dismissed) ? raw.dismissed.map(String) : [],
    watchedBills: raw.watchedBills && typeof raw.watchedBills === 'object' ? { ...raw.watchedBills } : {},
  };
}

export function saveAlertState(state) {
  const clean = {
    dismissed: Array.isArray(state?.dismissed) ? state.dismissed.map(String) : [],
    watchedBills: state?.watchedBills && typeof state.watchedBills === 'object' ? state.watchedBills : {},
  };
  safeSet(ALERT_STATE_KEY, clean);
  return clean;
}

function parseIsoDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function computeCoverageGaps(data, staleDays = 14) {
  const allTxs = Array.isArray(data?.allTransactions) ? data.allTransactions : [];
  const accMap = new Map();
  let overallLatest = null;

  for (const tx of allTxs) {
    const dt = parseIsoDate(tx?.date);
    if (!dt) continue;
    const acc = String(tx.account || 'Primary Account');
    if (!overallLatest || dt > overallLatest) overallLatest = dt;
    const cur = accMap.get(acc) || { first: dt, last: dt, count: 0 };
    if (dt < cur.first) cur.first = dt;
    if (dt > cur.last) cur.last = dt;
    cur.count += 1;
    accMap.set(acc, cur);
  }

  if (!overallLatest) {
    return {
      asOf: null,
      latestMonth: null,
      partialLatestMonth: false,
      latestMonthDaysCovered: 0,
      accounts: [],
      staleAccounts: [],
      hasGaps: false,
    };
  }

  const msPerDay = 86400000;
  const accounts = [];
  const staleAccounts = [];

  for (const [accName, st] of [...accMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const lagDays = Math.round((overallLatest.getTime() - st.last.getTime()) / msPerDay);
    const stale = lagDays >= staleDays;
    const row = {
      account: accName,
      firstDate: st.first.toISOString().slice(0, 10),
      lastDate: st.last.toISOString().slice(0, 10),
      txCount: st.count,
      lagDays,
      stale,
    };
    accounts.push(row);
    if (stale) staleAccounts.push(row);
  }

  const latestIso = overallLatest.toISOString().slice(0, 10);
  const daysCovered = overallLatest.getUTCDate();
  const partialLatestMonth = daysCovered < 20;

  return {
    asOf: latestIso,
    latestMonth: latestIso.slice(0, 7),
    partialLatestMonth,
    latestMonthDaysCovered: daysCovered,
    accounts,
    staleAccounts,
    hasGaps: staleAccounts.length > 0 || partialLatestMonth,
  };
}

export function computeOpenAlerts(data, alertState = DEFAULT_ALERT_STATE) {
  const allTxs = Array.isArray(data?.allTransactions) ? data.allTransactions : [];
  const recurring = Array.isArray(data?.recurringSubscriptions) ? data.recurringSubscriptions : [];
  const dismissedSet = new Set(alertState?.dismissed || []);
  const watchedBills = alertState?.watchedBills || {};

  const alerts = [];
  const recurringKeys = new Set(recurring.map((r) => normalizeMerchantKey(r.payee)));
  const txsByMerchant = new Map();

  for (const tx of allTxs) {
    const dt = parseIsoDate(tx?.date);
    if (!dt) continue;
    const mKey = normalizeMerchantKey(tx?.payee || tx?.merchantName);
    if (!mKey) continue;
    if (!txsByMerchant.has(mKey)) txsByMerchant.set(mKey, []);
    txsByMerchant.get(mKey).push({ dt, tx });
  }

  // 1. Adjacent-cycle price hikes on recurring subscriptions (>= 5% and >= $1)
  for (const [mKey, entries] of txsByMerchant.entries()) {
    if (!recurringKeys.has(mKey) || entries.length < 2) continue;
    entries.sort((a, b) => a.dt.getTime() - b.dt.getTime());
    const prev = entries[entries.length - 2];
    const curr = entries[entries.length - 1];
    const prevAmt = Math.round((Number(prev.tx.amount) || 0) * 100) / 100;
    const currAmt = Math.round((Number(curr.tx.amount) || 0) * 100) / 100;
    const diff = Math.round((currAmt - prevAmt) * 100) / 100;
    if (prevAmt > 0 && diff >= 1.0) {
      const pct = Math.round((diff / prevAmt) * 1000) / 10;
      if (pct >= 5.0) {
        const payee = curr.tx.payee || 'Recurring Merchant';
        const alertId = `price_hike:${mKey}:${curr.tx.date}`;
        if (!dismissedSet.has(alertId)) {
          alerts.push({
            alertId,
            type: 'price_hike',
            severity: 'medium',
            title: `${payee} increased by $${diff.toFixed(2)} (+${pct}%)`,
            summary: `Charged $${currAmt.toFixed(2)} on ${curr.tx.date} vs. $${prevAmt.toFixed(2)} on ${prev.tx.date}.`,
            payee,
            category: curr.tx.category || 'Subscriptions',
            account: curr.tx.account || 'Primary Account',
            currentAmount: currAmt,
            deltaAmount: diff,
            annualizedImpact: Math.round(diff * 12 * 100) / 100,
            date: curr.tx.date,
          });
        }
      }
    }
  }

  // 2. Duplicate charges (same merchant + same amount >= $1 within 3 days on same account)
  const dupBuckets = new Map();
  for (const tx of allTxs) {
    const dt = parseIsoDate(tx?.date);
    const amt = Math.round((Number(tx?.amount) || 0) * 100) / 100;
    if (!dt || amt < 1.0) continue;
    const mKey = normalizeMerchantKey(tx?.payee || tx?.merchantName);
    const accKey = String(tx?.account || '').trim().toLowerCase();
    const bucketKey = `${mKey}|${amt.toFixed(2)}|${accKey}`;
    if (!dupBuckets.has(bucketKey)) dupBuckets.set(bucketKey, []);
    dupBuckets.get(bucketKey).push({ dt, tx });
  }

  const msPerDay = 86400000;
  for (const [, items] of dupBuckets.entries()) {
    if (items.length < 2) continue;
    items.sort((a, b) => a.dt.getTime() - b.dt.getTime());
    for (let i = 1; i < items.length; i += 1) {
      const d1 = items[i - 1];
      const d2 = items[i];
      const daysApart = Math.round((d2.dt.getTime() - d1.dt.getTime()) / msPerDay);
      if (daysApart <= 3) {
        const amt = Math.round((Number(d2.tx.amount) || 0) * 100) / 100;
        const payee = d2.tx.payee || 'Merchant';
        const mKey = normalizeMerchantKey(payee);
        const alertId = `duplicate_charge:${mKey}:${amt.toFixed(2)}:${d2.tx.date}`;
        if (!dismissedSet.has(alertId)) {
          alerts.push({
            alertId,
            type: 'duplicate_charge',
            severity: 'high',
            title: `Possible duplicate: ${payee} ($${amt.toFixed(2)})`,
            summary: `Two $${amt.toFixed(2)} charges posted ${daysApart} day(s) apart (${d1.tx.date} & ${d2.tx.date}).`,
            payee,
            category: d2.tx.category || 'Shopping',
            account: d2.tx.account || 'Primary Account',
            currentAmount: amt,
            date: d2.tx.date,
          });
        }
        break;
      }
    }
  }

  // 3. Watched bills ("Watch next bill" renewal check)
  for (const [mKey, watch] of Object.entries(watchedBills)) {
    const entries = txsByMerchant.get(mKey) || [];
    const latest = entries.length > 0 ? entries[entries.length - 1] : null;
    const billedAfterWatch = latest && watch.createdAt && latest.tx.date >= String(watch.createdAt).slice(0, 10);
    const alertId = `watched_bill:${mKey}`;
    if (!dismissedSet.has(alertId)) {
      alerts.push({
        alertId,
        type: 'watched_bill',
        severity: billedAfterWatch ? 'high' : 'low',
        title: billedAfterWatch
          ? `Watched bill posted again: ${watch.merchant}`
          : `Watching next bill: ${watch.merchant}`,
        summary: billedAfterWatch
          ? `Charged $${Number(latest.tx.amount || 0).toFixed(2)} on ${latest.tx.date} after marking "${watch.action}".`
          : `Monitoring next cycle for ${watch.merchant} (${watch.action || 'cancel'}).`,
        payee: watch.merchant,
        category: latest?.tx?.category || 'Subscriptions',
        account: latest?.tx?.account || 'Primary Account',
        currentAmount: watch.expectedAmount ?? (latest ? Number(latest.tx.amount) : null),
        date: latest?.tx?.date || String(watch.createdAt || '').slice(0, 10),
        isWatched: true,
      });
    }
  }

  const coverage = computeCoverageGaps(data);
  if (coverage.hasGaps) {
    const staleNames = coverage.staleAccounts.map((a) => a.account).slice(0, 3).join(', ');
    const summaryParts = [];
    if (coverage.staleAccounts.length > 0) {
      summaryParts.push(`${coverage.staleAccounts.length} account(s) lag latest data (${staleNames})`);
    }
    if (coverage.partialLatestMonth) {
      summaryParts.push(`${coverage.latestMonth} covers ${coverage.latestMonthDaysCovered} days so far`);
    }
    const alertId = `coverage_gap:${coverage.asOf || 'latest'}`;
    if (!dismissedSet.has(alertId)) {
      alerts.push({
        alertId,
        type: 'coverage_gap',
        severity: 'low',
        title: 'Statement coverage gap detected',
        summary: summaryParts.join(' · ') + '.',
        payee: staleNames || coverage.latestMonth || 'Coverage',
        category: 'Coverage',
        account: staleNames || 'All Accounts',
        date: coverage.asOf || '',
      });
    }
  }

  const severityRank = { high: 0, medium: 1, low: 2 };
  alerts.sort((a, b) => (severityRank[a.severity] ?? 3) - (severityRank[b.severity] ?? 3));
  return { alerts, coverage };
}

export function parseFundTrackFencedBlocks(text) {
  if (typeof text !== 'string') {
    return { patches: [], claims: [], errors: ['Input must be text.'] };
  }
  const regex = /```(fundtrack-patch|fundtrack-claims)\s*\n([\s\S]*?)```/gi;
  const patches = [];
  const claims = [];
  const errors = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    const kind = match[1].toLowerCase();
    const body = match[2].trim();
    if (!body) continue;
    try {
      const parsed = JSON.parse(body);
      const items = Array.isArray(parsed)
        ? parsed
        : kind === 'fundtrack-patch' && Array.isArray(parsed?.operations)
        ? parsed.operations
        : kind === 'fundtrack-claims' && Array.isArray(parsed?.claims)
        ? parsed.claims
        : [parsed];
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        if (kind === 'fundtrack-patch') patches.push(item);
        else claims.push(item);
      }
    } catch (err) {
      errors.push(`Invalid JSON in ${kind}: ${err instanceof Error ? err.message : 'parse error'}`);
    }
  }

  return { patches, claims, errors };
}

export function verifyFundTrackClaims(claims, analyticsData, toleranceUsd = 1.0) {
  const safeClaims = Array.isArray(claims) ? claims : [];
  const summary = analyticsData?.summary || {};
  const months = Array.isArray(analyticsData?.months) ? analyticsData.months : [];
  const subs = Array.isArray(analyticsData?.recurringSubscriptions) ? analyticsData.recurringSubscriptions : [];

  const catTotals = new Map();
  for (const m of months) {
    for (const c of m.categories || []) {
      const key = String(c.name || '').toLowerCase();
      catTotals.set(key, (catTotals.get(key) || 0) + (Number(c.amount) || 0));
    }
  }

  const results = [];
  let verifiedCount = 0;
  let mismatchCount = 0;

  safeClaims.forEach((claim, idx) => {
    if (!claim || typeof claim !== 'object') return;
    const metric = String(claim.metric || '').trim().toLowerCase();
    const category = String(claim.category || '').trim();
    const claimedNum = Number(claim.value ?? claim.claimed);
    if (!Number.isFinite(claimedNum)) {
      results.push({ index: idx, metric: metric || 'unknown', status: 'invalid', reason: 'Missing numeric value' });
      mismatchCount += 1;
      return;
    }

    let actual = null;
    if (metric === 'total_spend') {
      actual = category ? catTotals.get(category.toLowerCase()) || 0 : Number(summary.totalSpend || 0);
    } else if (metric === 'monthly_average') {
      const mCount = Math.max(1, months.length);
      actual = category
        ? (catTotals.get(category.toLowerCase()) || 0) / mCount
        : Number(summary.avgMonthlySpend || 0);
    } else if (metric === 'category_spend') {
      actual = catTotals.get(category.toLowerCase()) || 0;
    } else if (metric === 'subscription_count') {
      actual = subs.length;
    } else if (metric === 'subscription_annual') {
      actual = subs.reduce((acc, s) => acc + (Number(s.annualized) || (Number(s.avgAmount) || 0) * 12), 0);
    } else {
      results.push({ index: idx, metric, claimed: claimedNum, status: 'unsupported' });
      return;
    }

    const actualRounded = Math.round(actual * 100) / 100;
    const claimedRounded = Math.round(claimedNum * 100) / 100;
    const diff = Math.round(Math.abs(claimedRounded - actualRounded) * 100) / 100;
    const tol = metric === 'subscription_count' ? 0 : toleranceUsd;
    const ok = diff <= tol;
    if (ok) verifiedCount += 1;
    else mismatchCount += 1;

    results.push({
      index: idx,
      metric,
      category: category || null,
      claimed: claimedRounded,
      actual: actualRounded,
      diff,
      status: ok ? 'verified' : 'mismatch',
    });
  });

  return {
    totalClaims: results.length,
    verifiedCount,
    mismatchCount,
    allVerified: mismatchCount === 0 && verifiedCount > 0,
    results,
  };
}
