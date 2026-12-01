import { createReadOnlyPluginContext } from '../../../sdk/plugin-sdk/index.js';
import { travelFootprintPlugin } from './builtins/travelFootprint.js';
import { taxDeductibleTrackerPlugin } from './builtins/taxDeductibleTracker.js';

const PLUGINS_STORAGE_KEY = 'fundtrack_plugins_v1';

export const BUILTIN_PLUGINS = [
  travelFootprintPlugin,
  taxDeductibleTrackerPlugin,
];

export function loadPluginPrefs() {
  const defaults = {
    'travel-footprint': false,
    'tax-deductible-tracker': false,
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(PLUGINS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      ...defaults,
      ...Object.fromEntries(
        BUILTIN_PLUGINS.map((p) => [
          p.manifest.id,
          typeof parsed[p.manifest.id] === 'boolean' ? parsed[p.manifest.id] : defaults[p.manifest.id],
        ])
      ),
    };
  } catch {
    return defaults;
  }
}

export function savePluginPrefs(prefs) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(prefs));
    }
  } catch {
    // ignore
  }
  return prefs;
}

export function runPluginsForChapter({
  chapter,
  enabledPlugins = {},
  activeData = {},
  fullHorizonTransactions = [],
  periodLabel = 'All Months',
  hideAmounts = false,
  pluginOptions = {},
}) {
  const out = [];
  for (const plugin of BUILTIN_PLUGINS) {
    if (plugin.manifest.chapter !== chapter) continue;
    if (!enabledPlugins[plugin.manifest.id]) continue;

    const ctx = createReadOnlyPluginContext({
      manifest: plugin.manifest,
      activeTransactions: activeData?.activeTransactions || activeData?.allTransactions || [],
      fullHorizonTransactions,
      recurringSubscriptions: activeData?.recurringSubscriptions || [],
      summary: activeData?.summary || {},
      periodLabel,
      hideAmounts,
    });

    const result = plugin.compute(ctx, pluginOptions[plugin.manifest.id] || {});
    out.push({
      manifest: plugin.manifest,
      result,
    });
  }
  return out;
}
