---
title: Getting Started
description: Try FundTrack in 10 seconds in your browser or spin up a full local-first stack with Docker.
---

# Getting Started

Choose the path that fits how you want to explore FundTrack:

## Option 1: 10-Second In-Browser CSV Sandbox ($0, Zero Install)

1. Open the [Live Demo](https://nowhereland243.github.io/fundtrack/?view=app&tab=pulse) or click **Load My CSV** in the top bar.
2. Either generate a **0-PII Synthetic Bank Statement** to test the pipeline, or drop your own `.csv` exports from Chase, Amex, Bank of America, or generic Debit/Credit ledgers.
3. Everything parses **100% inside your browser tab**—nothing is uploaded to any server, and data vanishes on reload.

## Option 2: Self-Hosted Local Stack via Docker Compose

```bash
git clone https://github.com/nowhereland243/fundtrack.git
cd fundtrack
cp .env.example .env
docker compose up -d
```

Open `http://localhost:8080` to view your live dashboard.

## Option 3: $0 Always-On Cloud Sync

Want to check your dashboard from your phone or iPad anywhere without leaving your laptop on? Follow [Remote Access & $0 Cloud](/remote-access) to deploy on Cloudflare Pages + KV or Vercel + Turso in under 10 minutes.
