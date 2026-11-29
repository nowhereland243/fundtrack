/**
 * Pure, deterministic Young-Adult Financial Health Engine (Phase 6).
 * Zero DOM dependencies so it can be unit-tested directly in Node.
 * Strictly ZERO guessed or synthetic Credit Score calculations.
 */

const ROUND2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * 1. Month Pace (Flex-Only Burn-Down) — Wave 1
 */
export function computeMonthPace(activeTxs = [], fullHorizonMonths = [], dateFilter = { mode: 'all' }) {
  const targetMonth =
    dateFilter?.mode === 'month' && dateFilter?.month
      ? dateFilter.month
      : [...fullHorizonMonths].sort((a, b) => a.month.localeCompare(b.month)).slice(-1)[0]?.month || '';

  if (!targetMonth) {
    return null;
  }

  const [y, m] = targetMonth.split('-').map(Number);
  const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;

  const monthTxs = activeTxs.filter((t) => (t.month || (t.date || '').slice(0, 7)) === targetMonth);
  const flexTxs = monthTxs.filter((t) => Boolean(t.isDiscretionary));
  const flexSpent = ROUND2(flexTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0));

  // Full-horizon flex baseline (excluding targetMonth if >1 month exists so comparison is fair)
  const baselineMonths = fullHorizonMonths.filter((item) => item.month !== targetMonth);
  const sourceMonths = baselineMonths.length > 0 ? baselineMonths : fullHorizonMonths;
  const flexBaseline =
    sourceMonths.length > 0
      ? ROUND2(sourceMonths.reduce((s, item) => s + (Number(item.discretionary) || 0), 0) / sourceMonths.length)
      : flexSpent;

  // Determine latest day with activity in targetMonth (or full daysInMonth for completed past months)
  let maxDay = 0;
  monthTxs.forEach((t) => {
    const d = Number((t.date || '').slice(8, 10));
    if (d > maxDay) maxDay = d;
  });
  const dayOfMonth = maxDay > 0 ? Math.min(maxDay, daysInMonth) : daysInMonth;
  const isCompletedMonth = dayOfMonth >= daysInMonth - 2;
  const effectiveElapsedDays = isCompletedMonth ? daysInMonth : Math.max(dayOfMonth, 1);

  const projectedMonthEnd = ROUND2((flexSpent / effectiveElapsedDays) * daysInMonth);
  const deltaPct = flexBaseline > 0 ? Math.round(((projectedMonthEnd - flexBaseline) / flexBaseline) * 100) : 0;

  let status = 'calm';
  if (deltaPct >= 15) status = 'hot';
  else if (deltaPct >= 3) status = 'warm';

  const daysRemaining = Math.max(daysInMonth - effectiveElapsedDays, 0);
  const remainingBudget = Math.max(flexBaseline - flexSpent, 0);
  const dailyAllowanceRemaining = daysRemaining > 0 ? ROUND2(remainingBudget / daysRemaining) : 0;

  return {
    month: targetMonth,
    flexSpent,
    flexBaseline,
    dayOfMonth: effectiveElapsedDays,
    daysInMonth,
    isCompletedMonth,
    projectedMonthEnd,
    deltaPct,
    status,
    dailyAllowanceRemaining,
  };
}

/**
 * 2. Spending Rhythm — Wave 1
 * 1M mode: 7x5 Calendar Heatmap; Multi-M mode: 7-Day Avg Bars
 */
