/**
 * Persona Intelligence & Monthly Spend Evolution Engine
 * Computes:
 * 1. Behavioral archetype and 4 identity pillars (dynamic in Live mode, curated NYC Founder showcase in Demo mode).
 * 2. Month-over-Month (MoM) spend evolution, category deltas, wins, and smart savings levers.
 */

function detectSyntheticDemo(allTransactions = []) {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return true;
  return allTransactions.some(
    (t) =>
      t?.payee === 'Remedy Place Social Wellness Club · NAD+ IV & Biohacking Tier' ||
      t?.payee === 'Jeeves of Belgravia Luxury Dry Cleaning & Wardrobe Concierge'
  );
}

function buildLiveArchetype({
  txCount,
  accountCount,
  totalMonthsCount,
  baselineMonthlyAverage,
  discretionaryPct,
  topCategories,
}) {
  const top1 = topCategories[0]?.name || 'Core Living';
  const top2 = topCategories[1]?.name || 'Everyday Essentials';
  const top3 = topCategories[2]?.name || 'Discretionary';

  let title = 'Balanced Modern Household';
  if (discretionaryPct >= 68) {
    title = 'High-Velocity Lifestyle & Experience Builder';
  } else if (discretionaryPct <= 45) {
    title = 'Structured Capital & Essentials Steward';
  } else if (top1 === 'AI + Tech' || top2 === 'AI + Tech') {
    title = 'Tech-Forward Independent Operator';
  } else if (top1 === 'Groceries' || top1 === 'Dining out') {
    title = 'Culinary & Urban Living Optimizer';
  }

  const monthlyStr = `$${Math.round(baselineMonthlyAverage).toLocaleString('en-US')}/mo`;

  return {
    badge: `PRIMARY ARCHETYPE · SYNTHESIZED FROM ${txCount.toLocaleString('en-US')} TRANSACTIONS`,
    title,
    summary: `Across ${totalMonthsCount} ${totalMonthsCount === 1 ? 'month' : 'months'} and ${accountCount} active ${accountCount === 1 ? 'account' : 'accounts'}, your average monthly outflow is ${monthlyStr} (${discretionaryPct.toFixed(1)}% discretionary). Capital concentrates primarily in ${top1}, ${top2}, and ${top3}.`,
    externalLens: `Financial rails register a ${discretionaryPct >= 60 ? 'high-discretionary' : 'balanced'} spending profile averaging ${monthlyStr} across ${accountCount} connected ${accountCount === 1 ? 'account' : 'accounts'}, led by ${top1} and ${top2}.`,
    internalLens: `Your ledger reflects deliberate tradeoffs across ${topCategories.length} tracked categories—balancing fixed stability (${(100 - discretionaryPct).toFixed(1)}%) with intentional allocation toward ${top1} and ${top2}.`,
  };
}

