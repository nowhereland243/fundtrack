/**
 * Real-time Analytics Engine for Tremor Fintech Dashboard
 * Dynamically aggregates transactions based on Date Range and Outlier Exclusions.
 */

// Helper to determine universal smart tags for candidate outliers
export function getOutlierTag(tx) {
  const amount = Number(tx.amount) || 0;
  const payee = (tx.payee || '').toLowerCase();
  const cat = (tx.category || '').toLowerCase();

  if (
    payee.includes('airbnb') ||
    payee.includes('vrbo') ||
    payee.includes('hotel') ||
    payee.includes('resort') ||
    cat.includes('vacation')
  ) {
    return { label: 'Vacation Rental', color: 'rose' };
  }
  if (
    cat.includes('looks') ||
    cat.includes('apparel') ||
    payee.includes('ssense') ||
    payee.includes('nordstrom') ||
    payee.includes('saks') ||
    payee.includes('boutique') ||
    payee.includes('atelier')
  ) {
    return { label: 'Luxury & Wardrobe', color: 'purple' };
  }
  if (
    payee.includes('home depot') ||
    payee.includes('lowe') ||
    payee.includes('ikea') ||
    payee.includes('aquasana') ||
    payee.includes('water') ||
    payee.includes('furniture') ||
    payee.includes('appliance') ||
    cat.includes('house keeping')
  ) {
    return { label: 'Home & Appliances', color: 'cyan' };
  }
  if (
    payee.includes('apple') ||
    payee.includes('best buy') ||
    payee.includes('b&h') ||
    payee.includes('drop.com') ||
    cat.includes('electronic')
  ) {
    return { label: 'Electronics & Tech', color: 'blue' };
  }
  if (payee.includes('xoom') || payee.includes('remit') || cat.includes('gifting')) {
    return { label: 'Family & Gifting', color: 'amber' };
  }
  if (
    payee.includes('law') ||
    payee.includes('attorney') ||
    payee.includes('legal') ||
    payee.includes('cpa') ||
    cat.includes('professional')
  ) {
    return { label: 'Legal & Professional', color: 'slate' };
  }
  if (
    cat.includes('philanthropy') ||
    payee.includes('foundation') ||
    payee.includes('museum') ||
    payee.includes('charity') ||
    payee.includes('donation')
  ) {
    return { label: 'Philanthropy & Giving', color: 'emerald' };
  }
  if (amount >= 2000) {
    return { label: 'Major Outlier ($2k+)', color: 'rose' };
  }
  if (amount >= 1000) {
    return { label: 'High Single Spend ($1k+)', color: 'amber' };
  }
  return null;
}

export function filterTransactions(
  allTransactions = [],
  excludedTxIds = new Set(),
  dateFilter = { mode: 'all' },
  selectedCards = null
) {
  if (!allTransactions || allTransactions.length === 0) return [];

  const { mode, month, startDate, endDate } = dateFilter;
  const cardSet = selectedCards && Array.isArray(selectedCards) ? new Set(selectedCards) : (selectedCards instanceof Set ? selectedCards : null);

  return allTransactions.filter((tx) => {
    // 1. Check outlier exclusion
    if (excludedTxIds.has(tx.id)) {
      return false;
    }

    // 2. Check card selection
    if (cardSet && cardSet.size > 0 && !cardSet.has(tx.account)) {
      return false;
    }

    // 3. Check date range
    const txDate = tx.date; // "YYYY-MM-DD"
    const txMonth = tx.month || txDate.slice(0, 7); // "YYYY-MM"

    if (mode === 'month' && month) {
      return txMonth === month;
    }

    if (mode === 'range') {
      if (startDate && txDate < startDate) return false;
      if (endDate && txDate > endDate) return false;
      return true;
    }

    if (mode === 'preset') {
      if (startDate && txDate < startDate) return false;
      if (endDate && txDate > endDate) return false;
      return true;
    }

    // mode === 'all'
    return true;
  });
}