export function computeSpendingRhythm(activeTxs = [], dateFilter = { mode: 'all' }) {
  const uniqueMonths = Array.from(
    new Set(activeTxs.map((t) => t.month || (t.date || '').slice(0, 7)).filter(Boolean))
  ).sort();

  const isSingleMonth = dateFilter?.mode === 'month' || uniqueMonths.length === 1;
  const targetMonth = (dateFilter?.mode === 'month' && dateFilter?.month) || uniqueMonths[0] || '';

  if (isSingleMonth && targetMonth) {
    const [y, m] = targetMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const firstWeekday = new Date(y, m - 1, 1).getDay(); // 0=Sun..6=Sat

    const dayTotals = {};
    const dayCounts = {};
    activeTxs.forEach((t) => {
      if ((t.month || (t.date || '').slice(0, 7)) !== targetMonth) return;
      const d = Number((t.date || '').slice(8, 10));
      if (!d) return;
      dayTotals[d] = (dayTotals[d] || 0) + (Number(t.amount) || 0);
      dayCounts[d] = (dayCounts[d] || 0) + 1;
    });

    const values = Object.values(dayTotals);
    const maxDaySpend = values.length > 0 ? Math.max(...values) : 0;
    let peakDay = null;
    let zeroSpendDays = 0;

    const cells = [];
    for (let pad = 0; pad < firstWeekday; pad++) {
      cells.push({ day: null, empty: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const spend = ROUND2(dayTotals[d] || 0);
      const count = dayCounts[d] || 0;
      if (spend === 0) zeroSpendDays += 1;
      if (!peakDay || spend > peakDay.spend) {
        peakDay = { day: d, date: `${targetMonth}-${String(d).padStart(2, '0')}`, spend, count };
      }
      let level = 0;
      if (spend > 0 && maxDaySpend > 0) {
        const ratio = spend / maxDaySpend;
        level = ratio >= 0.75 ? 4 : ratio >= 0.45 ? 3 : ratio >= 0.2 ? 2 : 1;
      }
      cells.push({
        day: d,
        date: `${targetMonth}-${String(d).padStart(2, '0')}`,
        spend,
        count,
        level,
        empty: false,
      });
    }

    return {
      mode: 'calendar',
      month: targetMonth,
      cells,
      maxDaySpend: ROUND2(maxDaySpend),
      peakDay,
      zeroSpendDays,
    };
  }

  // Multi-month 7-day average bars (Mon..Sun)
  const LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon..Sun
  const totals = [0, 0, 0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const distinctDates = [new Set(), new Set(), new Set(), new Set(), new Set(), new Set(), new Set()];

  activeTxs.forEach((t) => {
    if (!t.date) return;
    const [yy, mm, dd] = t.date.split('-').map(Number);
    if (!yy || !mm || !dd) return;
    const dow = new Date(yy, mm - 1, dd).getDay();
    totals[dow] += Number(t.amount) || 0;
    counts[dow] += 1;
    distinctDates[dow].add(t.date);
  });

  const days = ORDER.map((dow) => {
    const activeDayOccurrences = Math.max(distinctDates[dow].size, 1);
    return {
      day: LABELS[dow],
      totalSpend: ROUND2(totals[dow]),
      avgSpend: ROUND2(totals[dow] / activeDayOccurrences),
      txCount: counts[dow],
    };
  });

  const sortedByAvg = [...days].sort((a, b) => b.avgSpend - a.avgSpend);
  return {
    mode: 'weekday',
    days,
    peakDay: sortedByAvg[0] || null,
    calmestDay: sortedByAvg[sortedByAvg.length - 1] || null,
  };
}

/**
 * 3. Little Taps, Big Total (<$25 transactions) — Wave 1
 */
export function computeLittleTaps(activeTxs = [], monthsCount = 1) {
  const safeMonths = Math.max(1, Number(monthsCount) || 1);
  const totalPortfolioSpend = activeTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const smallTxs = activeTxs.filter((t) => {
    const amt = Number(t.amount) || 0;
    return amt > 0 && amt < 25;
  });

  const total = ROUND2(smallTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0));
  const monthlyAvg = ROUND2(total / safeMonths);
  const annualized = ROUND2(monthlyAvg * 12);
  const pctOfTotal = totalPortfolioSpend > 0 ? ROUND2((total / totalPortfolioSpend) * 100) : 0;

  const merchantMap = {};
  smallTxs.forEach((t) => {
    const payee = t.payee || t.merchantName || 'Unknown';
    if (!merchantMap[payee]) {
      merchantMap[payee] = { payee, count: 0, total: 0 };
    }
    merchantMap[payee].count += 1;
    merchantMap[payee].total += Number(t.amount) || 0;
  });

  const topMerchants = Object.values(merchantMap)
    .map((m) => ({
      payee: m.payee,
      count: m.count,
      total: ROUND2(m.total),
      avg: ROUND2(m.total / m.count),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return {
    count: smallTxs.length,
    total,
    monthlyAvg,
    annualized,
    pctOfTotal,
    topMerchants,
  };
}

/**
 * 4. Quiet Price Hikes & Dynamic Overlaps — Wave 1
 */
const OVERLAP_CLUSTERS = [
  {
    cluster: 'Streaming Video',
    pattern: /\b(netflix|hulu|max|hbo|disney|youtube tv|peacock|paramount|apple tv|criterion)\b/i,
  },
  {
    cluster: 'Music & Audio',
    pattern: /\b(spotify|apple music|tidal|audible|sirius|pandora|soundcloud)\b/i,
  },
  {
    cluster: 'AI & Productivity',
    pattern: /\b(openai|chatgpt|anthropic|claude|perplexity|cursor|midjourney|runway|elevenlabs|notion|grammarly)\b/i,
  },
  {
    cluster: 'Cloud & Dev',
    pattern: /\b(icloud|google one|dropbox|github|vercel|linear|figma|aws|cloudflare|modal|replicate)\b/i,
  },
  {
    cluster: 'Fitness & Wellness',
    pattern: /\b(equinox|peloton|whoop|classpass|soulcycle|remedy place|one medical|mindful|planet fitness)\b/i,
  },
  {
    cluster: 'Delivery & Mobility',
    pattern: /\b(uber one|dashpass|doordash|grubhub|instacart|citibike|lyft pink)\b/i,
  },
];

export function computePriceHikesAndOverlaps(fullHorizonTxs = [], recurringSubscriptions = []) {
  // Quiet Price Hikes across full-horizon recurring transactions
  const recurringPayeeSet = new Set((recurringSubscriptions || []).map((r) => r.payee));
  const payeeMonthly = {};

  fullHorizonTxs.forEach((t) => {
    const payee = t.payee || '';
    if (!payee) return;
    const isSub =
      recurringPayeeSet.has(payee) ||
      t.category === 'Subscriptions' ||
      t.category === 'AI + Tech';
    if (!isSub) return;

    const month = t.month || (t.date || '').slice(0, 7);
    if (!month) return;
    if (!payeeMonthly[payee]) payeeMonthly[payee] = {};
    // Use max single charge or latest charge per month for clean price comparison
    const amt = Number(t.amount) || 0;
    if (amt > 0) {
      payeeMonthly[payee][month] = amt;
    }
  });

  const hikes = [];
  Object.entries(payeeMonthly).forEach(([payee, monthMap]) => {
    const months = Object.keys(monthMap).sort();
    if (months.length < 2) return;
    const firstMonth = months[0];
    const latestMonth = months[months.length - 1];
    const oldAmount = ROUND2(monthMap[firstMonth]);
    const newAmount = ROUND2(monthMap[latestMonth]);
    const delta = ROUND2(newAmount - oldAmount);
    if (oldAmount > 0 && delta >= 1 && delta / oldAmount >= 0.05) {
      hikes.push({
        payee,
        oldAmount,
        newAmount,
        delta,
        deltaPct: Math.round((delta / oldAmount) * 100),
        annualImpact: ROUND2(delta * 12),
        firstMonth,
        latestMonth,
      });
    }
  });

  hikes.sort((a, b) => b.annualImpact - a.annualImpact);

  // Dynamic Overlaps across active recurring subscriptions
  const clusterMap = {};
  (recurringSubscriptions || []).forEach((sub) => {
    const name = sub.payee || '';
    for (const def of OVERLAP_CLUSTERS) {
      if (def.pattern.test(name)) {
        if (!clusterMap[def.cluster]) clusterMap[def.cluster] = [];
        clusterMap[def.cluster].push(sub);
        break;
      }
    }
  });

  const overlaps = Object.entries(clusterMap)
    .filter(([, services]) => services.length >= 2)
    .map(([cluster, services]) => {
      const monthlyTotal = ROUND2(services.reduce((s, r) => s + (Number(r.avgAmount) || 0), 0));
      return {
        cluster,
        services: services.map((s) => ({
          payee: s.payee,
          avgAmount: ROUND2(s.avgAmount),
          cadence: s.cadence || 'monthly',
        })),
        monthlyTotal,
        annualTotal: ROUND2(monthlyTotal * 12),
      };
    })
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal);

  return { hikes, overlaps };
}

/**
 * 5. One-Offs vs Everyday Baseline — Wave 1
 */
export function computeOneOffsVsEveryday(activeTxs = [], lifeMomentIds = new Set()) {
  const momentSet = lifeMomentIds instanceof Set ? lifeMomentIds : new Set(lifeMomentIds || []);
  const oneOffTxs = [];
  const everydayTxs = [];

  activeTxs.forEach((t) => {
    const amt = Number(t.amount) || 0;
    if (momentSet.has(String(t.id)) || amt >= 450) {
      oneOffTxs.push(t);
    } else {
      everydayTxs.push(t);
    }
  });

  const oneOffTotal = ROUND2(oneOffTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0));
  const everydayTotal = ROUND2(everydayTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0));
  const combined = oneOffTotal + everydayTotal;

  return {
    oneOffCount: oneOffTxs.length,
    everydayCount: everydayTxs.length,
    oneOffTotal,
    everydayTotal,
    oneOffPct: combined > 0 ? ROUND2((oneOffTotal / combined) * 100) : 0,
    everydayPct: combined > 0 ? ROUND2((everydayTotal / combined) * 100) : 0,
    topOneOffs: [...oneOffTxs].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0)).slice(0, 4),
  };
}