function buildLivePillars({
  catTotals,
  catMerchants,
  totalMonthsCount,
  baselineMonthlyAverage,
  allTransactions,
}) {
  const sortedCats = Object.entries(catTotals)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  const groceryTotal = catTotals['Groceries'] || 0;
  const takeoutTotal = catTotals['Takeouts'] || 0;
  const diningTotal = catTotals['Dining out'] || 0;
  const storeFoodTotal = catTotals['Store Bought Food'] || 0;
  const foodTotal = groceryTotal + takeoutTotal + diningTotal + storeFoodTotal;

  const pillars = [];
  const usedCats = new Set();

  // Pillar 1: Culinary / Nutrition if any food categories exist
  if (foodTotal > 0) {
    usedCats.add('Groceries');
    usedCats.add('Takeouts');
    usedCats.add('Dining out');
    usedCats.add('Store Bought Food');
    const foodMonthly = foodTotal / totalMonthsCount;
    const homeCookingRatio = (groceryTotal / foodTotal) * 100;
    const topFoodMerchant =
      Object.entries(catMerchants['Groceries'] || catMerchants['Dining out'] || catMerchants['Takeouts'] || {})
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Local Markets';

    pillars.push({
      id: 'nutrition',
      plainTag: 'FOOD & NUTRITION',
      plainSubtext: `${homeCookingRatio.toFixed(1)}% groceries · $${Math.round(foodMonthly).toLocaleString('en-US')}/mo`,
      title: 'Culinary & Nutrition Profile',
      badge: `${homeCookingRatio.toFixed(1)}% Grocery Share`,
      monthlyAllocation: `$${foodMonthly.toFixed(0)}/mo`,
      subtext: `Led by ${topFoodMerchant}`,
      headline:
        homeCookingRatio >= 45
          ? 'Home groceries anchor your daily food baseline.'
          : 'Convenience & social dining lead your food mix.',
      narrative: `Food & dining averages $${Math.round(foodMonthly).toLocaleString('en-US')}/mo across ${totalMonthsCount} ${totalMonthsCount === 1 ? 'month' : 'months'}: ${homeCookingRatio.toFixed(1)}% supermarkets, ${((takeoutTotal / foodTotal) * 100).toFixed(1)}% takeout, and ${((diningTotal / foodTotal) * 100).toFixed(1)}% dining out.`,
      stats: [
        { label: 'Grocery Share', value: `${homeCookingRatio.toFixed(1)}%` },
        { label: 'Dining Out', value: `$${Math.round(diningTotal / totalMonthsCount).toLocaleString('en-US')}/mo` },
        { label: 'Takeouts', value: `$${Math.round(takeoutTotal / totalMonthsCount).toLocaleString('en-US')}/mo` },
      ],
      color: 'cyan',
    });
  }

  // Remaining top categories to populate up to 4 behavioral pillars
  const pillarSlots = [
    { id: 'compute', color: 'lime', defaultTitle: 'Primary Spend Vector' },
    { id: 'longevity', color: 'emerald', defaultTitle: 'Core Living Allocation' },
    { id: 'curation', color: 'amber', defaultTitle: 'Secondary Focus Vector' },
  ];

  const remainingCats = sortedCats.filter((c) => !usedCats.has(c.name));
  for (const slot of pillarSlots) {
    if (pillars.length >= 4) break;
    const cat = remainingCats.shift();
    if (!cat) break;

    const monthlyAvg = cat.amount / totalMonthsCount;
    const sharePct = baselineMonthlyAverage > 0 ? (monthlyAvg / baselineMonthlyAverage) * 100 : 0;
    const merchantsObj = catMerchants[cat.name] || {};
    const rankedMerchants = Object.entries(merchantsObj).sort((a, b) => b[1] - a[1]);
    const topMerchant = rankedMerchants[0]?.[0] || cat.name;
    const merchantCount = rankedMerchants.length;
    const txCountInCat = allTransactions.filter((t) => t.category === cat.name).length;

    pillars.push({
      id: slot.id,
      plainTag: cat.name.toUpperCase(),
      plainSubtext: `${merchantCount} payees · $${Math.round(monthlyAvg).toLocaleString('en-US')}/mo`,
      title: `${cat.name} Allocation`,
      badge: `${sharePct.toFixed(1)}% of Spend`,
      monthlyAllocation: `$${monthlyAvg.toFixed(0)}/mo`,
      subtext: `Top: ${topMerchant}`,
      headline: `${cat.name} represents ${sharePct.toFixed(1)}% of your active run-rate.`,
      narrative: `Across ${txCountInCat} recorded transactions and ${merchantCount} unique merchants, ${cat.name} totals $${Math.round(cat.amount).toLocaleString('en-US')} ($${Math.round(monthlyAvg).toLocaleString('en-US')}/mo avg), led by ${topMerchant}.`,
      stats: [
        { label: 'Monthly Avg', value: `$${Math.round(monthlyAvg).toLocaleString('en-US')}/mo` },
        { label: 'Merchants', value: `${merchantCount} Active` },
        { label: 'Transactions', value: `${txCountInCat} txs` },
      ],
      color: slot.color,
    });
  }

  return pillars;
}

