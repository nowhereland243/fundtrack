---
title: Remote Access & $0 Cloud
description: Access your local-first FundTrack dashboard from iPhone, iPad, or desktop anywhere using $0 cloud or Tailscale.
---

# Remote Access & $0 Cloud

FundTrack is **local-first by default**: your bank credentials and raw transaction ledger stay on your machine or your private container. When you want to check your numbers from your phone or iPad away from home, you have three clean architectures to choose from.

---

## What Is a Hub / Sync Target?

Think of your **Ingestion Engine** (`ingestion/sync_pipeline.py` + `backend/generate_analytics_data.py`) as the **writer** that fetches bank transactions, deduplicates card autopays, and builds a compact `analytics_data.json` snapshot.

Instead of opening ports on your home router, you push that compiled snapshot (or serve it privately) through one of three secure paths:

| Mode | Monthly Cost | Best For | Where Data Lives |
| :--- | :--- | :--- | :--- |
| **Cloudflare Pages + KV** | **$0 / mo** | Mobile & iPad access anywhere | Encrypted Cloudflare KV + Zero Trust email gate |
| **Vercel + Turso** | **$0 / mo** | Fast edge dashboard + SQLite | Turso edge database + Bearer token auth |
| **Tailscale Private Mesh** | **$0 / mo** | Maximum sovereignty (home server / Mac) | Strictly on your own device (`100.x.x.x` Tailnet) |

---

## Mode 1: Always-On $0 Cloud (Cloudflare Pages + KV)

Your local machine (or a free GitHub Actions `daily-sync.yml` cron) pushes the latest `analytics_data.json` to Cloudflare KV once a day, and Cloudflare Pages serves your SPA behind Cloudflare Zero Trust (one-time email PIN).

1. Create a KV namespace (`FUNDTRACK_KV`) and API token.
2. Configure `.env` with `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `CLOUDFLARE_KV_NAMESPACE_ID`.
3. Push a snapshot anytime:

```bash
python3 backend/push_to_cloud.py --target cloudflare
```

Full step-by-step screenshots are available in the [Free Cloud Walkthrough](/DEPLOY_FREE_CLOUD).

---

## Mode 2: Always-On $0 Cloud (Vercel + Turso)

If you prefer a serverless SQLite backend, connect a free Turso database and deploy `cloud/vercel/` to Vercel:

```bash
python3 backend/push_to_cloud.py --target turso
```

---

## Mode 3: Tailscale Private Mesh (Zero Cloud Storage)

Keep 100% of your data on your own Linux box, NAS, or Mac mini:

1. Run `docker compose up -d` binding `FUNDTRACK_API_TOKEN` on `127.0.0.1:8080`.
2. Expose it strictly to your private Tailnet via `tailscale serve https / http://127.0.0.1:8080`.
3. Open your `https://<machine>.ts.net` URL on iPhone or iPad and enter your Bearer token once in **My Numbers -> API access token**.

---

## Connecting & Managing Devices

- **Auth Token Storage**: When `FUNDTRACK_API_TOKEN` is set, the browser stores your Bearer token strictly in `localStorage` (`fundtrack.apiToken`)—never baked into public client JS.
- **Automated Daily Sync**: Enable `.github/workflows/daily-sync.yml` with encrypted GitHub Secrets if you want unattended 24/7 cloud refreshes while your laptop is asleep.