/**
 * 6. Safety Cushion (Months of Essential Runway) — Wave 2
 */
export function computeSafetyCushion(liquidCash, monthlyEssentialBurn) {
  if (liquidCash === null || liquidCash === undefined || Number.isNaN(Number(liquidCash))) {
    return null;
  }
  const cash = Math.max(0, Number(liquidCash));
  const burn = Math.max(1, Number(monthlyEssentialBurn) || 1);
  const runwayMonths = Math.round((cash / burn) * 10) / 10;

  let tier = 'building';
  if (runwayMonths >= 6) tier = 'strong';
  else if (runwayMonths >= 3) tier = 'solid';

  const targetMonths = runwayMonths < 3 ? 3 : runwayMonths < 6 ? 6 : 12;
  const nextTargetAmount = Math.max(0, ROUND2(targetMonths * burn - cash));

  return {
    liquidCash: ROUND2(cash),
    monthlyEssentialBurn: ROUND2(burn),
    runwayMonths,
    tier,
    targetMonths,
    nextTargetAmount,
  };
}

/**
 * 7. Where Every Paycheck Goes (4-Bucket Flow) — Wave 2
 */
export function computePaycheckFlow(monthlyTakeHome, activeSummary = {}, recurringSubscriptions = [], monthsCount = 1) {
  if (!monthlyTakeHome || Number(monthlyTakeHome) <= 0) return null;
  const takeHome = ROUND2(monthlyTakeHome);
  const safeMonths = Math.max(1, Number(monthsCount) || 1);

  const avgTotalSpend = ROUND2((activeSummary.totalSpend || 0) / safeMonths);
  const avgFixed = ROUND2((activeSummary.fixedTotal || 0) / safeMonths);
  const avgFlex = ROUND2((activeSummary.discretionaryTotal || 0) / safeMonths);
  const recurringMonthly = ROUND2(
    (recurringSubscriptions || []).reduce((s, r) => s + (Number(r.avgAmount) || 0), 0)
  );

  const billsAndSubs = ROUND2(Math.min(recurringMonthly, avgTotalSpend));
  const essentials = ROUND2(Math.max(0, avgFixed - billsAndSubs));
  const flexAndFun = ROUND2(Math.max(0, avgTotalSpend - essentials - billsAndSubs));
  const leftToSave = ROUND2(Math.max(0, takeHome - avgTotalSpend));
  const overBudget = ROUND2(Math.max(0, avgTotalSpend - takeHome));

  const buckets = [
    { id: 'essentials', label: 'Essentials', amount: essentials, pct: Math.round((essentials / takeHome) * 100), color: '#2DD4BF' },
    { id: 'bills', label: 'Subscriptions & Bills', amount: billsAndSubs, pct: Math.round((billsAndSubs / takeHome) * 100), color: '#38BDF8' },
    { id: 'flex', label: 'Flex & Fun', amount: flexAndFun, pct: Math.round((flexAndFun / takeHome) * 100), color: '#E5B869' },
    { id: 'save', label: 'Left to Save', amount: leftToSave, pct: Math.round((leftToSave / takeHome) * 100), color: '#A3E635' },
  ];

  return {
    takeHome,
    avgTotalSpend,
    overBudget,
    savingsRatePct: ROUND2((leftToSave / takeHome) * 100),
    buckets,
    avgFlexRaw: avgFlex,
  };
}

