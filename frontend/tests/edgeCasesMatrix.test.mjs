import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeOpenAlerts,
  computeCoverageGaps,
  parseFundTrackFencedBlocks,
  verifyFundTrackClaims,
} from '../src/data/alertsEngine.js';
import { travelFootprintPlugin } from '../src/plugins/builtins/travelFootprint.js';
import { taxDeductibleTrackerPlugin } from '../src/plugins/builtins/taxDeductibleTracker.js';
import { runPluginsForChapter } from '../src/plugins/pluginHost.js';

test('alertsEngine handles empty, null, and malformed dates without crashing', () => {
  const empty = { allTransactions: [], recurringSubscriptions: [], months: [], summary: {} };
  const res = computeOpenAlerts(empty, {});
  assert.deepEqual(res.alerts, []);
  assert.equal(res.coverage.hasGaps, false);

  const malformed = {
    allTransactions: [
      { id: '1', date: '', payee: null, amount: 'bad', account: '' },
      { id: '2', date: 'not-a-date', payee: 'X', amount: 0 },
    ],
  };
  const cov = computeCoverageGaps(malformed);
  assert.equal(cov.hasGaps, false);
});

test('alertsEngine enforces exact 5%/$1 price hike and 3-day duplicate boundaries', () => {
  const data = {
    allTransactions: [
      // 4.9% hike -> no alert
      { id: '1', date: '2026-09-01', payee: 'UnderPct', amount: 100, account: 'C' },
      { id: '2', date: '2026-10-01', payee: 'UnderPct', amount: 104.9, account: 'C' },
      // 5.0% & $1.00 hike -> alert
      { id: '3', date: '2026-09-01', payee: 'ExactHike', amount: 20, account: 'C' },
      { id: '4', date: '2026-10-01', payee: 'ExactHike', amount: 21, account: 'C' },
      // 3 days apart -> alert
      { id: '5', date: '2026-10-10', payee: 'Dup3', amount: 15, account: 'C' },
      { id: '6', date: '2026-10-13', payee: 'Dup3', amount: 15, account: 'C' },
      // 4 days apart -> no alert
      { id: '7', date: '2026-10-10', payee: 'Dup4', amount: 15, account: 'C' },
      { id: '8', date: '2026-10-14', payee: 'Dup4', amount: 15, account: 'C' },
    ],
    recurringSubscriptions: [{ payee: 'UnderPct' }, { payee: 'ExactHike' }],
  };
  const { alerts } = computeOpenAlerts(data, { dismissed: [], watchedBills: {} });
  const hikes = alerts.filter((a) => a.type === 'price_hike').map((a) => a.payee);
  const dups = alerts.filter((a) => a.type === 'duplicate_charge').map((a) => a.payee);
  assert.deepEqual(hikes, ['ExactHike']);
  assert.deepEqual(dups, ['Dup3']);
});

test('parseFundTrackFencedBlocks handles malformed JSON gracefully and verifyFundTrackClaims checks tolerances', () => {
  const bad = '```fundtrack-patch\n{not-json}\n```';
  const parsed = parseFundTrackFencedBlocks(bad);
  assert.equal(parsed.errors.length, 1);

  const check = verifyFundTrackClaims(
    [
      { metric: 'total_spend', value: 100.99 },
      { metric: 'total_spend', value: 101.01 },
      { metric: 'subscription_count', value: 2 },
    ],
    {
      summary: { totalSpend: 100, avgMonthlySpend: 100 },
      months: [{ month: '2026-10', categories: [{ name: 'Food', amount: 100 }] }],
      recurringSubscriptions: [{ payee: 'A' }, { payee: 'B' }],
    }
  );
  assert.deepEqual(
    check.results.map((r) => r.status),
    ['verified', 'mismatch', 'verified']
  );
});

test('plugins compute exact travel (with/without flights) and tax totals on empty and populated slices', () => {
  const emptyRuns = runPluginsForChapter({
    chapter: 'habits',
    enabledPlugins: { 'travel-footprint': true },
    activeData: { activeTransactions: [] },
  });
  assert.equal(emptyRuns[0].result.metrics[0].value, '$0');

  const txs = [
    { id: '1', date: '2026-10-01', payee: 'United Airlines', amount: 500, category: 'Travel' },
    { id: '2', date: '2026-10-01', payee: 'Tokyo Metro', amount: 25, category: 'Travel' },
    { id: '3', date: '2026-10-02', payee: 'Guggenheim', amount: 120, category: 'Philanthropy' },
  ];
  const fullTravel = travelFootprintPlugin.compute({ activeTransactions: txs }, { excludeAirAndHotels: false });
  const exTravel = travelFootprintPlugin.compute({ activeTransactions: txs }, { excludeAirAndHotels: true });
  assert.equal(fullTravel.metrics[0].value, '$525');
  assert.equal(exTravel.metrics[0].value, '$25');

  const taxRes = taxDeductibleTrackerPlugin.compute({ activeTransactions: txs });
  assert.equal(taxRes.metrics[0].value, '$120');
});
