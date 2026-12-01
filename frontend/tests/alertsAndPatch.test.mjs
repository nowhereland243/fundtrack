import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeOpenAlerts,
  parseFundTrackFencedBlocks,
  verifyFundTrackClaims,
} from '../src/data/alertsEngine.js';

const SAMPLE_DATA = {
  summary: { totalSpend: 845, avgMonthlySpend: 422.5, monthsCount: 2 },
  months: [
    { month: '2026-10', categories: [{ name: 'Software & Tech', amount: 145 }] },
    { month: '2026-09', categories: [{ name: 'Food & Dining', amount: 700 }] },
  ],
  allTransactions: [
    { id: '1', date: '2026-09-10', payee: 'StreamBox', amount: 15, category: 'Software & Tech', account: 'Sapphire' },
    { id: '2', date: '2026-10-10', payee: 'StreamBox', amount: 22, category: 'Software & Tech', account: 'Sapphire' },
    { id: '3', date: '2026-10-11', payee: 'Cafe Uno', amount: 18.5, category: 'Food & Dining', account: 'Sapphire' },
    { id: '4', date: '2026-10-12', payee: 'Cafe Uno', amount: 18.5, category: 'Food & Dining', account: 'Sapphire' },
  ],
  recurringSubscriptions: [
    { payee: 'StreamBox', avgAmount: 18.5, annualized: 222 },
  ],
};

test('computeOpenAlerts detects price hikes and 3-day duplicate charges', () => {
  const { alerts } = computeOpenAlerts(SAMPLE_DATA, { dismissed: [], watchedBills: {} });
  const types = new Set(alerts.map((a) => a.type));
  assert.equal(types.has('price_hike'), true);
  assert.equal(types.has('duplicate_charge'), true);
});

test('parseFundTrackFencedBlocks and verifyFundTrackClaims work deterministically', () => {
  const md = [
    '```fundtrack-claims',
    '[{"metric":"total_spend","value":845},{"metric":"subscription_count","value":1}]',
    '```',
    '```fundtrack-patch',
    '[{"op":"watch_next_bill","merchant":"StreamBox","action":"cancel"}]',
    '```',
  ].join('\n');

  const parsed = parseFundTrackFencedBlocks(md);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.claims.length, 2);
  assert.equal(parsed.patches.length, 1);

  const check = verifyFundTrackClaims(parsed.claims, SAMPLE_DATA);
  assert.equal(check.allVerified, true);
  assert.equal(check.verifiedCount, 2);
});