/**
 * 8. Money Pulse (0-100 Composite Health Score) — Wave 2
 * Explicitly excludes Credit Score.
 */
export function computeMoneyPulse({
  profile,
  activeSummary = {},
  flexPaceStatus = 'calm',
}) {
  if (!profile || !profile.monthlyTakeHome || profile.liquidCash === null || profile.liquidCash === undefined) {
    return null;
  }
  const takeHome = Number(profile.monthlyTakeHome);
  const cash = Number(profile.liquidCash);
  const avgMonthlySpend = Number(activeSummary.avgMonthlySpend) || 0;
  const fixedMonthly =
    activeSummary.monthsCount > 0
      ? (Number(activeSummary.fixedTotal) || 0) / activeSummary.monthsCount
      : Number(activeSummary.fixedTotal) || avgMonthlySpend * 0.5;

  // 1. Savings Rate (max 40 pts: >=25% gets full 40)
  const savingsRate = takeHome > 0 ? Math.max(0, (takeHome - avgMonthlySpend) / takeHome) : 0;
  const savingsPts = Math.round(Math.min(1, savingsRate / 0.25) * 40);

  // 2. Safety Cushion (max 35 pts: >=6 months gets full 35)
  const runwayMonths = fixedMonthly > 0 ? cash / fixedMonthly : 6;
  const cushionPts = Math.round(Math.min(1, runwayMonths / 6) * 35);

  // 3. Flex Pace Stability (max 25 pts)
  const pacePts = flexPaceStatus === 'calm' ? 25 : flexPaceStatus === 'warm' ? 16 : 8;

  const score = Math.max(0, Math.min(100, savingsPts + cushionPts + pacePts));
  const label = score >= 80 ? 'Thriving' : score >= 60 ? 'Steady' : score >= 40 ? 'Building' : 'Needs Focus';

  return {
    score,
    label,
    breakdown: [
      { label: 'Savings Rate', pts: savingsPts, max: 40 },
      { label: 'Safety Cushion', pts: cushionPts, max: 35 },
      { label: 'Month Pace', pts: pacePts, max: 25 },
    ],
  };
}