function buildLiveAnnualLevers({ catTotals, totalMonthsCount, recurringItems }) {
  const levers = [];
  const monthly = (cat) => (catTotals[cat] || 0) / totalMonthsCount;

  if (monthly('Takeouts') > 80) {
    const moSave = Math.round(monthly('Takeouts') * 0.25);
    const yrSave = moSave * 12;
    levers.push({
      id: 'delivery_annual',
      title: 'Trim Delivery & Courier Markups',
      icon: 'Utensils',
      annualImpact: yrSave,
      monthlyEquivalent: moSave,
      currentSpend: `~$${Math.round(monthly('Takeouts'))}/mo across takeout & delivery platforms`,
      tweak:
        'Shift 25% of delivery orders to pickup or home prep to eliminate service fees, surge pricing, and courier tips.',
      annualRoi: `+$${yrSave.toLocaleString('en-US')} / yr saved`,
    });
  }

  if (monthly('Local Travel - Private') > 80) {
    const moSave = Math.round(monthly('Local Travel - Private') * 0.30);
    const yrSave = moSave * 12;
    levers.push({
      id: 'transit_annual',
      title: 'Optimize Short-Hop Private Rides',
      icon: 'Car',
      annualImpact: yrSave,
      monthlyEquivalent: moSave,
      currentSpend: `~$${Math.round(monthly('Local Travel - Private'))}/mo on rideshares & private transit`,
      tweak:
        'Substitute public transit or walking for short daytime trips to trim peak-hour surge multipliers.',
      annualRoi: `+$${yrSave.toLocaleString('en-US')} / yr saved`,
    });
  }

  const diningMo = monthly('Dining out');
  if (diningMo > 150) {
    const moSave = Math.round(diningMo * 0.20);
    const yrSave = moSave * 12;
    levers.push({
      id: 'dining_annual',
      title: 'Cap Discretionary Dining Variance',
      icon: 'Utensils',
      annualImpact: yrSave,
      monthlyEquivalent: moSave,
      currentSpend: `~$${Math.round(diningMo)}/mo in restaurant & bar outings`,
      tweak:
        'Set a monthly dining cadence target and reserve higher-ticket outings for planned occasions.',
      annualRoi: `+$${yrSave.toLocaleString('en-US')} / yr saved`,
    });
  }

  const techMo = monthly('AI + Tech') + monthly('Subscriptions');
  if (techMo > 60 || recurringItems.length >= 3) {
    const baseMo = techMo > 0 ? techMo : recurringItems.reduce((s, r) => s + r.avgAmount, 0);
    const moSave = Math.max(20, Math.round(baseMo * 0.15));
    const yrSave = moSave * 12;
    levers.push({
      id: 'subscriptions_audit',
      title: 'Audit Overlapping Subscriptions',
      icon: 'Tv',
      annualImpact: yrSave,
      monthlyEquivalent: moSave,
      currentSpend: `~$${Math.round(baseMo)}/mo across recurring tools & services`,
      tweak:
        'Consolidate redundant plans, switch high-use tools to annual billing discounts, and pause seasonal memberships.',
      annualRoi: `+$${yrSave.toLocaleString('en-US')} / yr saved`,
    });
  }

  const retailMo = monthly('Shopping') + monthly('On the looks');
  if (retailMo > 150 && levers.length < 4) {
    const moSave = Math.round(retailMo * 0.20);
    const yrSave = moSave * 12;
    levers.push({
      id: 'retail_pacing',
      title: 'Introduce a 48-Hour Retail Cooling Rule',
      icon: 'Palette',
      annualImpact: yrSave,
      monthlyEquivalent: moSave,
      currentSpend: `~$${Math.round(retailMo)}/mo on retail & apparel purchases`,
      tweak:
        'Batch discretionary retail into a fixed monthly allowance to curb impulse purchases.',
      annualRoi: `+$${yrSave.toLocaleString('en-US')} / yr saved`,
    });
  }

  const travelMo = monthly('Vacation');
  if (travelMo > 150 && levers.length < 4) {
    const moSave = Math.round(travelMo * 0.15);
    const yrSave = moSave * 12;
    levers.push({
      id: 'travel_annual',
      title: 'Advance Booking & Points Optimization',
      icon: 'ShieldCheck',
      annualImpact: yrSave,
      monthlyEquivalent: moSave,
      currentSpend: `~$${Math.round(travelMo)}/mo averaged on travel & lodging`,
      tweak:
        'Book flights and accommodations 45+ days out and apply transferable card rewards to peak fares.',
      annualRoi: `+$${yrSave.toLocaleString('en-US')} / yr saved`,
    });
  }

  return levers.sort((a, b) => b.annualImpact - a.annualImpact).slice(0, 4);
}

