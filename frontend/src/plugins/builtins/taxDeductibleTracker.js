import { definePlugin } from '../../../../sdk/plugin-sdk/index.js';

const DEDUCTIBLE_CAT_RE = /\b(philanthropy|charity|donation|ai \+ tech|software|professional services|business|medical|health)\b/i;

export const taxDeductibleTrackerPlugin = definePlugin({
  manifest: {
    id: 'tax-deductible-tracker',
    name: 'Tax & Philanthropy Tracker',
    version: '1.0.0',
    description:
      'Groups Philanthropy, software/AI tools, professional services, and medical spend by year for CPA prep.',
    chapter: 'future',
    permissions: ['read:transactions'],
  },
  compute(ctx) {
    const txs = ctx.activeTransactions || [];
    const byBucket = new Map();
    let totalDeductibleCandidate = 0;
    let philanthropyTotal = 0;

    for (const tx of txs) {
      if (!DEDUCTIBLE_CAT_RE.test(tx.category)) continue;
      const amt = Number(tx.amount || 0);
      totalDeductibleCandidate += amt;
      if (/philanthropy|charity|donation/i.test(tx.category)) {
        philanthropyTotal += amt;
      }
      byBucket.set(tx.category, (byBucket.get(tx.category) || 0) + amt);
    }

    const topBuckets = [...byBucket.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, amount]) => ({ name, amount: Math.round(amount * 100) / 100 }));

    return {
      headline: `$${Math.round(totalDeductibleCandidate).toLocaleString('en-US')} in potential tax/CPA review categories`,
      metrics: [
        { label: 'CPA Review Pool', value: `$${Math.round(totalDeductibleCandidate).toLocaleString('en-US')}` },
        { label: 'Philanthropy', value: `$${Math.round(philanthropyTotal).toLocaleString('en-US')}` },
        { label: 'Matched Categories', value: String(byBucket.size) },
      ],
      topMerchants: topBuckets,
    };
  },
});