/**
 * 9. 3-Tier Auto-APR Card Payoff — Wave 2
 * Tier 1: Plaid /liabilities/get payload
 * Tier 2: Ledger INTEREST CHARGE detector
 * Tier 3: Local PDF / Truth-in-Lending statement text parser + manual edits
 * ZERO Credit Score anywhere.
 */
const INTEREST_TX_RE = /interest\s*charge|finance\s*charge|purchase\s*interest|cash\s*advance\s*interest|late\s*fee/i;

export function parseTruthInLendingText(rawText = '') {
  const text = String(rawText || '');
  if (!text.trim()) return { apr: null, balance: null };

  let apr = null;
  const aprMatch =
    text.match(/(?:purchase|standard|variable|annual\s*percentage\s*rate|apr)[^%\n]{0,45}?(\d{1,2}(?:\.\d{1,2})?)\s*%/i) ||
    text.match(/(\d{1,2}\.\d{1,2})\s*%\s*(?:apr|variable|v)/i);
  if (aprMatch) {
    const parsed = Number(aprMatch[1]);
    if (parsed > 0 && parsed < 50) apr = ROUND2(parsed);
  }

  let balance = null;
  const balMatch =
    text.match(/(?:new\s*balance|statement\s*balance|total\s*balance|current\s*balance)[^$\d\n]{0,30}\$?\s*([\d,]+\.\d{2})/i);
  if (balMatch) {
    const parsed = Number(balMatch[1].replace(/,/g, ''));
    if (parsed >= 0) balance = ROUND2(parsed);
  }

  return { apr, balance };
}

