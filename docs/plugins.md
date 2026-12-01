---
title: Modules & Plugin SDK
description: Optional Story modules and the read-only @fundtrack/plugin-sdk for custom financial lenses.
---

# Modules & Plugin SDK (`v3.0`)

FundTrack keeps the core experience calm and uncluttered while letting you opt into specialized analytical lenses via **Navbar → Plugins**.

## Built-In Opt-In Plugins

1. **Travel & Away-From-Home Spend (`travel-footprint`)** — Renders in **Habits**, comparing travel daily burn vs. everyday local spend with an option to exclude flights and hotels.
2. **Tax & Philanthropy Tracker (`tax-deductible-tracker`)** — Renders in **Future**, grouping `Philanthropy`, software/AI tools, professional services, and medical spend for CPA review.

## Authoring a Plugin (`@fundtrack/plugin-sdk`)

Plugins declare a manifest (`id`, `name`, `version`, `chapter`, `permissions`) and receive a frozen, read-only `PluginContext` scoped strictly to their declared permissions (`read:transactions`, `read:subscriptions`, `read:summary`):

```js
import { definePlugin } from '@fundtrack/plugin-sdk';

export const myPlugin = definePlugin({
  manifest: {
    id: 'custom-lens',
    name: 'Custom Lens',
    version: '1.0.0',
    chapter: 'habits',
    permissions: ['read:transactions'],
  },
  compute(ctx) {
    return {
      headline: `${ctx.activeTransactions.length} transactions inspected`,
      metrics: [{ label: 'Count', value: String(ctx.activeTransactions.length) }],
    };
  },
});
```
