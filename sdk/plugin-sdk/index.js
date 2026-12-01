/**
 * @fundtrack/plugin-sdk
 * Read-only, sandboxed Plugin SDK for building optional FundTrack analytical modules.
 */

export const VALID_CHAPTERS = Object.freeze([
  'pulse',
  'cashflow',
  'habits',
  'bills',
  'future',
  'receipts',
]);

export const VALID_PERMISSIONS = Object.freeze([
  'read:transactions',
  'read:subscriptions',
  'read:summary',
]);

export function validatePluginManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be an object'] };
  }
  if (!/^[a-z0-9][a-z0-9-]{2,48}$/.test(String(manifest.id || ''))) {
    errors.push('id must be 3-49 lowercase alphanumeric/hyphen characters');
  }
  if (!manifest.name || String(manifest.name).trim().length < 2) {
    errors.push('name is required');
  }
  if (!/^\d+\.\d+\.\d+$/.test(String(manifest.version || ''))) {
    errors.push('version must follow SemVer (e.g. 1.0.0)');
  }
  if (!VALID_CHAPTERS.includes(manifest.chapter)) {
    errors.push(`chapter must be one of: ${VALID_CHAPTERS.join(', ')}`);
  }
  if (!Array.isArray(manifest.permissions) || manifest.permissions.length === 0) {
    errors.push('permissions must be a non-empty array');
  } else {
    for (const perm of manifest.permissions) {
      if (!VALID_PERMISSIONS.includes(perm)) {
        errors.push(`unsupported permission '${perm}'`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function createReadOnlyPluginContext({
  manifest,
  activeTransactions = [],
  fullHorizonTransactions = [],
  recurringSubscriptions = [],
  summary = {},
  periodLabel = 'All Months',
  hideAmounts = false,
}) {
  const perms = new Set(manifest?.permissions || []);
  const freezeTx = (tx) =>
    Object.freeze({
      id: String(tx?.id || ''),
      date: String(tx?.date || ''),
      payee: String(tx?.payee || tx?.merchantName || 'Unknown'),
      amount: Number(tx?.amount || 0),
      category: String(tx?.category || 'Uncategorized'),
      account: String(tx?.account || 'Primary Account'),
      type: String(tx?.type || 'discretionary'),
    });

  return Object.freeze({
    periodLabel: String(periodLabel || 'All Months'),
    hideAmounts: Boolean(hideAmounts),
    activeTransactions: perms.has('read:transactions')
      ? Object.freeze(activeTransactions.map(freezeTx))
      : Object.freeze([]),
    fullHorizonTransactions: perms.has('read:transactions')
      ? Object.freeze(fullHorizonTransactions.map(freezeTx))
      : Object.freeze([]),
    recurringSubscriptions: perms.has('read:subscriptions')
      ? Object.freeze(recurringSubscriptions.map((s) => Object.freeze({ ...s })))
      : Object.freeze([]),
    summary: perms.has('read:summary') ? Object.freeze({ ...summary }) : Object.freeze({}),
  });
}

export function definePlugin(spec) {
  const check = validatePluginManifest(spec?.manifest);
  if (!check.valid) {
    throw new Error(`Invalid FundTrack plugin manifest: ${check.errors.join('; ')}`);
  }
  if (typeof spec?.compute !== 'function') {
    throw new Error(`Plugin '${spec.manifest.id}' must provide a compute(context) function`);
  }
  return Object.freeze({
    manifest: Object.freeze({
      ...spec.manifest,
      permissions: Object.freeze([...spec.manifest.permissions]),
    }),
    compute: spec.compute,
  });
}