function simulatePayoffSchedule(debts, extraMonthly = 0, strategy = 'avalanche') {
  const active = debts
    .filter((d) => d.balance > 0)
    .map((d) => ({
      ...d,
      remaining: d.balance,
      minPayment: Math.max(25, ROUND2(d.balance * 0.02 + d.balance * (d.apr / 100 / 12))),
    }));

  if (active.length === 0) return { months: 0, totalInterest: 0 };

  let months = 0;
  let totalInterest = 0;
  const maxMonths = 240;

  while (active.some((d) => d.remaining > 0.01) && months < maxMonths) {
    months += 1;
    // Order by strategy
    active.sort((a, b) =>
      strategy === 'snowball' ? a.remaining - b.remaining : b.apr - a.apr
    );

    // Accrue monthly interest and pay minimums
    let poolExtra = Math.max(0, Number(extraMonthly) || 0);
    for (const d of active) {
      if (d.remaining <= 0.01) continue;
      const monthlyRate = (d.apr || 0) / 100 / 12;
      const interest = d.remaining * monthlyRate;
      totalInterest += interest;
      const owed = d.remaining + interest;
      const pay = Math.min(owed, d.minPayment);
      d.remaining = owed - pay;
    }

    // Apply extra payment to highest-priority debt
    for (const d of active) {
      if (d.remaining <= 0.01 || poolExtra <= 0) continue;
      const extraPay = Math.min(d.remaining, poolExtra);
      d.remaining -= extraPay;
      poolExtra -= extraPay;
    }
  }

  return {
    months,
    totalInterest: ROUND2(totalInterest),
  };
}

