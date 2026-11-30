---
title: Bank Connections
description: Connect US, Canadian, UK, and EU banks via Plaid, SimpleFIN, Enable Banking, Synci, or offline CSVs.
---

# Bank Connections

FundTrack supports **5 pluggable ingestion channels** through `ingestion/onboard.py` and `ingestion/sync_pipeline.py`. You can mix and match channels (for example, Plaid for US cards + Local CSV for an offline savings account).

## Guided Setup Wizard

Run the interactive onboarding CLI to configure your preferred providers:

```bash
python3 ingestion/onboard.py
```

And run a dry-run sync anytime without mutating your ledger:

```bash
python3 ingestion/sync_pipeline.py --dry-run
```

## Supported Providers

See the auto-synced [Bank Sync Matrix](/reference/bank-sync) for the live provider list, supported regions, and official pricing links generated directly from `frontend/src/data/onboardingConfig.js`.
