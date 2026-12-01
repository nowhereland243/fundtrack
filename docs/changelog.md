---
title: Changelog
description: Release history synced from CHANGELOG.md.
---

> **Auto-synced** from [`CHANGELOG.md`](https://github.com/nowhereland243/fundtrack/blob/main/CHANGELOG.md) by `scripts/generate_docs.py`.

# Changelog

All notable changes to **FundTrack** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-11-30

### Added
- **Lunch Flow Global Bank Sync Adapter (`ingestion/lunchflow_sync.py`, `ingestion/sync_pipeline.py`, `frontend/`)**: Added full Lunch Flow REST API (`x-api-key`) ingestion support covering 25,000+ institutions across 40+ countries (`normalize_lunchflow_tx`, `/accounts/{id}/transactions` with `/transactions` fallback, `dry-run` + deduplication), wired into `config.example.json`, `sync_pipeline.py --adapter lunchflow`, `LandingPage.jsx`, and `tests/test_lunchflow_sync.py`.
- **Phase 9.1 — Shared Deterministic Core & Truth Snapshot (`backend/insights.py`, `mcp_server/server.py`, `tests/test_v12_insights.py`)**: Extracted deterministic financial math into `backend/insights.py`, added `compute_coverage_gaps`, `detect_open_alerts`, `render_truth_snapshot_markdown` (`FundTrack_Snapshot.md`), and `mcp_server.get_open_alerts`.
- **Phase 9.2 / 9.3 — Zero-API-Key AI Inbox, Math Referee & Alert Inbox (`backend/patch_protocol.py`, `backend/api_server.py`, `frontend/`)**: Added `fundtrack-patch` + `fundtrack-claims` fenced-block parser and deterministic math referee, `GET /api/alerts`, `POST /api/patch`, `POST /api/verify-claims`, `AiInboxModal.jsx`, `AlertInboxCard.jsx` ("Watch next bill" + coverage gap banner), and opt-in IndexedDB CSV persistence (`csvStorage.js`).
- **Phase 10 — DuckDB Analytical Engine, Safe AI SQL & Unified CLI (`backend/duckdb_engine.py`, `backend/audit_log.py`, `cli/fundtrack_cli.py`, `mcp_server/server.py`)**: Added dual-write `fundtrack.duckdb` (with stdlib `sqlite3` fallback), privacy-enforced views (`v_transactions_redacted`, `v_monthly_category_summary`), `run_readonly_sql` MCP tool, append-only `agent_audit.jsonl`, `pyproject.toml`, and `fundtrack` CLI (`status`, `build`, `sync`, `query`, `snapshot`, `alerts`, `audit`, `mcp`, `onboard`).
- **Phase 11 — Tauri 2 Desktop Shell & Internal Module Registry (`desktop/`, `frontend/src/data/desktopBridge.js`, `frontend/src/modules/registry.js`)**: Added cross-platform Tauri 2 desktop wrapper (`desktop-release.yml`) and toggleable internal Story modules.
- **Phase 12 — Open Plugin SDK, Built-In Plugins & PWA Shell (`sdk/plugin-sdk/`, `frontend/src/plugins/`, `PluginsModal.jsx`, `manifest.webmanifest`)**: Added read-only sandboxed `@fundtrack/plugin-sdk`, built-in `travel-footprint` and `tax-deductible-tracker` plugins, `PluginsModal.jsx`, and PWA web manifest.

### Changed
- **Phase 6 Spec Alignment & Editorial Visual Polish (`frontend/`)**:
  - Enforced the strict Zero-Fake-Credit-Score policy across `localProfile.js`, `healthMetricsEngine.js`, `App.jsx`, `ProfileSettingsModal.jsx`, and `CardPayoffCard.jsx` (removed all self-logged/demo `creditScore` fields; `CardPayoffCard` now displays factual `Card Utilization %` only when `creditLimitTotal` is provided, factual 90-day `Interest Leak` status, `On-Time Streak`, ordinal due days, and an auto-hide calm confirmation pill when all cards are paid in full).
  - Unified all Phase 6 cards (`MoneyPulseAndCushionCard`, `MonthPaceCard`, `PaycheckSankeyCard`, `OneOffsVsEverydayCard`, `SpendingRhythmCard`, `LittleTapsCard`, `PriceHikesAndOverlapsCard`, `CardPayoffCard`) to use canonical `ScopeBadge` (`FILTERED PERIOD`, `ADAPTIVE`, `LIVE · TODAY`), standardized `IntentionBanner`, `tabular-nums`, solid dark-forest glass borders (removed prototype `border-dashed` and `WORKS NOW`/`OPT-IN` tags), and zero neon glow across all 4 luxury themes (`index.css`).
  - Fixed `analyticsEngine.js` empty-state `maslowPyramid: []` initialization bug (plus `Array.isArray` guards in `SavingsSimulatorTab.jsx` and `MaslowPyramidTab.jsx`) and SVG endpoint collision in `MonthPaceCard.jsx`.

### Planned
- Card APR & Interest Payoff (`v1.2`): 3-Tier Auto-APR Payoff optimizer (`CardPayoffCard.jsx` / Plaid `/liabilities/get` / SimpleFIN live balance / 60-day interest window).
- Consolidate server personal rule diff into `backend/` once SSH is reachable.

## [1.1.0] - 2026-11-29

### Added
- **Built-In Single-User OAuth 2.1 + PKCE (`S256`) + DCR (`mcp_server/oauth.py`)**: Enables zero-IdP remote connections from **Claude.ai Web** and **ChatGPT Developer Mode** via `FUNDTRACK_MCP_PASSPHRASE` (`/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `/oauth/register`, `/oauth/authorize`, `/oauth/token`), while keeping static Bearer fallback for local clients.
- **11 Deterministic MCP Tools, Prompts & MCP Apps (`mcp_server/server.py`, `mcp_server/ui_apps.py`)**:
  - Upgraded `get_spending_baseline` with `start_month`, `end_month`, and `exclude_life_moments`.
  - Added `compare_periods`, `get_month_pace_and_rhythm`, `detect_price_hikes_and_overlaps`, `get_tax_and_deductible_summary`, and `simulate_cashflow_stress_test`.
  - Added 4 `@mcp.prompt()` templates (`cashflow_stress_test`, `subscription_leak_audit`, `tax_philanthropy_review`, `monthly_checkin_brief`) and 2 dark-forest Concept A MCP Apps UI widgets (`fundtrack://ui/pulse-card`, `fundtrack://ui/reclassify-confirm`).
- **Multi-Provider BYO-API (`backend/build_spending_data.py`)**: Added `call_anthropic_classify`, `call_openai_classify`, and `classify_unknown_payees` (`FUNDTRACK_AI_PROVIDER=auto|gemini|anthropic|openai`) sharing `ai_learned_rules.json`.
- **Dual-Mode AI Bridge (`frontend/src/components/AskAiModal.jsx`)**: Added `Instant Context Pack` (`Monthly Check-In` preset) and `Live MCP Connector` setup generator for Claude Desktop, Claude.ai Web, and ChatGPT Developer Mode.
- **Complementary Positioning (`README.md`, `mcp_server/README.md`)**: Documented FundTrack vs. Native Claude/ChatGPT Finance architecture and OAuth 2.1 connector setup.

## [1.0.0] - 2026-11-29

### Added
- **Phase 6 — 6-Page Story Architecture & Young-Adult Financial Health v2 (`frontend/`)**:
  - Refactored navigation into 6 calm chapters (`Pulse`, `Cashflow`, `Habits`, `Bills & Cards`, `Future`, `Receipts`) with legacy `?tab=` redirects, explicit Scope Badges (`FILTERED PERIOD`, `ADAPTIVE`, `LIVE · TODAY`), and `IntentionCue` reading guides.
  - **Wave 1 (`Tx-Only`)**: `Month Pace` (flex burn-down), `Spending Rhythm` (1M 7×5 Calendar Heatmap / Multi-M 7-day average bars), `Little Taps, Big Total` (`<$25` annualized), `Quiet Price Hikes & Dynamic Overlaps`, and `One-Offs vs. Everyday` (`Life Moment` 1-click tag in `Receipts`).
  - **Wave 2 (Local-Only 2-Number Profile)**: Added `ProfileSettingsModal` (`localStorage` only) unlocking `Money Pulse` (`0–100` 3-pillar Spending & Cashflow score), `Safety Cushion` (months of runway), and `Where Every Paycheck Goes` (4-bucket SVG Sankey + `Hide $` toggle). *(Card APR & Interest Payoff deferred to `v1.1` to keep `v1.0` focused on pure Spending Intelligence.)*
  - **Wave 3 (Long-Horizon & Recap)**: Upgraded `Future` into `What This Turns Into` (1Y/5Y/10Y compound curve, milestone ETAs, optional Hours-of-Life) and added `MonthlyCheckInModal` (wins-first 30s recap).
- **Unified OSS Frontend (`frontend/`)**: Consolidated `spade_personal_src/` and `spade_demo_src/` with `VITE_DEMO_MODE=true|false`, env-driven `VITE_API_URL`/`VITE_API_TOKEN`, dynamic issuer-styled Wallet Deck (`cardCatalog.js`), universal outlier/persona intelligence, persistent `POST /api/reclassify` inline category updates across all chapters, and 1-click **`Ask Claude / GPT`** redacted context exporter (`AskAiModal.jsx`).
- **4-Theme Luxury Palette Switcher (`frontend/src/index.css`, `Navbar.jsx`)**: Added instant top-bar theme switcher supporting `Forest Emerald` (default), `Starry Night Blue`, `Pure Obsidian`, and `Champagne Noir` while preserving Concept A 6px rings and virtual card finishes.
- **AI Finance MCP Server (`mcp_server/`)**: Added `fundtrack-mcp` (`server.py`, `README.md`, `requirements.txt`) exposing 6 deterministic tools (`get_spending_baseline`, `get_maslow_and_persona`, `get_subscriptions_and_leaks`, `get_category_spikes`, `reclassify_transaction`, `search_transactions`) with default `privacy_first` redaction and opt-in `forensic` mode for Claude and ChatGPT.
- **Free Private Cloud Deployment Glue (`cloud/`, `backend/push_to_cloud.py`, `.github/workflows/daily-sync.yml`, `docs/DEPLOY_FREE_CLOUD.md`)**: Added and live-tested 100% no-card hosting templates for Cloudflare Pages + KV (`FUNDTRACK_API_TOKEN` Bearer auth + unbound KV 500 JSON guard) and Vercel Hobby + Turso (`type: module` ESM fix + `FUNDTRACK_API_TOKEN` auth), plus Local Docker + Tailscale, PikaPods managed Actual Budget notes, **11 blurred walkthrough screenshots**, and **⚡ Lazy Mode: 1-Prompt AI Agent Deployment** prompts.
- **README Showcase Gallery (`README.md`, `docs/images/`)**: Added 4 high-res Demo Mode showcase screenshots (`hero-pulse-forest.png`, `theme-starry-cashflow.png`, `theme-champagne-habits.png`, `ask-ai-obsidian.png`) alongside CI and MIT badges.
- **Optional Bearer Auth (`backend/api_server.py`)**: Added constant-time `FUNDTRACK_API_TOKEN` Bearer auth on `/api/analytics-data` and `/api/reclassify`.
- **Docker, CI/CD & OSS Docs**: Added `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `.env.example`, `.github/workflows/ci.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, `README.md`, `LICENSE` (MIT), and `CONTRIBUTING.md`.
- **Config-Driven OSS Backend (`backend/`)**: Added `backend/rules.example.json` (with tax-deductible `Philanthropy` category and zero-PII exclusions), `backend/build_spending_data.py` (with optional `GEMINI_API_KEY` auto-classification & `ai_learned_rules.json` caching), `backend/generate_analytics_data.py`, and stdlib `backend/api_server.py` (`/api/health`, `/api/analytics-data`, `/api/reclassify`).
- **Zero-PII Security Gate (`scripts/audit_pii.py`)**: Automated scanner for personal card last-4s, private host paths/IPs, secrets, and compiled bundle Chinese-character checks (`--staged`, `--check-bundles`).

### Security
- **Fail-Closed Cloud & API Auth**: Cloudflare Pages Functions and Vercel Serverless Functions now fail closed (`503`) when `FUNDTRACK_API_TOKEN` is unset (unless `FUNDTRACK_ALLOW_ANONYMOUS=true`), use constant-time SHA-256 token comparison, and `backend/api_server.py` enforces loopback `Host` header validation (DNS-rebinding protection) and non-loopback token requirements.
- **Runtime Browser Token & Strict CORS**: Added runtime **API access token** input in `ProfileSettingsModal` (`localStorage` only, eliminating build-time `VITE_API_TOKEN` exposure in public JS bundles), replaced wildcard `*` CORS with strict `FUNDTRACK_CORS_ORIGIN` allowlisting, and removed `Access-Control-Allow-Credentials`.
- **Prototype Pollution, Validation & Error Hygiene**: Added `backend/security.py` and matching JS validators (`415` non-JSON, `413` >64 KiB body, `400` category/ID/payee allowlist rejecting `__proto__`/`constructor`/`prototype`, 10k override cap, `Object.create(null)` maps, and generic `500` responses).
- **MCP Prompt-Injection & Remote Auth Hardening**: Gated `reclassify_transaction` behind `FUNDTRACK_MCP_ALLOW_WRITES=true` / `--allow-writes`, sanitized untrusted merchant/notes text, extended `privacy_first` address redaction to subscriptions and category spikes, validated `month` inputs, and enforced `BearerAuthASGIMiddleware` + fail-closed non-loopback checks.
- **CSV Formula Injection, CSP, Ingestion & CI Hardening**: Neutralized spreadsheet formula prefixes (`= + - @ \t \r`) in CSV export (`csvExport.js`), added strict CSP + security headers (`frontend/public/_headers`, `cloud/vercel/vercel.json`, `frontend/nginx.conf`), enforced `0o600` permissions and safe override basenames in `ingestion/common.py`, added `Host`/`Origin` checks + `json.dumps` escaping in `ingestion/onboard.py`, moved Gemini API key from URL query string to `x-goog-api-key` header, upgraded Vite to `7.3.8` (`0` npm audit vulnerabilities), hardened `.gitignore` against legacy/private directory leaks, and added `ci.yml` + private-repo guard in `daily-sync.yml`.
- **Automated Test Suite (`tests/`)**: Added `tests/test_ingestion.py` (8 tests) and `tests/test_backend_and_mcp.py` (8 tests).

### Changed
- **Open-Source Ingestion Polish (`ingestion/`)**: Stripped hardcoded personal card last-4 maps from `plaid_sync.py`, `simplefin_sync.py`, `csv_import.py`, and `teller_sync.py`; parameterized `FUNDTRACK_BASE_DIR` in `sync_pipeline.py` and `onboard.py`; updated `config.example.json` to default to `plaid` and marked `teller_sync.py` as legacy.

### Fixed
- **Time-Range & API Compatibility Fixes**: Fixed all 6 audited Time-Range reactivity bugs (`FilterBar` dynamic date bounds, `HowTheWorldSeesYouSection` active filter reactivity, `Subscriptions` 1M cadence matching, `MultiMonthCompare` dynamic month defaults & exact calendar days, `FoodDeepDive` 1M daily stacked bar view, `SavingsSimulator` full-horizon baseline context) and updated `backend/api_server.py` `/api/reclassify` to accept both camelCase (`txId`, `applyToPayee`, `persistRule`) and snake_case payloads.

## [0.1.0-alpha] - 2026-11-29

### Added
- **Governance & Open-Source Prep**: Initialized `.gitignore`, `AGENTS.md`, `STATUS.md`, `PLAN.md`, and `CHANGELOG.md` for Coordinator-Worker multi-session workflows and GitHub-first release standards.
- **Spade × Mercury Visual System**: Dark forest glassmorphic UI with geological topographic contours, Mercury-grade spacing/kerning, Concept A `6px` Ultra-Slim Ice Emerald Ring (strict 6-color cold spectrum), and interactive Monthly vs. Fixed Annual savings simulator.
- **At-a-Glance Spike Attribution**: Baseline delta badges (`≥25%`), inline Top-4 merchant drivers accordion, ring-center top-driver callout, and one-click category deep-link into the Transactions ledger.
- **Tax-Deductible `Philanthropy` Category**: Dedicated classification for museum memberships, art foundations, and cultural non-profits (excluding retail gift shops and cafes).
- **Pluggable Ingestion Suite (`ingestion/`)**: Unified deduplicating pipeline supporting Plaid (Free Trial, 10 OAuth connections), SimpleFIN Bridge (`$15/yr`, with Cloudflare `User-Agent` header fix), and offline Local CSV drop-in (`onboard.py`, `sync_pipeline.py`).
