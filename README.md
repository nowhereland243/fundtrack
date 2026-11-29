# FundTrack

[![CI](https://github.com/nowhereland243/fundtrack/actions/workflows/ci.yml/badge.svg)](https://github.com/nowhereland243/fundtrack/actions/workflows/ci.yml)
[![CodeQL](https://github.com/nowhereland243/fundtrack/actions/workflows/codeql.yml/badge.svg)](https://github.com/nowhereland243/fundtrack/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/nowhereland243/fundtrack/badge)](https://scorecard.dev/viewer/?uri=github.com/nowhereland243/fundtrack)
[![License: MIT](https://img.shields.io/badge/License-MIT-a3e635.svg)](LICENSE)

**Local-First Private Financial Intelligence · 6-Page Story UI · 4 Luxury Palettes · GPT / Claude Finance Integration**

FundTrack is an open-source, self-hostable personal spending analytics platform built for founders, engineers, and privacy-conscious households. It combines a pluggable zero-lock-in bank ingestion pipeline, config-driven categorization with optional Gemini AI enrichment, a calm 6-chapter dark-luxury React interface, and native AI connectors (`fundtrack-mcp` + 1-click redacted prompt exports) for Claude and ChatGPT.

![FundTrack Pulse — Forest Emerald](docs/images/hero-pulse-forest.png)

| Starry Night Blue · Cashflow Sankey | Champagne Noir · Habits & Rhythm | Pure Obsidian · Ask Claude / GPT |
| :---: | :---: | :---: |
| ![Cashflow in Starry Night Blue](docs/images/theme-starry-cashflow.png) | ![Habits in Champagne Noir](docs/images/theme-champagne-habits.png) | ![Ask Claude / GPT in Pure Obsidian](docs/images/ask-ai-obsidian.png) |

---

## Why FundTrack?

- **Local-First & Zero Lock-In**: Your ledger stays as portable JSON on your machine, private cloud KV/SQLite, or home Docker volume—never trapped in a proprietary SaaS database.
- **6-Page Story Architecture & 4 Luxury Palettes**: Navigate effortlessly across **Pulse**, **Cashflow**, **Habits**, **Bills & Cards**, **Future**, and **Receipts**, with instant switching between **Forest Emerald**, **Starry Night Blue**, **Pure Obsidian**, and **Champagne Noir**—all with Concept A `6px` Ice Emerald donut rings and dynamic virtual wallet cards.
- **Young-Adult Spending Intelligence (Spending v1)**: Built-in **Month Pace** (flex burn-down), **Spending Rhythm** (1M calendar heatmap / 7-day average bars), **Little Taps (`<$25`)**, **Quiet Price Hikes & Dynamic Overlaps**, **One-Offs vs. Everyday** (`Tag Moment`), **Where Every Paycheck Goes** (4-bucket Sankey + `Hide $` toggle), **Money Pulse (`0–100`)**, **What This Turns Into** (1Y–10Y compound curves), and **30s Monthly Check-In**—with zero guessed external credit scores.
- **At-a-Glance Spike Attribution**: Instant baseline delta pills (`≥25%` vs. full-horizon monthly average), inline Top-4 merchant driver accordions, and one-click deep-links straight into the filtered `Receipts` ledger with persistent inline reclassification.
- **AI Finance Ready (Without Leaking Raw PII)**: Query your live finances inside **Claude** or **ChatGPT** via `fundtrack-mcp` (default `privacy_first` aggregated mode or opt-in `forensic` drill-down), or export a compact zero-PII prompt pack in one click.

---

## Architecture

```mermaid
flowchart LR
    subgraph IN["1. Bank Ingestion (ingestion/)"]
        P["Plaid OAuth\n(Free Trial · 10 links)"]
        S["SimpleFIN Bridge\n($15/yr · Zero-maint)"]
        C["Local CSV Drop\n($0 · Offline)"]
    end

    subgraph BE["2. Backend ETL & API (backend/)"]
        ETL["build_spending_data.py\n+ rules.json & Optional Gemini AI"]
        ANA["generate_analytics_data.py\n(Baseline · Maslow · Subscriptions)"]
        API["api_server.py\n(/api/analytics-data · /api/reclassify)"]
    end

    subgraph FE["3. Surfaces"]
        SPA["Unified React SPA (frontend/)\nLive Mode or VITE_DEMO_MODE=true"]
        EXP["Ask Claude / GPT\n1-Click Redacted Exporter"]
        MCP["fundtrack-mcp (FastMCP)\nprivacy_first / forensic modes"]
    end

    P --> ETL
    S --> ETL
    C --> ETL
    ETL --> ANA --> API
    API --> SPA
    SPA --> EXP
    ANA --> MCP
    API --> MCP
```

---

## 3-Path Bank Onboarding Comparison

Run `python3 ingestion/onboard.py` to launch the interactive setup wizard and choose the ingestion path that fits your workflow:

| Ingestion Path | Cost | Connection Method | Best For | Setup Effort |
| :--- | :--- | :--- | :--- | :--- |
| **Plaid** *(Default)* | **$0** (Free Trial, up to 10 OAuth links) | Local browser Plaid Link server (`onboard.py`) | Instant US/Canadian bank & credit card OAuth sync | ~3 mins (free Plaid dev keys) |
| **SimpleFIN Bridge** | **$15 / year** | Bridge setup token (`onboard.py` claims access URL) | Zero-maintenance daily cron sync across banks | ~2 mins (no dev app approval) |
| **Local CSV Drop** | **$0** forever | Drop bank/card `.csv` exports into `data/imports/` | Air-gapped privacy, non-US banks, historical backfills | ~1 min (zero external credentials) |

> **Note**: `ingestion/teller_sync.py` is retained as a legacy adapter only (Teller closed self-serve developer registration).

---

## Quickstart

### Option A: Instant Zero-Setup Demo Mode (Synthetic NYC Founder Dataset)

Explore the full 6-chapter dashboard (**Pulse**, **Cashflow**, **Habits**, **Bills & Cards**, **Future**, **Receipts**) using a deterministic zero-PII dataset—no Python backend or bank credentials required:

```bash
cd frontend
npm install
VITE_DEMO_MODE=true npm run dev
```

To build a static demo bundle:

```bash
cd frontend && VITE_DEMO_MODE=true npm run build
```

### Option B: Docker Compose (Full Stack in < 2 Minutes)

Boot the frontend SPA, Python analytics API (`api_server.py`), and data volume with one command:

```bash
cp .env.example .env
docker compose up --build
```

Then open `http://localhost:8080` (or the port configured in `.env`).

### Option C: Local Python + Vite Development

1. **Configure Rules & Environment**:
   ```bash
   cp ingestion/config.example.json ingestion/config.json
   mkdir -p data/parsed_payloads data/imports data/sorter
   cp backend/rules.example.json data/sorter/confirmed_rules.json
   ```
   *(Optional)* Set `GEMINI_API_KEY` in your environment to enable AI auto-classification for unknown merchants (results cache locally in `ai_learned_rules.json`; when unset, FundTrack falls back cleanly to rule-based matching).

2. **Onboard & Sync Bank Data** (or dry-run with sample/CSV data):
   ```bash
   python3 ingestion/onboard.py
   python3 ingestion/sync_pipeline.py --dry-run
   python3 ingestion/sync_pipeline.py
   ```

3. **Start the Backend API & Frontend Dev Server**:
   ```bash
   # Terminal 1: Analytics & reclassification API (127.0.0.1:8001)
   FUNDTRACK_DATA_DIR=./data/parsed_payloads \
   FUNDTRACK_SORTER_DIR=./data/sorter \
   python3 backend/api_server.py

   # Terminal 2: Vite React frontend
   cd frontend && npm install && npm run dev
   ```

---

## AI Finance Integration (Claude & ChatGPT)

FundTrack is designed to work seamlessly with frontier AI assistants without exposing raw account numbers or sensitive personal details:

### 1. `Ask Claude / GPT` 1-Click Redacted Exporter
Directly inside the FundTrack UI, click **Ask Claude / GPT** to generate a compact, zero-PII Markdown/JSON context pack scoped to your current filter selection. It includes:
- Active period & card scope metadata
- Outlier-excluded monthly spending baseline & category deltas
- Maslow hierarchy allocation shares (`Survival`, `Safety`, `Lifestyle`, `Self-Actualization`)
- Active recurring subscriptions & detected pricing creep
- Top category spike drivers (without raw bank metadata or account IDs)

Paste the exported packet straight into Claude or ChatGPT for instant cashflow coaching, tax-deductible `Philanthropy` reviews, or subscription audits.

### 2. `fundtrack-mcp` (FastMCP Server)
Connect **Claude Desktop / Claude Code** (local `stdio` or Remote Streamable HTTP) and **ChatGPT MCP Connectors** directly to your live analytics engine via `mcp_server/`:

| MCP Tool | Purpose |
| :--- | :--- |
| `get_spending_baseline` | Returns monthly totals, outlier-excluded baselines, and category variance |
| `get_maslow_and_persona` | Returns Maslow tier shares, identity pillar metrics, and savings headroom |
| `get_subscriptions_and_leaks` | Lists recurring charges, annual run-rate, and flagged overlap/unused spend |
| `reclassify_transaction` | Persists category overrides and triggers an instant analytics rebuild |

**Two Explicit Privacy Modes**:
- **`privacy_first` *(Default)***: Returns aggregated category totals, anonymized shares, and redacted summaries—raw merchant strings and transaction IDs are withheld.
- **`forensic` *(Opt-In)***: Exposes individual merchant names and transaction-level records when you explicitly enable forensic drill-downs for tax prep or anomaly audits.

---

## Free Private Cloud Hosting ($0/mo, No Credit Card)

Want your live, auto-syncing FundTrack web app accessible from any browser without keeping your laptop on or paying for a VPS? See the step-by-step beginner guide (with **11 blurred walkthrough screenshots** + **Lazy Mode: 1-Prompt AI Agent Deployment**) in **[`docs/DEPLOY_FREE_CLOUD.md`](docs/DEPLOY_FREE_CLOUD.md)**.

| Hosting Option | Monthly Cost | Credit Card Required? | Sleep / Cold-Start? | Auth & Privacy Model |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Pages + KV** *(Recommended)* | **$0** forever | **No** | Never sleeps | Built-in `FUNDTRACK_API_TOKEN` Bearer auth (Cloudflare Access optional) |
| **Vercel Hobby + Turso + GitHub Actions** | **$0** forever | **No** | Never sleeps | `FUNDTRACK_API_TOKEN` Bearer auth + Turso HTTP v2 API |
| **Local Docker + Tailscale** | **$0** forever | **No** | Always on (local host) | Zero public ports · Tailscale mesh HTTPS |
| **PikaPods** *(Managed Actual Budget)* | ~$2/mo ($5 free trial) | No for trial | Never sleeps | Managed Actual Budget backend from curated catalog |

---

## Security & Privacy Gate

FundTrack enforces fail-closed security defaults across cloud, local, and AI surfaces:

- **Cloud API Auth (`FUNDTRACK_API_TOKEN`)**: Cloudflare Pages and Vercel API endpoints fail closed (`HTTP 503`) if `FUNDTRACK_API_TOKEN` is unset (unless `FUNDTRACK_ALLOW_ANONYMOUS=true` is explicitly set). Enter your token at runtime in **Settings → API access token** (stored only in `localStorage` — never bake secrets into `VITE_API_TOKEN` for public static builds).
- **Strict CORS & Security Headers**: CORS defaults to same-origin (no `Access-Control-Allow-Origin` header unless `FUNDTRACK_CORS_ORIGIN` is allowlisted). Static hosts (`_headers`, `vercel.json`, `nginx.conf`) ship with a strict Content Security Policy (`default-src 'self'; script-src 'self'`).
- **Opt-In MCP Writes & Prompt-Injection Defense**: `fundtrack-mcp` disables `reclassify_transaction` by default (`FUNDTRACK_MCP_ALLOW_WRITES=true` to opt in), sanitizes untrusted merchant text, and refuses non-loopback HTTP/SSE binds without `FUNDTRACK_MCP_TOKEN`.
- **Zero-PII & Bundle Scanner (`scripts/audit_pii.py`)**: Blocks accidental commits of card digits, API keys, private server paths, or non-English UI leaks:

```bash
python3 scripts/audit_pii.py --check-bundles
python3 -m unittest discover -s tests -p "test_*.py"
```

See [`SECURITY.md`](SECURITY.md) for vulnerability reporting.

---

## Contributing & License

- Read [`CONTRIBUTING.md`](CONTRIBUTING.md) for our trunk-based `main` workflow, Conventional Commits, and mandatory PR checks.
- Licensed under the [MIT License](LICENSE).
