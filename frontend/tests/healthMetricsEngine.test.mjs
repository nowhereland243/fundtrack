import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeMonthPace,
  computeSpendingRhythm,
  computeLittleTaps,
  computeSafetyCushion,
  computePaycheckFlow,
  computeMoneyPulse,
  computeCardPayoffPlan,
} from '../src/data/healthMetricsEngine.js';

const SAMPLE_TXS = [
  { id: '1', date: '2026-11-01', month: '2026-11', payee: 'Rent Co', category: 'Rent', amount: 2400, isDiscretionary: false },
  { id: '2', date: '2026-11-02', month: '2026-11', payee: 'Blue Bottle Coffee', category: 'Store Bought Food', amount: 7.5, isDiscretionary: true },
  { id: '3', date: '2026-11-07', month: '2026-11', payee: 'Uber', category: 'Local Travel - Private', amount: 18.2, isDiscretionary: true },
  { id: '4', date: '2026-11-08', month: '2026-11', payee: 'Sweetgreen', category: 'Takeouts', amount: 16.5, isDiscretionary: true },
  { id: '5', date: '2026-11-15', month: '2026-11', payee: 'Delta Air Lines', category: 'Vacation', amount: 620, isDiscretionary: true },
  { id: '6', date: '2026-10-12', month: '2026-10', payee: 'Rent Co', category: 'Rent', amount: 2400, isDiscretionary: false },
];

test('computeMoneyPulse returns 4-part checkup with 0-100 sub-scores', () => {
  const res = computeMoneyPulse({
    profile: { monthlyTakeHome: 6200, liquidCash: 9600 },
    activeSummary: { avgMonthlySpend: 4600, fixedTotal: 2400, monthsCount: 1 },
    flexPaceStatus: 'calm',
    recurringMonthly: 412,
    hikesCount: 0,
  });
  assert.ok(res);
  assert.ok(res.score >= 0 && res.score <= 100);
  assert.equal(res.breakdown.length, 4);
  assert.deepEqual(
    res.breakdown.map((b) => b.label),
    ['Cashflow', 'Safety Cushion', 'Steady Habits', 'Bill Health']
  );
});

test('computeSafetyCushion computes runwayDays, dailyBurn, and daysTo90Target', () => {
  const res = computeSafetyCushion(9600, 3900);
  assert.equal(res.dailyBurn, 130);
  assert.equal(res.runwayDays, 74);
  assert.equal(res.daysTo90Target, 16);
});

test('computeMonthPace builds Day 1..daysInMonth cumulative series', () => {
  const res = computeMonthPace(
    SAMPLE_TXS,
    [
      { month: '2026-10', discretionary: 900 },
      { month: '2026-11', discretionary: 662.2 },
    ],
    { mode: 'month', month: '2026-11' }
  );
  assert.ok(res);
  assert.equal(res.dailyCumulativeSeries.length, 30);
  assert.equal(res.dailyCumulativeSeries[14].day, 15);
  assert.equal(res.dailyCumulativeSeries[15].actualCumulative, null);
});

test('computePaycheckFlow returns 4 ordered buckets', () => {
  const res = computePaycheckFlow(
    6200,
    { totalSpend: 4710, fixedTotal: 3220, discretionaryTotal: 1490 },
    [{ avgAmount: 412 }],
    1
  );
  assert.equal(res.buckets.length, 4);
  assert.equal(res.buckets[0].id, 'essentials');
  assert.equal(res.buckets[1].id, 'future');
  assert.equal(res.buckets[2].id, 'cushion');
  assert.equal(res.buckets[3].id, 'fun');
});

test('computeSpendingRhythm returns calendar cells and weekend/weekday breakdown', () => {
  const res = computeSpendingRhythm(SAMPLE_TXS, { mode: 'all' });
  assert.ok(res.calendar);
  assert.ok(res.calendar.cells.length >= 30);
  assert.ok(res.weekendPctOfSpend >= 0 && res.weekendPctOfSpend <= 100);
});

test('computeLittleTaps computes avgTap and habit clusters', () => {
  const res = computeLittleTaps(SAMPLE_TXS, 1);
  assert.equal(res.count, 3);
  assert.equal(res.avgTap, 14.07);
  assert.ok(res.clusters.length >= 2);
});

test('computeCardPayoffPlan enforces 3-rule engine, promo <=60d warning, and zero-guess factual utilization', () => {
  const plan = computeCardPayoffPlan(SAMPLE_TXS, [], {}, 400, {
    carriedCards: [
      { account: 'Chase Sapphire', balance: 2100, apr: 21.9, minPayment: 45, dueDay: 15, promoEnds: '' },
      { account: 'Amex Blue Cash', balance: 700, apr: 0, minPayment: 35, dueDay: 22, promoEnds: '2026-12' },
    ],
    creditLimitTotal: 20000,
    referenceDate: new Date('2026-11-29T12:00:00Z'),
  });

  assert.equal(plan.cards.length, 2);
  assert.equal(plan.cards[0].rule, 'PAY_EXTRA_HERE');
  assert.equal(plan.cards[1].rule, 'MIN_ONLY_SHIELDED');
  assert.equal(plan.cards[1].promoWarning, true);
  assert.equal('creditScore' in plan.creditPulse, false);
  assert.equal(plan.creditPulse.utilizationPct, 14);
  assert.equal(plan.creditPulse.onTimeStreakMonths, 2);

  const withoutLimit = computeCardPayoffPlan(SAMPLE_TXS, [], {}, 400, {
    carriedCards: [
      { account: 'Chase Sapphire', balance: 2100, apr: 21.9, minPayment: 45, dueDay: 15, promoEnds: '' },
    ],
    referenceDate: new Date('2026-11-29T12:00:00Z'),
  });
  assert.equal(withoutLimit.creditPulse.utilizationPct, null);
});
