# FundTrack

[![CI](https://github.com/nowhereland243/fundtrack/actions/workflows/ci.yml/badge.svg)](https://github.com/nowhereland243/fundtrack/actions/workflows/ci.yml)
[![CodeQL](https://github.com/nowhereland243/fundtrack/actions/workflows/codeql.yml/badge.svg)](https://github.com/nowhereland243/fundtrack/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/nowhereland243/fundtrack/badge)](https://scorecard.dev/viewer/?uri=github.com/nowhereland243/fundtrack)
[![License: MIT](https://img.shields.io/badge/License-MIT-a3e635.svg)](LICENSE)

**Claude & ChatGPT are brilliant financial advisors. Don't make them your database or your calculator.**

FundTrack is an open-source, local-first personal spending analytics platform built for founders, engineers, and privacy-conscious households. It unifies 1 to 100+ cards across Plaid, SimpleFIN, Enable Banking, Lunch Flow, and offline CSV into a math-verified, zero-PII ledger, pairs a calm 6-chapter dark React UI (plus Tauri 2 desktop preview, PWA shell, and `@fundtrack/plugin-sdk`) with BYO-API merchant classification (Gemini / Claude / OpenAI), an embedded DuckDB/SQLite store + `fundtrack` CLI, a zero-API-key AI Inbox & Math Referee, and plugs directly into **Claude** and **ChatGPT** via `fundtrack-mcp` (13 deterministic tools, built-in OAuth 2.1 + PKCE, and MCP Apps UI cards).

![FundTrack Pulse — Forest Emerald](docs/images/hero-pulse-forest.png)

| Starry Night Blue · Cashflow Sankey | Champagne Noir · Habits & Rhythm | Pure Obsidian · Ask Claude / GPT |
| :---: | :---: | :---: |
| ![Cashflow in Starry Night Blue](docs/images/theme-starry-cashflow.png) | ![Habits in Champagne Noir](docs/images/theme-champagne-habits.png) | ![Ask Claude / GPT in Pure Obsidian](docs/images/ask-ai-obsidian.png) |

---

## Why FundTrack?

- **Local-First & Zero Lock-In**: Your ledger stays as portable JSON on your machine, private cloud KV/SQLite, or home Docker volume—never trapped in a proprietary SaaS database.
- **6-Page Story Architecture & Modern Design**: Navigate effortlessly across **Pulse**, **Cashflow**, **Habits**, **Bills & Cards**, **Future**, and **Receipts**, with 4 built-in dark themes (**Forest Emerald**, **Starry Night Blue**, **Pure Obsidian**, and **Champagne Noir**), crisp `6px` donut rings, and dynamic virtual wallet cards.
- **Young-Adult Spending Intelligence (Spending v1)**: Built-in **Month Pace** (flex burn-down), **Spending Rhythm** (1M calendar heatmap / 7-day average bars), **Little Taps (`<$25`)**, **Quiet Price Hikes & Dynamic Overlaps**, **One-Offs vs. Everyday** (`Tag Moment`), **Where Every Paycheck Goes** (4-bucket Sankey + `Hide $` toggle), **Money Pulse (`0–100`)**, **What This Turns Into** (1Y–10Y compound curves), and **30s Monthly Check-In**—with zero guessed external credit scores.
- **At-a-Glance Spike Attribution**: Instant baseline delta pills (`≥25%` vs. full-horizon monthly average), inline Top-4 merchant driver accordions, and one-click deep-links straight into the filtered `Receipts` ledger with persistent inline reclassification.
- **AI Finance Ready (Without Leaking Raw PII)**: Query your live finances inside **Claude** or **ChatGPT** via `fundtrack-mcp` (13 deterministic tools including `run_readonly_sql`, default `privacy_first` aggregated mode, or opt-in `forensic` drill-down), or use the **Zero-API-Key AI Inbox & Math Referee** (`fundtrack-patch` / `fundtrack-claims` + `FundTrack_Snapshot.md`) with zero API keys required.
- **DuckDB Engine, `fundtrack` CLI, Tauri 2 Desktop & Plugin SDK**: Dual-writes every build into `fundtrack.duckdb` (with stdlib `sqlite3` fallback) and `agent_audit.jsonl`, ships a unified [`fundtrack` CLI](docs/duckdb-cli.md), a cross-platform [Tauri 2 Desktop preview](docs/desktop-app.md) + installable PWA, and a read-only sandboxed [`@fundtrack/plugin-sdk`](docs/plugins.md).

---

## Architecture

```mermaid
flowchart LR
    subgraph IN["1. Bank Ingestion (ingestion/)"]
        P["Plaid OAuth\n(Free Trial · 10 links)"]
        S["SimpleFIN Bridge\n($15/yr · Zero-maint)"]
        E["Enable Banking\n(EU/UK · $0 PSD2)"]
        L["Lunch Flow REST\n(Global · 40+ countries)"]
        C["Local CSV Drop\n($0 · Offline)"]
    end

    subgraph BE["2. Backend ETL, DuckDB & API (backend/)"]
        ETL["build_spending_data.py\n+ rules.json & Optional BYO-API AI"]
        ANA["generate_analytics_data.py\n(Baseline · Maslow · Subscriptions)"]
        DB["DuckDB / SQLite Store\n(Redacted Views · Audit Log)"]
        API["api_server.py\n(/api/analytics-data · /patch · /alerts)"]
    end

    subgraph FE["3. Surfaces & Extensibility"]
        SPA["Unified React SPA / Tauri 2 Desktop / PWA\n(Live, Demo, or IndexedDB CSV)"]
        CLI["fundtrack CLI\n(status · query · snapshot · alerts)"]
        SDK["@fundtrack/plugin-sdk\n(Read-Only Sandboxed Plugins)"]
        MCP["fundtrack-mcp (FastMCP)\n13 Tools · OAuth 2.1 · Safe SQL"]
    end

    P --> ETL
    S --> ETL
    E --> ETL
    L --> ETL
    C --> ETL
    ETL --> ANA --> API
    ANA --> DB
    DB --> CLI
    DB --> MCP
    API --> SPA
    SPA --> SDK
    ANA --> MCP
    API --> MCP
```

---

<a id="3-path-bank-onboarding-comparison"></a>

## Bank Onboarding Comparison

Run `python3 ingestion/onboard.py` to launch the interactive setup wizard and choose the ingestion path that fits your region and workflow:

| Ingestion Path | Cost | Connection Method | Best For | Setup Effort |
| :--- | :--- | :--- | :--- | :--- |
| **Plaid** *(Default)* | **$0** (Free Trial, up to 10 OAuth links) | Local browser Plaid Link server (`onboard.py`) | Instant US/Canadian bank & credit card OAuth sync | ~3 mins (free Plaid dev keys) |
| **SimpleFIN Bridge** | **$15 / year** | Bridge setup token (`onboard.py` claims access URL) | Zero-maintenance daily cron sync across US/CA banks (and Synci for EU/NZ) | ~2 mins (no dev app approval) |
| **Enable Banking** | **$0** (Personal PSD2) | RS256 JWT + 90-day PSD2 OAuth (`enablebanking_sync.py`) | Official EU & UK open-banking sync across 2,500+ banks | ~3 mins |
| **Lunch Flow** | **7-day free trial** (paid plans) | REST API `x-api-key` (`config.json` or `LUNCHFLOW_API_KEY`, `--adapter lunchflow`) | Global multi-aggregator sync across **25,000+ institutions in 40+ countries** | ~1 min (paste 1 API key) |
| **Local CSV Drop** | **$0** forever | Drop bank/card `.csv` exports into `data/imports/` | Air-gapped privacy, niche/regional banks, historical backfills | ~1 min (zero external credentials) |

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

### Option D: Unified CLI, DuckDB & Desktop / Plugin Docs

```bash
pip install -e ".[all]"
fundtrack status
fundtrack snapshot
fundtrack alerts
fundtrack query "SELECT month, category, total_spend FROM v_monthly_category_summary ORDER BY month DESC LIMIT 10"
```

- **DuckDB & CLI Guide**: [`docs/duckdb-cli.md`](docs/duckdb-cli.md)
- **Tauri 2 Desktop App (Preview)**: [`docs/desktop-app.md`](docs/desktop-app.md)
- **Open Plugin SDK (`@fundtrack/plugin-sdk`)**: [`docs/plugins.md`](docs/plugins.md)

---

## AI Finance Integration (Claude & ChatGPT)

Native **Claude Personal Finance** and **ChatGPT Finances** connect directly to Plaid for quick Q&A, but they rely on LLM arithmetic over raw streams, lack persistent multi-card exclusion rules, and require handing bank OAuth directly to AI providers. **FundTrack complements both**: Python handles deterministic math & privacy redaction, while Claude/ChatGPT handle reasoning and coaching.

| Capability | Native Claude / ChatGPT Finance | FundTrack + Claude / ChatGPT |
| :--- | :--- | :--- |
| **Bank Sources** | US Plaid only (24-mo cap on Claude) | **Plaid + SimpleFIN + Enable Banking + Lunch Flow + Local CSV** (unlimited history, 40+ countries) |
| **Math & Totals** | LLM estimates from raw rows | **100% Deterministic Python** (zero LLM math hallucination) |
| **Transfer & Pass-Through Hygiene** | Often miscounts card autopays/transfers | **6-layer rule pipeline** (`exclude_keywords`, `Life Moments`) |
| **Privacy Boundary** | Raw bank feeds & last-4s sent to AI cloud | **`privacy_first` firewall** masks accounts, notes & addresses |
| **Rule Persistence** | Ephemeral chat memory | **`confirmed_rules.json` write-back** updates dashboard + all chats |

### 1. `Ask Claude / GPT` Dual-Mode AI Bridge
Directly inside the FundTrack UI, click **Ask Claude / GPT** to either:
- **Instant Context Pack**: Copy a zero-PII Markdown/JSON prompt pack (`Cashflow Stress Test`, `Subscription & Leak Audit`, `Annual Tax & Philanthropy Review`, `Monthly Check-In`), or
- **Live MCP Connector**: Generate ready-to-paste configs for **Claude Desktop (`stdio`)**, **Claude.ai Web (OAuth 2.1)**, and **ChatGPT Developer Mode (OAuth 2.1)**.

### 2. `fundtrack-mcp` (13 Deterministic Tools + Safe DuckDB SQL + OAuth 2.1)
Connect **Claude** and **ChatGPT** directly to your live analytics engine via `mcp_server/`:

- **13 Deterministic Tools**: `get_spending_baseline` (with date-range & `exclude_life_moments`), `get_maslow_and_persona`, `get_subscriptions_and_leaks`, `get_category_spikes`, `search_transactions`, `compare_periods`, `get_month_pace_and_rhythm`, `detect_price_hikes_and_overlaps`, `get_tax_and_deductible_summary`, `simulate_cashflow_stress_test`, `get_open_alerts`, `run_readonly_sql` (single-statement `SELECT`/`WITH` over `v_transactions_redacted` / `v_monthly_category_summary` with `agent_audit.jsonl` logging), and write-gated `reclassify_transaction`.
- **Built-In Single-User OAuth 2.1 + PKCE + DCR**: Set `FUNDTRACK_MCP_PASSPHRASE` for persistent (`0o600` JSON) remote connections from Claude.ai Web & ChatGPT Developer Mode without external identity providers.
- **MCP Prompts & Privacy Modes**: Includes 4 built-in prompt workflows; `privacy_first` *(Default)* masks accounts, strips notes, and redacts addresses; `forensic` *(Opt-In)* exposes full transaction rows locally. (Experimental MCP Apps UI widgets are opt-in via `FUNDTRACK_MCP_EXPERIMENTAL_UI=true`.)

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
