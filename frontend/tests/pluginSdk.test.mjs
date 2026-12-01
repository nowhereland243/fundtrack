import test from 'node:test';
import assert from 'node:assert/strict';

import {
  definePlugin,
  validatePluginManifest,
  createReadOnlyPluginContext,
} from '../../sdk/plugin-sdk/index.js';
import { travelFootprintPlugin } from '../src/plugins/builtins/travelFootprint.js';
import { taxDeductibleTrackerPlugin } from '../src/plugins/builtins/taxDeductibleTracker.js';
import { runPluginsForChapter } from '../src/plugins/pluginHost.js';

const SAMPLE_TXS = [
  { id: '1', date: '2026-10-02', payee: 'Delta Airlines', amount: 420, category: 'Travel', account: 'Sapphire' },
  { id: '2', date: '2026-10-03', payee: 'Blue Bottle', amount: 12, category: 'Food & Dining', account: 'Sapphire' },
  { id: '3', date: '2026-10-03', payee: 'Kyoto Ramen', amount: 48, category: 'Travel', account: 'Sapphire' },
  { id: '4', date: '2026-10-05', payee: 'MoMA Membership', amount: 150, category: 'Philanthropy', account: 'Sapphire' },
  { id: '5', date: '2026-10-06', payee: 'Claude Pro', amount: 20, category: 'AI + Tech', account: 'Sapphire' },
];

test('validatePluginManifest rejects invalid manifests and accepts valid ones', () => {
  const bad = validatePluginManifest({ id: 'X', name: '', version: 'v1', chapter: 'invalid', permissions: [] });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 4);

  const good = validatePluginManifest(travelFootprintPlugin.manifest);
  assert.equal(good.valid, true);
});

test('createReadOnlyPluginContext enforces permissions and freezes data', () => {
  const ctx = createReadOnlyPluginContext({
    manifest: {
      id: 'summary-only',
      name: 'Summary Only',
      version: '1.0.0',
      chapter: 'pulse',
      permissions: ['read:summary'],
    },
    activeTransactions: SAMPLE_TXS,
    summary: { totalSpend: 650 },
  });

  assert.equal(ctx.activeTransactions.length, 0);
  assert.equal(ctx.summary.totalSpend, 650);
  assert.equal(Object.isFrozen(ctx), true);

  const txCtx = createReadOnlyPluginContext({
    manifest: travelFootprintPlugin.manifest,
    activeTransactions: SAMPLE_TXS,
  });
  assert.throws(() => {
    txCtx.activeTransactions[0].amount = 999999;
  }, TypeError);
});

test('travelFootprintPlugin and taxDeductibleTrackerPlugin compute accurate metrics', () => {
  const habitsRuns = runPluginsForChapter({
    chapter: 'habits',
    enabledPlugins: { 'travel-footprint': true, 'tax-deductible-tracker': true },
    activeData: { activeTransactions: SAMPLE_TXS },
    pluginOptions: { 'travel-footprint': { excludeAirAndHotels: true } },
  });
  assert.equal(habitsRuns.length, 1);
  assert.equal(habitsRuns[0].result.metrics[0].value, '$48');

  const futureRuns = runPluginsForChapter({
    chapter: 'future',
    enabledPlugins: { 'travel-footprint': true, 'tax-deductible-tracker': true },
    activeData: { activeTransactions: SAMPLE_TXS },
  });
  assert.equal(futureRuns.length, 1);
  assert.equal(futureRuns[0].result.metrics[0].value, '$170');
});

test('definePlugin throws on missing compute function', () => {
  assert.throws(() =>
    definePlugin({
      manifest: {
        id: 'valid-id',
        name: 'Valid',
        version: '1.0.0',
        chapter: 'pulse',
        permissions: ['read:summary'],
      },
    })
  );
});
