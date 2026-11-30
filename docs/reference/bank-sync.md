---
title: Bank Sync Matrix
description: Auto-generated comparison of supported bank connection channels.
---

# Bank Sync Matrix

> **Auto-generated** from [`frontend/src/data/onboardingConfig.js`](https://github.com/nowhereland243/fundtrack/blob/main/frontend/src/data/onboardingConfig.js) by `scripts/generate_docs.py`. Do not edit manually.

| Provider | Regions | Pricing | Summary |
| :--- | :--- | :--- | :--- |
| [Plaid](https://plaid.com/pricing/) | US | `$0 · Free up to 10 Links` | Best choice under 10 cards. Free Trial includes up to 10 live OAuth bank logins (US & Canada) with zero stored passwords. Past 10 links switches to Pay-as-you-go. |
| [SimpleFIN Bridge](https://beta-bridge.simplefin.org/) | US | `~$1.25 / mo ($15/yr) · Up to 25 Banks` | Best for 10–25+ US & Canadian cards. Flat $1.50/mo or $15/yr covers up to 25 bank institutions with zero-maintenance daily sync — no developer approval needed. |
| [Enable Banking](https://enablebanking.com/) | EU | `$0 Personal · 2,500+ EU/UK Banks` | Official EU/UK PSD2 Open Banking adapter replacing the deprecated GoCardless free tier. Uses RS256 JWT + 90-day OAuth consent across 2,500+ banks — free for personal use. |
| [Synci](https://synci.io/) | EU | `€4.99 / mo · SimpleFIN Protocol` | Zero-setup European & New Zealand SimpleFIN-protocol bridge. Paste one Synci Access URL into FundTrack — works out of the box with no developer app setup. |
| [Lunch Flow](https://lunchflow.app) | US, EU | `7-Day Free Trial · 40+ Countries` | Global multi-aggregator bank sync covering 25,000+ banks and brokerages across 40+ countries. Generate one REST API key (`x-api-key`) and pull normalized transactions across US, EU, UK, and international accounts. |
| **Local CSV Drop** | US, EU | `$0 Forever · Any Country` | Works for Asia, LatAm, and niche store cards that API aggregators miss — plus 2–10+ year historical backfills and 100% air-gapped privacy with zero third-party aggregators. |

## Plaid

Best choice under 10 cards. Free Trial includes up to 10 live OAuth bank logins (US & Canada) with zero stored passwords. Past 10 links switches to Pay-as-you-go.

- Free up to 10 live OAuth bank links (US/CA)
- Pay-as-you-go per login past 10 (no minimum)
- 12,000+ US & Canadian banks · Daily auto-sync

## SimpleFIN Bridge

Best for 10–25+ US & Canadian cards. Flat $1.50/mo or $15/yr covers up to 25 bank institutions with zero-maintenance daily sync — no developer approval needed.

- Up to 25 US/CA bank institutions (10–50+ cards)
- Flat $1.50/mo or $15/yr · No developer approval
- Zero-maintenance daily auto-sync · 1-token setup

## Enable Banking

Official EU/UK PSD2 Open Banking adapter replacing the deprecated GoCardless free tier. Uses RS256 JWT + 90-day OAuth consent across 2,500+ banks — free for personal use.

- Free personal access across 2,500+ EU & UK banks
- Replaces deprecated GoCardless/Nordigen free tier
- RS256 JWT + 90-day PSD2 OAuth consent

## Synci

Zero-setup European & New Zealand SimpleFIN-protocol bridge. Paste one Synci Access URL into FundTrack — works out of the box with no developer app setup.

- Native SimpleFIN protocol for EU & NZ banks
- Zero developer app setup · 1-token paste
- 14-day free trial · Daily auto-sync

## Lunch Flow

Global multi-aggregator bank sync covering 25,000+ banks and brokerages across 40+ countries. Generate one REST API key (`x-api-key`) and pull normalized transactions across US, EU, UK, and international accounts.

- 25,000+ banks across 40+ countries (US/CA/EU/UK/Global)
- Single x-api-key REST API setup · Normalized schema
- 7-day free trial · Pools MX, GoCardless, Finicity & SnapTrade

## Local CSV Drop

Works for Asia, LatAm, and niche store cards that API aggregators miss — plus 2–10+ year historical backfills and 100% air-gapped privacy with zero third-party aggregators.

- Asia, LatAm & niche cards not on US/EU APIs
- Backfill 2–10+ years of past statements instantly
- 100% offline / zero third-party bank aggregator