export function computeCardPayoffPlan(
  fullHorizonTxs = [],
  liabilities = [],
  manualAprs = {},
  extraMonthly = 150
) {
  const cardMap = {};

  // Tier 1: Plaid /liabilities/get
  if (Array.isArray(liabilities)) {
    liabilities.forEach((item) => {
      const account = item.account || item.name;
      if (!account) return;
      cardMap[account] = {
        account,
        apr: ROUND2(item.apr || 0),
        balance: ROUND2(item.balance || 0),
        monthlyInterest: ROUND2(((item.balance || 0) * ((item.apr || 0) / 100)) / 12),
        source: 'plaid',
      };
    });
  }

  // Tier 2: Ledger INTEREST CHARGE detector
  const interestByCard = {};
  fullHorizonTxs.forEach((t) => {
    const payee = t.payee || '';
    const notes = t.notes || '';
    const cat = t.category || '';
    if (INTEREST_TX_RE.test(`${payee} ${notes}`) || /interest/i.test(cat)) {
      const acc = t.account || 'Credit Card';
      if (!interestByCard[acc]) {
        interestByCard[acc] = { totalInterest: 0, latestInterest: 0, latestDate: '', count: 0 };
      }
      const amt = Number(t.amount) || 0;
      interestByCard[acc].totalInterest += amt;
      interestByCard[acc].count += 1;
      if (!interestByCard[acc].latestDate || t.date >= interestByCard[acc].latestDate) {
        interestByCard[acc].latestDate = t.date;
        interestByCard[acc].latestInterest = amt;
      }
    }
  });

  Object.entries(interestByCard).forEach(([acc, info]) => {
    if (!cardMap[acc]) {
      // Estimate implied APR & balance only when statement/Plaid absent, labeled clearly as ledger-detected
      const monthlyInt = ROUND2(info.latestInterest || info.totalInterest / Math.max(info.count, 1));
      const estimatedBalance = ROUND2(monthlyInt / (0.2299 / 12));
      cardMap[acc] = {
        account: acc,
        apr: 22.99,
        balance: estimatedBalance,
        monthlyInterest: monthlyInt,
        totalInterestCharged: ROUND2(info.totalInterest),
        source: 'ledger',
      };
    } else {
      cardMap[acc].totalInterestCharged = ROUND2(info.totalInterest);
    }
  });

  // Tier 3: Manual / Truth-in-Lending statement overrides
  Object.entries(manualAprs || {}).forEach(([acc, entry]) => {
    if (!entry) return;
    const apr = Number(entry.apr);
    const balance = Number(entry.balance);
    if ((apr > 0 || balance > 0) && acc) {
      cardMap[acc] = {
        ...(cardMap[acc] || { account: acc }),
        account: acc,
        apr: apr > 0 ? ROUND2(apr) : cardMap[acc]?.apr || 0,
        balance: balance >= 0 ? ROUND2(balance) : cardMap[acc]?.balance || 0,
        monthlyInterest: ROUND2(
          ((balance >= 0 ? balance : cardMap[acc]?.balance || 0) *
            ((apr > 0 ? apr : cardMap[acc]?.apr || 0) / 100)) /
            12
        ),
        source: 'statement',
      };
    }
  });

  const cards = Object.values(cardMap).sort((a, b) => b.apr - a.apr);
  const totalInterestDetected = ROUND2(
    Object.values(interestByCard).reduce((s, i) => s + i.totalInterest, 0)
  );
  const totalDebtBalance = ROUND2(cards.reduce((s, c) => s + (c.balance || 0), 0));
  const hasInterestOrDebt = totalInterestDetected > 0 || totalDebtBalance > 0;

  const avalanche = simulatePayoffSchedule(cards, extraMonthly, 'avalanche');
  const snowball = simulatePayoffSchedule(cards, extraMonthly, 'snowball');
  const interestSavedAvalanche = ROUND2(Math.max(0, snowball.totalInterest - avalanche.totalInterest));

  return {
    cards,
    hasInterestOrDebt,
    totalInterestDetected,
    totalDebtBalance,
    avalanche,
    snowball,
    interestSavedAvalanche,
  };
}

/**
 * 10. What This Turns Into (Compound Projection) — Wave 3
 */
export function computeCompoundProjection(
  monthlySavings,
  { annualRate = 0.07, hourlyRate = null } = {}
) {
  const mSave = Math.max(0, Number(monthlySavings) || 0);
  const r = annualRate / 12;

  const projectYears = (yrs) => {
    const n = yrs * 12;
    if (mSave === 0) return 0;
    if (r === 0) return ROUND2(mSave * n);
    return ROUND2(mSave * ((Math.pow(1 + r, n) - 1) / r));
  };

  const series = [];
  for (let yr = 0; yr <= 10; yr++) {
    series.push({
      year: yr,
      label: `${yr}Y`,
      compounded: projectYears(yr),
      principalOnly: ROUND2(mSave * yr * 12),
    });
  }

  const milestones = [10000, 25000, 50000, 100000].map((target) => {
    if (mSave <= 0) return { target, months: null, years: null };
    let bal = 0;
    let mo = 0;
    while (bal < target && mo < 600) {
      mo += 1;
      bal = bal * (1 + r) + mSave;
    }
    return {
      target,
      months: mo < 600 ? mo : null,
      years: mo < 600 ? Math.round((mo / 12) * 10) / 10 : null,
    };
  });

  const hoursOfLifeSavedPerYear =
    hourlyRate && Number(hourlyRate) > 0 ? Math.round((mSave * 12) / Number(hourlyRate)) : null;

  return {
    monthlySavings: ROUND2(mSave),
    annualSavings: ROUND2(mSave * 12),
    year1: projectYears(1),
    year5: projectYears(5),
    year10: projectYears(10),
    series,
    milestones,
    hoursOfLifeSavedPerYear,
  };
}