export function computePersonaIntelligence(allTransactions = [], { isDemo } = {}) {
  if (!allTransactions || allTransactions.length === 0) {
    return null;
  }

  const isDemoDataset = typeof isDemo === 'boolean' ? isDemo : detectSyntheticDemo(allTransactions);
  const uniqueAccounts = new Set(allTransactions.map((t) => t.account).filter(Boolean));
  const accountCount = Math.max(uniqueAccounts.size, 1);

  // Group transactions by month
  const monthMap = {};
  const catMerchants = {};
  for (const t of allTransactions) {
    const m = t.month || (t.date ? t.date.slice(0, 7) : '2026-09');
    if (!monthMap[m]) {
      monthMap[m] = {
        month: m,
        total: 0,
        txCount: 0,
        byCategory: {},
        byPayee: {},
        discretionary: 0,
        fixed: 0,
        txs: [],
      };
    }
    const amt = Number(t.amount) || 0;
    const cat = t.category || 'Other';
    const payee = t.payee || t.merchantName || 'Merchant';

    monthMap[m].total += amt;
    monthMap[m].txCount += 1;
    monthMap[m].byCategory[cat] = (monthMap[m].byCategory[cat] || 0) + amt;
    monthMap[m].byPayee[payee] = (monthMap[m].byPayee[payee] || 0) + amt;
    if (t.isDiscretionary) {
      monthMap[m].discretionary += amt;
    } else {
      monthMap[m].fixed += amt;
    }
    monthMap[m].txs.push(t);

    if (!catMerchants[cat]) catMerchants[cat] = {};
    catMerchants[cat][payee] = (catMerchants[cat][payee] || 0) + amt;
  }

  const sortedMonths = Object.keys(monthMap).sort();
  const totalMonthsCount = sortedMonths.length || 1;
  const grandTotal = Object.values(monthMap).reduce((sum, m) => sum + m.total, 0);
  const baselineMonthlyAverage = grandTotal / totalMonthsCount;
  const totalDiscretionary = Object.values(monthMap).reduce((sum, m) => sum + m.discretionary, 0);
  const overallDiscretionaryPct = grandTotal > 0 ? (totalDiscretionary / grandTotal) * 100 : 0;

  // Month-by-month evolution calculations
  const monthlyDeltas = {};
  for (let i = 0; i < sortedMonths.length; i++) {
    const curMonth = sortedMonths[i];
    const prevMonth = i > 0 ? sortedMonths[i - 1] : null;

    const cur = monthMap[curMonth];
    const prev = prevMonth ? monthMap[prevMonth] : null;

    const curTotal = cur.total;
    const prevTotal = prev ? prev.total : curTotal;
    const momDiff = prev ? curTotal - prevTotal : 0;
    const momPct = prev && prevTotal > 0 ? (momDiff / prevTotal) * 100 : 0;

    const vsAvgDiff = curTotal - baselineMonthlyAverage;
    const vsAvgPct = baselineMonthlyAverage > 0 ? (vsAvgDiff / baselineMonthlyAverage) * 100 : 0;

    const allCats = new Set([
      ...Object.keys(cur.byCategory),
      ...(prev ? Object.keys(prev.byCategory) : []),
    ]);

    const catDeltas = [];
    for (const cat of allCats) {
      const curCatVal = cur.byCategory[cat] || 0;
      const prevCatVal = prev ? prev.byCategory[cat] || 0 : curCatVal;
      const diff = curCatVal - prevCatVal;
      const pct = prevCatVal > 0 ? (diff / prevCatVal) * 100 : diff > 0 ? 100 : 0;
      catDeltas.push({
        category: cat,
        current: curCatVal,
        previous: prevCatVal,
        diff,
        pct,
      });
    }

    const surges = catDeltas
      .filter((c) => c.diff > 25)
      .sort((a, b) => b.diff - a.diff);

    const savings = catDeltas
      .filter((c) => c.diff < -25)
      .sort((a, b) => a.diff - b.diff);

    const wins = [];
    const focusAreas = [];

    if (vsAvgDiff < 0) {
      wins.push({
        title: 'Below-Baseline Spend Discipline',
        desc: `Spending was $${Math.abs(vsAvgDiff).toFixed(0)} (${Math.abs(vsAvgPct).toFixed(1)}%) below your ${totalMonthsCount}-month average run-rate ($${baselineMonthlyAverage.toFixed(0)}/mo).`,
        type: 'positive',
      });
    }
    if (savings.length > 0) {
      const topSave = savings[0];
      wins.push({
        title: `Decisive Trim in ${topSave.category}`,
        desc: `Successfully reduced ${topSave.category} outlay by $${Math.abs(topSave.diff).toFixed(0)} (${Math.abs(topSave.pct).toFixed(0)}% drop vs prior month).`,
        type: 'positive',
      });
    }
    wins.push({
      title: 'Consolidated Multi-Account Visibility',
      desc: `Tracked ${cur.txCount} transactions cleanly across ${accountCount} active ${accountCount === 1 ? 'account' : 'accounts'} with zero untracked spend.`,
      type: 'positive',
    });

    if (surges.length > 0) {
      const topSurge = surges[0];
      focusAreas.push({
        title: `Expansion in ${topSurge.category}`,
        desc: `Increased by +$${topSurge.diff.toFixed(0)} (+${topSurge.pct.toFixed(0)}%). Verify whether this reflects intentional spend or discretionary drift.`,
        urgency: 'medium',
      });
    }
    if (cur.byCategory['Takeouts'] && cur.byCategory['Takeouts'] > (isDemoDataset ? 600 : 250)) {
      focusAreas.push({
        title: 'Convenience App Surcharges',
        desc: `Delivery meals totaled $${cur.byCategory['Takeouts'].toFixed(0)}. Roughly 22% ($${(cur.byCategory['Takeouts'] * 0.22).toFixed(0)}) goes toward courier fees and platform markups.`,
        urgency: 'low',
      });
    }

    // Dynamic Month-Specific Savings Levers derived from THIS month's actual charges
    const mLevers = [];
    const byCat = cur.byCategory;

    if (byCat['Takeouts'] && byCat['Takeouts'] > 150) {
      const appFees = Math.round(byCat['Takeouts'] * 0.22);
      mLevers.push({
        id: 'takeout_fees',
        title: 'Consolidate Food Delivery Fees',
        icon: 'Utensils',
        monthlyImpact: appFees,
        currentSpend: `$${Math.round(byCat['Takeouts'])} on delivery & takeout in ${curMonth}`,
        monthlyAction: 'Limit courier delivery to 2 nights/week; pick up nearby orders on foot',
        monthlyRoi: `+$${appFees} / mo cash`,
      });
    }

    if (byCat['Local Travel - Private'] && byCat['Local Travel - Private'] > 120) {
      const transitSavings = Math.round(byCat['Local Travel - Private'] * 0.35);
      mLevers.push({
        id: 'transit_gridlock',
        title: 'Swap Short Private Rideshares',
        icon: 'Car',
        monthlyImpact: transitSavings,
        currentSpend: `$${Math.round(byCat['Local Travel - Private'])} on private rides in ${curMonth}`,
        monthlyAction: isDemoDataset
          ? 'Take express MTA OMNY subway or walk for trips under 15 blocks to beat rush hour traffic'
          : 'Use public transit or walking for short urban trips during peak surge windows',
        monthlyRoi: `+$${transitSavings} / mo cash`,
      });
    }

    if (byCat['On the looks'] && byCat['On the looks'] > 400) {
      const apparelSavings = Math.min(Math.round(byCat['On the looks'] * 0.25), 650);
      mLevers.push({
        id: 'apparel_pacing',
        title: 'Pace Wardrobe Acquisitions',
        icon: 'Palette',
        monthlyImpact: apparelSavings,
        currentSpend: `$${Math.round(byCat['On the looks'])} on apparel & looks in ${curMonth}`,
        monthlyAction: 'Space out wardrobe purchases across quarters to smooth discretionary spikes',
        monthlyRoi: `+$${apparelSavings} / mo cash`,
      });
    }

    if (byCat['Professional Services'] && byCat['Professional Services'] > 250) {
      const profSavings = Math.round(byCat['Professional Services'] * 0.5);
      mLevers.push({
        id: 'prof_services',
        title: 'Audit Advisory & Retainer Scope',
        icon: 'ShieldCheck',
        monthlyImpact: profSavings,
        currentSpend: `$${Math.round(byCat['Professional Services'])} on advisory services in ${curMonth}`,
        monthlyAction: 'Review scope of work to eliminate idle retainers and ad-hoc advisory fees',
        monthlyRoi: `+$${profSavings} / mo cash`,
      });
    }

    if (byCat['Dining out'] && byCat['Dining out'] > 200) {
      const diningSavings = Math.round(byCat['Dining out'] * 0.25);
      mLevers.push({
        id: 'dining_out',
        title: 'Trim Discretionary Dining Evenings',
        icon: 'Utensils',
        monthlyImpact: diningSavings,
        currentSpend: `$${Math.round(byCat['Dining out'])} on restaurant dining in ${curMonth}`,
        monthlyAction: 'Host dinner at home once more per month; reserve dining out for anchor gatherings',
        monthlyRoi: `+$${diningSavings} / mo cash`,
      });
    }

    if (byCat['House Keeping'] && byCat['House Keeping'] > 250) {
      const hkSavings = Math.round(byCat['House Keeping'] * 0.30);
      mLevers.push({
        id: 'house_keeping',
        title: 'Standardize Home Upkeep Cadence',
        icon: 'CheckCheck',
        monthlyImpact: hkSavings,
        currentSpend: `$${Math.round(byCat['House Keeping'])} on home upkeep in ${curMonth}`,
        monthlyAction: 'Establish a predictable bi-weekly cadence to avoid ad-hoc surge charges',
        monthlyRoi: `+$${hkSavings} / mo cash`,
      });
    }

    if (byCat['Shopping'] && byCat['Shopping'] > 200) {
      const shopSavings = Math.round(byCat['Shopping'] * 0.20);
      mLevers.push({
        id: 'retail_cap',
        title: 'Trim Discretionary Retail Outlay',
        icon: 'Sparkles',
        monthlyImpact: shopSavings,
        currentSpend: `$${Math.round(byCat['Shopping'])} on general retail in ${curMonth}`,
        monthlyAction: 'Apply a 48-hour wait window on non-essential online cart checkouts',
        monthlyRoi: `+$${shopSavings} / mo cash`,
      });
    }

    const sortedLevers = mLevers.sort((a, b) => b.monthlyImpact - a.monthlyImpact);
    const top3MonthlyLevers = sortedLevers.slice(0, 3);
    const monthSavingsTotal = top3MonthlyLevers.reduce((s, l) => s + l.monthlyImpact, 0);

    monthlyDeltas[curMonth] = {
      month: curMonth,
      previousMonth: prevMonth,
      totalSpend: curTotal,
      previousSpend: prevTotal,
      momDiff,
      momPct,
      vsAvgDiff,
      vsAvgPct,
      surges,
      savings,
      wins,
      focusAreas,
      savingsLevers: top3MonthlyLevers,
      monthlySavingsTotal: monthSavingsTotal,
      byCategory: cur.byCategory,
      txCount: cur.txCount,
      fixed: cur.fixed,
      discretionary: cur.discretionary,
      discretionaryRatio: curTotal > 0 ? (cur.discretionary / curTotal) * 100 : 0,
    };
  }

  // Overall category totals
  const catTotals = {};
  for (const m of Object.values(monthMap)) {
    for (const [c, amt] of Object.entries(m.byCategory)) {
      catTotals[c] = (catTotals[c] || 0) + amt;
    }
  }

  const topCategories = Object.entries(catTotals)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  let archetype;
  let pillars;
  let annualFixedSavingsLevers;
  let identityAlignmentScore;

  if (isDemoDataset) {
    const aiMonthlyRunRate = (catTotals['AI + Tech'] || 0) / totalMonthsCount || 1000.0;
    const longevityMonthlyRunRate = ((catTotals['Health'] || 0) + (catTotals['Medical'] || 0)) / totalMonthsCount || 1832.64;
    const groceryMonthlyAvg = (catTotals['Groceries'] || 0) / totalMonthsCount;
    const diningMonthlyAvg = (catTotals['Dining out'] || 0) / totalMonthsCount;
    const totalFoodAvg = groceryMonthlyAvg + diningMonthlyAvg + ((catTotals['Takeouts'] || 0) / totalMonthsCount);
    const homeCookingRatio = totalFoodAvg > 0 ? (groceryMonthlyAvg / totalFoodAvg) * 100 : 42.0;

    archetype = {
      badge: `PRIMARY ARCHETYPE · SYNTHESIZED FROM ${allTransactions.length.toLocaleString('en-US')} TRANSACTIONS`,
      title: 'High-Velocity Tech Founder',
      summary:
        'Classified as a Super-Prime urban technology founder with top-decile discretionary purchasing power. Capital allocation is heavily concentrated in AI cloud compute infrastructure, preventative longevity memberships, and curated dining—maintaining a flawless 0% revolving debt carrying friction.',
      externalLens:
        'Classified as an elite-tier, low-default risk urban technology executive with high discretionary purchasing capacity. Algorithms perceive you as a consumer prioritizing top-decile cloud compute, luxury biohacking clubs, high-end bespoke garments, and organic culinary goods.',
      internalLens:
        "This is deliberate life architecture: you aren't spending to signal status; you are buying back cognitive latency, preserving physical resilience, supporting generational craftsmanship, and creating memory dividends that compound over decades.",
    };

    pillars = [
      {
        id: 'compute',
        plainTag: 'TECH & AI COMPUTE',
        plainSubtext: `13 tools · $${Math.round(aiMonthlyRunRate).toLocaleString('en-US')}/mo cloud stack`,
        title: 'Frontier Cognitive Leverage',
        badge: 'Top 0.5% Compute Velocity',
        monthlyAllocation: `$${aiMonthlyRunRate.toFixed(2)}/mo`,
        subtext: '13 Active AI & GPU Tools',
        headline: 'You operate with algorithmic amplification.',
        narrative:
          'The financial ledger reveals an architect who refuses human latency bottlenecks. With dedicated capital deployed into OpenAI ChatGPT Pro, Modal GPU compute, Cursor, and Runway, algorithms see a builder augmenting personal cognition into an autonomous intellectual powerhouse.',
        stats: [
          { label: 'AI Stack', value: `$${aiMonthlyRunRate.toFixed(0)}/mo` },
          { label: 'Active Tools', value: '13 Suite APIs' },
          { label: 'Utilization', value: '100% Active' },
        ],
        color: 'lime',
      },
      {
        id: 'longevity',
        plainTag: 'HEALTH & LONGEVITY',
        plainSubtext: `5 protocols · $${Math.round(longevityMonthlyRunRate).toLocaleString('en-US')}/mo wellness`,
        title: 'Biological Sovereignty & Longevity',
        badge: 'Peak Bio-Telemetry Tier',
        monthlyAllocation: `$${longevityMonthlyRunRate.toFixed(2)}/mo`,
        subtext: '5 Health & Recovery Protocols',
        headline: 'You treat human vitality as core enterprise equity.',
        narrative:
          'Where peers bleed energy into lifestyle friction, your transactions point toward biological endurance: Remedy Place NAD+ cellular infusions, Equinox Tier X biometric training, Whoop telemetries, and bi-weekly Mindful Therapy. The world registers a high-performance executive investing in decade-scale stamina.',
        stats: [
          { label: 'Longevity protocols', value: `$${Math.round(longevityMonthlyRunRate).toLocaleString('en-US')}/mo` },
          { label: 'Cellular IV', value: 'NAD+ Tier' },
          { label: 'Medical Debt', value: '$0.00 (Zero)' },
        ],
        color: 'emerald',
      },
      {
        id: 'curation',
        plainTag: 'WARDROBE & LIVING',
        plainSubtext: 'Comme & Bode · 0% fast fashion',
        title: 'Quiet Sartorial & Spatial Curation',
        badge: 'Archival Craftsmanship',
        monthlyAllocation: `$${((catTotals['On the looks'] || 0) / totalMonthsCount).toFixed(0)}/mo`,
        subtext: 'Bespoke Textiles & Architecture',
        headline: 'You value enduring provenance over ephemeral hype.',
        narrative:
          'Your sartorial footprint bypasses mass-luxury logos in favor of radical craft: Comme des Garçons West Chelsea runway, bespoke Bode Hester Street antique quilts, and private Kyoto machiya chalets. External algorithms classify you as a discerning aesthetic collector who invests in timeless material culture.',
        stats: [
          { label: 'Primary Studios', value: 'Comme & Bode' },
          { label: 'Fast Fashion', value: '0.0% Zero' },
          { label: 'Sanctuaries', value: 'Kyoto & Alps' },
        ],
        color: 'amber',
      },
      {
        id: 'nutrition',
        plainTag: 'FOOD & GROCERIES',
        plainSubtext: `${homeCookingRatio.toFixed(1)}% home cooking · Whole Foods & bistros`,
        title: 'Disciplined Nutritional Anchor',
        badge: `${homeCookingRatio.toFixed(1)}% Cooking Discipline`,
        monthlyAllocation: `$${groceryMonthlyAvg.toFixed(0)}/mo`,
        subtext: 'Organic Supermarkets & Curated Bistros',
        headline: 'You maintain an unshakeable dietary fortress.',
        narrative:
          'High-frequency fresh market purchases at Whole Foods Bowery and Weee! Asian organics provide an intentional culinary shield. Rather than defaulting to repetitive delivery dependency, you treat dining out at Via Carota and Balthazar as intentional social celebrations.',
        stats: [
          { label: 'Cooking Ratio', value: `${homeCookingRatio.toFixed(1)}% Home` },
          { label: 'Bistros / Dining', value: `$${diningMonthlyAvg.toFixed(0)}/mo` },
          { label: 'Clean Fuel', value: '100% Organic' },
        ],
        color: 'cyan',
      },
    ];

    annualFixedSavingsLevers = [
      {
        id: 'sports_streaming',
        title: 'Pause Off-Season Sports Pass',
        icon: 'Tv',
        annualImpact: 400.0,
        monthlyEquivalent: 33.33,
        currentSpend: '$99.99/mo for YouTube TV 4K + NBA League Pass',
        tweak:
          'Pause sports packages during the 4-month summer off-season. Settings, DVR recordings, and preferences stay saved.',
        annualRoi: '+$400 / yr saved',
      },
      {
        id: 'annual_cards',
        title: 'Deduplicate Premium Card Annual Fees',
        icon: 'ShieldCheck',
        annualImpact: 1200.0,
        monthlyEquivalent: 100.0,
        currentSpend: '$1,640/yr across Amex Platinum ($695), CSR ($550) & Venture X ($395)',
        tweak:
          'Consolidate overlapping concierge, airport lounge, and hotel credit benefits to eliminate redundant annual card fee friction.',
        annualRoi: '+$1,200 / yr saved',
      },
      {
        id: 'delivery_annual',
        title: 'Eliminate Annual Food Courier Fees',
        icon: 'Utensils',
        annualImpact: 1920.0,
        monthlyEquivalent: 160.0,
        currentSpend: '~$285/mo on delivery platform markups, surge fees & courier tips',
        tweak:
          'Cap food delivery to 2 planned nights per week and pick up fresh bistro orders on foot over the 52-week calendar year.',
        annualRoi: '+$1,920 / yr saved',
      },
      {
        id: 'transit_annual',
        title: 'Annual Gridlock Short-Hop Transit Shift',
        icon: 'Car',
        annualImpact: 2880.0,
        monthlyEquivalent: 240.0,
        currentSpend: '~$420/mo on 1-mile midtown rush hour rideshares (4.2 mph)',
        tweak:
          'Consistently take the express MTA OMNY subway or walk for trips under 15 blocks, saving money and dodging traffic year-round.',
        annualRoi: '+$2,880 / yr saved',
      },
    ];
    identityAlignmentScore = 94.8;
  } else {
    archetype = buildLiveArchetype({
      txCount: allTransactions.length,
      accountCount,
      totalMonthsCount,
      baselineMonthlyAverage,
      discretionaryPct: overallDiscretionaryPct,
      topCategories,
    });
    pillars = buildLivePillars({
      catTotals,
      catMerchants,
      totalMonthsCount,
      baselineMonthlyAverage,
      allTransactions,
    });
    annualFixedSavingsLevers = buildLiveAnnualLevers({
      catTotals,
      totalMonthsCount,
      recurringItems: [],
    });
    identityAlignmentScore = Math.min(98.5, Math.max(76.0, 100 - Math.abs(overallDiscretionaryPct - 55) * 0.25));
  }

  // Monthly Time Series Data for Line Chart
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthlySpendSeries = sortedMonths.map((m) => {
    const d = monthMap[m];
    const [year, monthNum] = m.split('-');
    const shortLabel = `${monthNames[parseInt(monthNum, 10) - 1] || monthNum} '${year.slice(2)}`;
    return {
      month: m,
      shortLabel,
      total: d.total,
      txCount: d.txCount,
      diffFromAvg: d.total - baselineMonthlyAverage,
      pctFromAvg: baselineMonthlyAverage > 0 ? ((d.total - baselineMonthlyAverage) / baselineMonthlyAverage) * 100 : 0,
    };
  });

  const totalAnnualSavingsPotential = annualFixedSavingsLevers.reduce((s, l) => s + l.annualImpact, 0);
  const totalMonthlyRunRateSavings = totalAnnualSavingsPotential / 12;
  const threeYearCompoundWealth = totalAnnualSavingsPotential * 3 * 1.12;

  return {
    isDemo: isDemoDataset,
    sortedMonths,
    baselineMonthlyAverage,
    monthlyDeltas,
    monthlySpendSeries,
    archetype,
    pillars,
    annualFixedSavingsLevers,
    savingsLevers: annualFixedSavingsLevers,
    totalMonthlySavingsPotential: totalMonthlyRunRateSavings,
    totalAnnualSavingsPotential,
    totalMonthlyRunRateSavings,
    threeYearCompoundWealth,
    identityAlignmentScore: Math.round(identityAlignmentScore * 10) / 10,
  };
}
