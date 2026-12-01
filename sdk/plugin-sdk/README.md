# `@fundtrack/plugin-sdk`

Build opt-in, read-only analytical modules for FundTrack's 6-chapter Story Architecture.

## Design Principles
- **Read-Only Sandboxed Context**: Plugins receive frozen transaction/subscription slices scoped strictly by their declared `permissions`.
- **Zero Side Effects**: Plugins never mutate `localStorage`, network state, or ledger files directly.
- **Calm Editorial UI**: Plugin outputs render inside FundTrack's standard dark-forest glass cards with `ScopeBadge` labels.

## Quick Example

```js
import { definePlugin } from '@fundtrack/plugin-sdk';

export const myPlugin = definePlugin({
  manifest: {
    id: 'coffee-ritual-tracker',
    name: 'Coffee Ritual Tracker',
    version: '1.0.0',
    description: 'Tracks daily cafe habits against your monthly baseline.',
    chapter: 'habits',
    permissions: ['read:transactions'],
  },
  compute(ctx) {
    const cafes = ctx.activeTransactions.filter((t) => /coffee|cafe/i.test(t.category));
    const total = cafes.reduce((acc, t) => acc + t.amount, 0);
    return {
      headline: `$${total.toFixed(0)} across ${cafes.length} cafe visits`,
      metrics: [{ label: 'Total Cafe Spend', value: `$${total.toFixed(2)}` }],
    };
  },
});
```