export function recalculateAnalytics(
  allTransactions = [],
  excludedTxIds = new Set(),
  dateFilter = { mode: 'all' },
  selectedCards = null,
  fullHorizonRecurringPayees = null
) {
  if (!allTransactions || allTransactions.length === 0) {
    return {
      activeTransactions: [],
      summary: {},
      months: [],
      foodBreakdown: {},
      maslowPyramid: [],
      recurringSubscriptions: [],
      topMerchants: [],
      outlierStats: {},
      candidateOutliers: [],
      dailySpendSeries: [],
      cardSpendMap: {},
      cardTxCountMap: {},
    };
  }

  // Extract candidate outliers (all txs >= $450 or identified tags)
  // Raw transactions in the same date range (before outlier exclusion and before card isolation)
  const rawDateRangeTxs = filterTransactions(allTransactions, new Set(), dateFilter, null);

  const candidateOutliers = (dateFilter && dateFilter.mode !== 'all' ? rawDateRangeTxs : allTransactions)
    .filter((tx) => Number(tx.amount) >= 450)
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .map((tx) => ({
      ...tx,
      tag: getOutlierTag(tx),
      isExcluded: excludedTxIds.has(tx.id),
    }));

  const allCandidateOutliers = allTransactions
    .filter((tx) => Number(tx.amount) >= 450)
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .map((tx) => ({
      ...tx,
      tag: getOutlierTag(tx),
      isExcluded: excludedTxIds.has(tx.id),
    }));

  // Compute spend and count per card in current date horizon
  const cardSpendMap = {};
  const cardTxCountMap = {};
  rawDateRangeTxs.forEach((t) => {
    const acc = t.account;
    if (acc) {
      cardSpendMap[acc] = Math.round(((cardSpendMap[acc] || 0) + (Number(t.amount) || 0)) * 100) / 100;
      cardTxCountMap[acc] = (cardTxCountMap[acc] || 0) + 1;
    }
  });

  // Filter transactions
  const activeTransactions = filterTransactions(allTransactions, excludedTxIds, dateFilter, selectedCards);

  // Compute Outlier Stats
  const rawTotalSpend = rawDateRangeTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const normalizedTotalSpend = activeTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const excludedAmount = rawTotalSpend - normalizedTotalSpend;
  const excludedCount = rawDateRangeTxs.length - activeTransactions.length;

  // Determine date span & months in active set
  const allMonthsInRange = Array.from(new Set(rawDateRangeTxs.map((t) => t.month || t.date.slice(0, 7)))).sort();
  const monthsCount = Math.max(allMonthsInRange.length, 1);

  // Compute Summary
  let discretionaryTotal = 0;
  let fixedTotal = 0;

  activeTransactions.forEach((t) => {
    const amt = Number(t.amount) || 0;
    if (t.isDiscretionary) {
      discretionaryTotal += amt;
    } else {
      fixedTotal += amt;
    }
  });

  const totalSpend = normalizedTotalSpend;
  const txCount = activeTransactions.length;
  const avgMonthlySpend = monthsCount > 0 ? totalSpend / monthsCount : totalSpend;
  const rawAvgMonthly = monthsCount > 0 ? rawTotalSpend / monthsCount : rawTotalSpend;

  // Compute date span days
  let minDate = activeTransactions[0]?.date || '';
  let maxDate = activeTransactions[0]?.date || '';
  activeTransactions.forEach((t) => {
    if (!minDate || t.date < minDate) minDate = t.date;
    if (!maxDate || t.date > maxDate) maxDate = t.date;
  });

  const d1 = minDate ? new Date(minDate) : null;
  const d2 = maxDate ? new Date(maxDate) : null;
  const diffDays = d1 && d2 ? Math.max(Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1, 1) : 0;
  const dailyAvg = diffDays > 0 ? totalSpend / diffDays : 0;

  const summary = {
    totalSpend: Math.round(totalSpend * 100) / 100,
    txCount,
    monthsCount,
    avgMonthlySpend: Math.round(avgMonthlySpend * 100) / 100,
    dailyAvg: Math.round(dailyAvg * 100) / 100,
    discretionaryTotal: Math.round(discretionaryTotal * 100) / 100,
    discretionaryPct: totalSpend > 0 ? Math.round((discretionaryTotal / totalSpend) * 1000) / 10 : 0,
    fixedTotal: Math.round(fixedTotal * 100) / 100,
    fixedPct: totalSpend > 0 ? Math.round((fixedTotal / totalSpend) * 1000) / 10 : 0,
    dateSpanDays: diffDays,
    minDate,
    maxDate,
  };

  const outlierStats = {
    rawTotalSpend: Math.round(rawTotalSpend * 100) / 100,
    rawAvgMonthly: Math.round(rawAvgMonthly * 100) / 100,
    excludedAmount: Math.round(excludedAmount * 100) / 100,
    excludedCount,
    normalizedTotalSpend: Math.round(normalizedTotalSpend * 100) / 100,
    normalizedAvgMonthly: Math.round(avgMonthlySpend * 100) / 100,
    monthlySaved: Math.round((rawAvgMonthly - avgMonthlySpend) * 100) / 100,
    hasExclusions: excludedCount > 0,
  };

  // Group by Month
  const monthMap = {};
  allMonthsInRange.forEach((m) => {
    monthMap[m] = {
      month: m,
      total: 0,
      txCount: 0,
      discretionary: 0,
      fixed: 0,
      categoriesMap: {},
      maslow: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      food: { Groceries: 0, Takeouts: 0, 'Dining out': 0, 'Store Bought Food': 0 },
      foodTotal: 0,
      transactions: [],
    };
  });

  activeTransactions.forEach((t) => {
    const m = t.month || t.date.slice(0, 7);
    if (!monthMap[m]) {
      monthMap[m] = {
        month: m,
        total: 0,
        txCount: 0,
        discretionary: 0,
        fixed: 0,
        categoriesMap: {},
        maslow: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        food: { Groceries: 0, Takeouts: 0, 'Dining out': 0, 'Store Bought Food': 0 },
        foodTotal: 0,
        transactions: [],
      };
    }
    const mm = monthMap[m];
    const amt = Number(t.amount) || 0;
    mm.total += amt;
    mm.txCount += 1;
    mm.transactions.push(t);

    if (t.isDiscretionary) {
      mm.discretionary += amt;
    } else {
      mm.fixed += amt;
    }

    // Category
    const cat = t.category || 'Other';
    if (!mm.categoriesMap[cat]) {
      mm.categoriesMap[cat] = { name: cat, amount: 0, count: 0 };
    }
    mm.categoriesMap[cat].amount += amt;
    mm.categoriesMap[cat].count += 1;

    // Maslow
    const level = t.maslowLevel || 1;
    mm.maslow[level] = (mm.maslow[level] || 0) + amt;

    // Food
    if (mm.food[cat] !== undefined) {
      mm.food[cat] += amt;
      mm.foodTotal += amt;
    }
  });

  const months = Object.keys(monthMap)
    .sort()
    .map((m) => {
      const mm = monthMap[m];
      const categories = Object.values(mm.categoriesMap).sort((a, b) => b.amount - a.amount);
      const topCategory = categories[0] || { name: 'None', amount: 0, count: 0 };
      const daysInMonth = 30; // approx

      return {
        month: m,
        total: Math.round(mm.total * 100) / 100,
        txCount: mm.txCount,
        dailyAvg: Math.round((mm.total / daysInMonth) * 100) / 100,
        discretionary: Math.round(mm.discretionary * 100) / 100,
        fixed: Math.round(mm.fixed * 100) / 100,
        discretionaryPct: mm.total > 0 ? Math.round((mm.discretionary / mm.total) * 1000) / 10 : 0,
        topCategory,
        categories,
        maslow: mm.maslow,
        food: mm.food,
        foodTotal: Math.round(mm.foodTotal * 100) / 100,
        transactions: mm.transactions,
      };
    });

  // Compute Food Breakdown
  let foodGroceries = 0;
  let foodTakeouts = 0;
  let foodDiningOut = 0;
  let foodStoreBought = 0;

  activeTransactions.forEach((t) => {
    const cat = t.category;
    const amt = Number(t.amount) || 0;
    if (cat === 'Groceries') foodGroceries += amt;
    else if (cat === 'Takeouts') foodTakeouts += amt;
    else if (cat === 'Dining out') foodDiningOut += amt;
    else if (cat === 'Store Bought Food') foodStoreBought += amt;
  });

  const foodTotal = foodGroceries + foodTakeouts + foodDiningOut + foodStoreBought;
  const foodBreakdown = {
    total: Math.round(foodTotal * 100) / 100,
    groceries: Math.round(foodGroceries * 100) / 100,
    takeouts: Math.round(foodTakeouts * 100) / 100,
    diningOut: Math.round(foodDiningOut * 100) / 100,
    storeBought: Math.round(foodStoreBought * 100) / 100,
    groceriesPct: foodTotal > 0 ? Math.round((foodGroceries / foodTotal) * 1000) / 10 : 0,
    takeoutsPct: foodTotal > 0 ? Math.round((foodTakeouts / foodTotal) * 1000) / 10 : 0,
    diningOutPct: foodTotal > 0 ? Math.round((foodDiningOut / foodTotal) * 1000) / 10 : 0,
    storeBoughtPct: foodTotal > 0 ? Math.round((foodStoreBought / foodTotal) * 1000) / 10 : 0,
    monthlyAvg: monthsCount > 0 ? Math.round((foodTotal / monthsCount) * 100) / 100 : foodTotal,
    dailyAvg: diffDays > 0 ? Math.round((foodTotal / diffDays) * 100) / 100 : 0,
    items: [
      { name: 'Groceries (Supermarkets)', amount: Math.round(foodGroceries * 100) / 100, pct: foodTotal > 0 ? Math.round((foodGroceries / foodTotal) * 1000) / 10 : 0 },
      { name: 'Takeouts & Delivery', amount: Math.round(foodTakeouts * 100) / 100, pct: foodTotal > 0 ? Math.round((foodTakeouts / foodTotal) * 1000) / 10 : 0 },
      { name: 'Dining Out (Bistros)', amount: Math.round(foodDiningOut * 100) / 100, pct: foodTotal > 0 ? Math.round((foodDiningOut / foodTotal) * 1000) / 10 : 0 },
      { name: 'Store-Bought Food', amount: Math.round(foodStoreBought * 100) / 100, pct: foodTotal > 0 ? Math.round((foodStoreBought / foodTotal) * 1000) / 10 : 0 },
    ],
  };

  // Compute Maslow Pyramid
  const maslowMap = {
    1: { level: 1, name: 'Physiological', title: 'Level 1: Physiological Needs', sub: 'Housing, basic groceries, utilities & sustenance', desc: 'Housing, basic groceries, utilities & sustenance', amount: 0, count: 0 },
    2: { level: 2, name: 'Safety & Health', title: 'Level 2: Safety & Health', sub: 'Medical care, wellness, therapy & core mobility', desc: 'Medical care, wellness, therapy & core mobility', amount: 0, count: 0 },
    3: { level: 3, name: 'Love & Belonging', title: 'Level 3: Love & Belonging', sub: 'Family gifts, gatherings & meaningful social life', desc: 'Family gifts, gatherings & meaningful social life', amount: 0, count: 0 },
    4: { level: 4, name: 'Esteem & Prestige', title: 'Level 4: Esteem & Prestige', sub: 'Aesthetic wardrobe, curated dining & lifestyle travel', desc: 'Aesthetic wardrobe, curated dining & lifestyle travel', amount: 0, count: 0 },
    5: { level: 5, name: 'Self-Actualization', title: 'Level 5: Self-Actualization', sub: 'Ski trips, AI tools & professional development', desc: 'Ski trips, AI tools & professional development', amount: 0, count: 0 },
  };

  activeTransactions.forEach((t) => {
    const lvl = t.maslowLevel || 1;
    if (maslowMap[lvl]) {
      maslowMap[lvl].amount += Number(t.amount) || 0;
      maslowMap[lvl].count += 1;
    }
  });

  const maslowPyramid = Object.values(maslowMap).map((m) => ({
    ...m,
    amount: Math.round(m.amount * 100) / 100,
    pct: totalSpend > 0 ? Math.round((m.amount / totalSpend) * 1000) / 10 : 0,
  }));

  // Compute Top Merchants
  const merchantMap = {};
  activeTransactions.forEach((t) => {
    const p = t.payee || 'Unknown';
    const m = t.month || t.date.slice(0, 7);
    if (!merchantMap[p]) {
      merchantMap[p] = {
        payee: p,
        name: p,
        category: t.category,
        totalSpent: 0,
        amount: 0,
        txCount: 0,
        count: 0,
        monthsSet: new Set(),
      };
    }
    merchantMap[p].totalSpent += Number(t.amount) || 0;
    merchantMap[p].amount += Number(t.amount) || 0;
    merchantMap[p].txCount += 1;
    merchantMap[p].count += 1;
    merchantMap[p].monthsSet.add(m);
  });

  const topMerchants = Object.values(merchantMap)
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, 15)
    .map((m) => ({
      payee: m.payee,
      name: m.name,
      category: m.category,
      totalSpent: Math.round(m.totalSpent * 100) / 100,
      amount: Math.round(m.amount * 100) / 100,
      txCount: m.txCount,
      count: m.count,
      monthsCount: m.monthsSet.size,
    }));

  // Compute Recurring Subscriptions dynamically for active filter
  const RECURRING_PAYEES = new Set([
    // AI & Dev Suite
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
    // Living, Utilities & Wardrobe
    'Verizon Fios Gigabit Fiber',
    'ConEd Clean Energy & Power',
    'Jeeves of Belgravia Luxury Dry Cleaning & Wardrobe Concierge',
    'Uber One VIP Dining & Rides Membership',
    // Longevity, Health & Wellness
    'Remedy Place Social Wellness Club · NAD+ IV & Biohacking Tier',
    'Equinox Hudson Yards Tier X',
    'Mindful Therapy & Wellness',
    'Fullscript Wellness Supplements',
    'Whoop 4.0 Peak Performance Bio-Telemetry',
    // 4K Streaming, Sports & Media
    'YouTube TV 4K & NBA League Pass',
    'Apple One Premier & AppleCare+ All-Device',
    'Max Ultimate Ad-Free 4K Streaming',
    'Criterion Channel Arthouse Cinema',
    'The New York Times & The Athletic All Access',
    // Annual VIP Milestones & Card Dues
    'The Platinum Card® from American Express Annual Fee',
    'Chase Sapphire Reserve® Annual Membership Fee',
    'Capital One Venture X Rewards Annual Fee',
    'CLEAR Plus Biometric Airport Identity Concierge',
    'TSA PreCheck / Global Entry Federal Trusted Traveler',
    'One Medical Concierge Primary Care Annual Membership',
    'Amazon Prime Annual VIP Membership',
  ]);

  const ANNUAL_PAYEES = new Set([
    'The Platinum Card® from American Express Annual Fee',
    'Chase Sapphire Reserve® Annual Membership Fee',
    'Capital One Venture X Rewards Annual Fee',
    'CLEAR Plus Biometric Airport Identity Concierge',
    'TSA PreCheck / Global Entry Federal Trusted Traveler',
    'One Medical Concierge Primary Care Annual Membership',
    'Amazon Prime Annual VIP Membership',
  ]);

  const SUBSCRIPTION_KEYWORD_RE =
    /\b(netflix|spotify|hulu|disney|max|youtube|icloud|apple one|openai|chatgpt|anthropic|claude|cursor|midjourney|perplexity|notion|figma|github|vercel|linear|aws|cloudflare|verizon|at&t|t-mobile|coned|equinox|peloton|whoop|prime|membership|subscription|annual fee)\b/i;

  // Track payee cadence across active transactions so Live users get automatic recurring detection
  const payeeStatsMap = {};
  activeTransactions.forEach((t) => {
    const p = t.payee || 'Unknown';
    if (!payeeStatsMap[p]) {
      payeeStatsMap[p] = { amounts: [], months: new Set() };
    }
    payeeStatsMap[p].amounts.push(Number(t.amount) || 0);
    payeeStatsMap[p].months.add(t.month || t.date.slice(0, 7));
  });

  const recurringMap = {};
  activeTransactions.forEach((t) => {
    const p = t.payee;
    const cat = t.category;
    const stats = payeeStatsMap[p];
    const isStableMultiMonth =
      stats &&
      stats.months.size >= 2 &&
      stats.amounts.length >= 2 &&
      !['Groceries', 'Takeouts', 'Dining out', 'Store Bought Food', 'Local Travel - Private', 'Daily Travel - Public'].includes(cat) &&
      (() => {
        const avg = stats.amounts.reduce((s, a) => s + a, 0) / stats.amounts.length;
        if (avg <= 0) return false;
        const maxDev = Math.max(...stats.amounts.map((a) => Math.abs(a - avg) / avg));
        return maxDev <= 0.25;
      })();

    const isInterestCharge = /interest\s*charge|finance\s*charge|purchase\s*interest|late\s*fee/i.test(p || '');
    const isRecurring =
      !isInterestCharge &&
      (RECURRING_PAYEES.has(p) ||
        (fullHorizonRecurringPayees && fullHorizonRecurringPayees.has(p)) ||
        cat === 'AI + Tech' ||
        cat === 'Subscriptions' ||
        ((cat === 'Utility' || cat === 'Health' || cat === 'Medical') && !t.isDiscretionary) ||
        SUBSCRIPTION_KEYWORD_RE.test(p || '') ||
        isStableMultiMonth);

    if (isRecurring) {
      if (!recurringMap[p]) {
        recurringMap[p] = {
          payee: p,
          category: cat,
          maslowLevel: t.maslowLevel || 1,
          account: t.account,
          totalSpent: 0,
          txCount: 0,
          monthsSet: new Set(),
        };
      }
      recurringMap[p].totalSpent += Number(t.amount) || 0;
      recurringMap[p].txCount += 1;
      recurringMap[p].monthsSet.add(t.month || t.date.slice(0, 7));
    }
  });

  const recurringSubscriptions = Object.values(recurringMap)
    .map((r) => {
      const monthsActive = r.monthsSet.size;
      const isAnnual =
        ANNUAL_PAYEES.has(r.payee) ||
        (monthsActive === 1 && r.txCount === 1 && /\b(annual|yearly|membership fee|prime)\b/i.test(r.payee || ''));
      const avgAmount = isAnnual
        ? r.totalSpent / (monthsCount > 0 ? monthsCount : 1)
        : (monthsActive > 0 ? r.totalSpent / monthsActive : r.totalSpent);
      return {
        payee: r.payee,
        category: r.category,
        maslowLevel: r.maslowLevel,
        account: r.account,
        monthsCount: monthsActive,
        txCount: r.txCount,
        avgAmount: Math.round(avgAmount * 100) / 100,
        totalSpent: Math.round(r.totalSpent * 100) / 100,
        cadence: isAnnual ? 'annual' : 'monthly',
      };
    })
    .sort((a, b) => {
      if (a.cadence !== b.cadence) {
        return a.cadence === 'monthly' ? -1 : 1;
      }
      return b.avgAmount - a.avgAmount;
    });

  // Build daily velocity series when exactly 1 month is selected
  let dailySpendSeries = [];
  if (months.length === 1) {
    const singleMonth = months[0].month;
    const [y, mStr] = singleMonth.split('-').map(Number);
    const totalDays = new Date(y, mStr, 0).getDate();

    const dayMap = {};
    for (let d = 1; d <= totalDays; d++) {
      const dStr = String(d).padStart(2, '0');
      const dateKey = `${singleMonth}-${dStr}`;
      dayMap[dateKey] = {
        date: dateKey,
        day: d,
        dayLabel: `${dStr}`,
        total: 0,
        fixed: 0,
        discretionary: 0,
        foodTotal: 0,
        Groceries: 0,
        Takeouts: 0,
        DiningOut: 0,
        StoreBought: 0,
        cumulativeTotal: 0,
        txCount: 0,
      };
    }

    let runningSum = 0;
    activeTransactions.forEach((tx) => {
      const txDate = tx.date;
      if (dayMap[txDate]) {
        const amt = Number(tx.amount) || 0;
        dayMap[txDate].total += amt;
        dayMap[txDate].txCount += 1;
        if (tx.isDiscretionary) {
          dayMap[txDate].discretionary += amt;
        } else {
          dayMap[txDate].fixed += amt;
        }

        const cat = tx.category;
        if (cat === 'Groceries') dayMap[txDate].Groceries += amt;
        else if (cat === 'Takeouts') dayMap[txDate].Takeouts += amt;
        else if (cat === 'Dining out') dayMap[txDate].DiningOut += amt;
        else if (cat === 'Store Bought Food') dayMap[txDate].StoreBought += amt;

        if (['Groceries', 'Takeouts', 'Dining out', 'Store Bought Food'].includes(cat)) {
          dayMap[txDate].foodTotal += amt;
        }
      }
    });

    dailySpendSeries = Object.values(dayMap)
      .sort((a, b) => a.day - b.day)
      .map((item) => {
        runningSum += item.total;
        return {
          ...item,
          total: Math.round(item.total * 100) / 100,
          fixed: Math.round(item.fixed * 100) / 100,
          discretionary: Math.round(item.discretionary * 100) / 100,
          foodTotal: Math.round(item.foodTotal * 100) / 100,
          cumulativeTotal: Math.round(runningSum * 100) / 100,
        };
      });
  }

  return {
    activeTransactions,
    summary,
    months,
    dailySpendSeries,
    foodBreakdown,
    maslowPyramid,
    recurringSubscriptions,
    topMerchants,
    outlierStats,
    candidateOutliers,
    allCandidateOutliers,
    cardSpendMap,
    cardTxCountMap,
  };
}