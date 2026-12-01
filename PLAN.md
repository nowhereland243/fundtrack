# PLAN.md — FundTrack Open-Source Launch Roadmap

> **How to Use**: Coordinators pick the next unchecked `[ ]` phase/task, delegate independent slices to Workers, verify against the phase exit criteria, and update `STATUS.md` + check off `[x]` items before handoff.

---

## Phase 0: Governance & Privacy Lock
- [x] Create root `.gitignore` locking out `bank_statements/`, `MEMORY.md`, `MASTER_PRD.md`, `embeddedData.js` (personal), certs, `.env`, and scratch artifacts.
- [x] Create `AGENTS.md` (Coordinator-Worker protocol, PII guardrails, UI/UX invariants, build/deploy commands).
- [x] Create `STATUS.md` (compact live environment & tech debt snapshot).
- [x] Create `PLAN.md` (phased OSS execution roadmap).
- [x] Create `CHANGELOG.md` baseline (`0.1.0-alpha`).

---

## Phase 1: Backend Consolidation & Drift Elimination (`backend/`)
**Goal**: Eliminate server-vs-local drift and make the ETL + API layer 100% config-driven.
- [ ] Sync latest `/opt/personal/actual/scripts/build_spending_data.py`, `generate_analytics_data.py`, and `/opt/personal/actual/sorter/api_server.py` from server into a clean `backend/` directory *(note: OSS `backend/` foundation built locally; server-side personal rule diff pending SSH reachability)*.
- [x] Externalize all paths (`FUNDTRACK_DATA_DIR`, `FUNDTRACK_SORTER_DIR`), account mappings, transfer exclusion patterns, and classification rules into `backend/rules.example.json` (including `Philanthropy` tax-deductible category).
- [x] Wire optional Gemini AI auto-classification in `build_spending_data.py` with local `ai_learned_rules.json` caching when `GEMINI_API_KEY` is present (graceful rule-based fallback when absent).
- [x] **Verification**: Run `backend/` against synthetic payload data and verify `analytics_data.json` builds cleanly with zero personal paths or payees.

---

## Phase 2: Unified Configurable Frontend (`frontend/`)
**Goal**: Merge `spade_personal_src/` and `spade_demo_src/` into a single OSS-ready Vite + React app.
- [x] Consolidate into `frontend/` with `VITE_DEMO_MODE=true|false` and `VITE_API_URL` env support (relative `/api/analytics-data` default in live mode; `demoData.js` in demo mode).
- [x] Replace hardcoded personal `cardCatalog.js` / `DynamicVirtualCard.jsx` / `FilterBar.jsx` card counts with dynamic wallet card generation from `analytics_data.json` accounts (+ issuer-aware styling).
- [x] Ensure At-a-Glance Spike Attribution (`DonutChart.jsx` baseline delta pills, Top-4 drivers accordion, Ledger deep-link), Concept A 6px Ice Emerald Ring, and persistent `POST /api/reclassify` work in both live and demo modes.
- [x] Add 1-click **`Ask Claude / GPT` Redacted Context Exporter** (exports active filter scope, outlier-excluded baseline, Maslow shares, subscriptions, and top spikes as a compact zero-PII Markdown/JSON prompt pack for Claude Finance & GPT Finance).
- [x] Add **4-Theme Luxury Palette Switcher** (`Forest Emerald`, `Starry Night Blue`, `Pure Obsidian`, `Champagne Noir`) in `Navbar.jsx` + `index.css` while preserving Concept A 6px rings and virtual card finishes.
- [x] **Verification**: Build both `VITE_DEMO_MODE=true` and `VITE_DEMO_MODE=false`, run Zero-Chinese bundle check, and verify with `scripts/audit_pii.py --check-bundles`.

---

## Phase 3: Open-Source Ingestion Polish (`ingestion/`)
**Goal**: Remove all personal hardcoding from the pluggable ingestion engine and harden onboarding.
- [x] Strip personal card last-4 payload maps (`2016`, `0317`, `5051`, `7246`, `6656`, `1155`) from `plaid_sync.py`, `simplefin_sync.py`, `csv_import.py`, and `teller_sync.py`; rely on user-supplied `config.json` `account_payload_map` or generic institution/last-4 slugs.
- [x] Parameterize `DEFAULT_BASE_DIR` in `sync_pipeline.py` via `FUNDTRACK_BASE_DIR` env var / `--base-dir`.
- [x] Update `config.example.json` (`enabled_adapters: ["plaid"]`) and `onboard.py` docstring to reflect Plaid (Free Trial, 10 OAuth connections), SimpleFIN ($15/yr), and Local CSV ($0 offline), marking `teller_sync.py` as legacy.
- [x] Add `--dry-run` flag to `sync_pipeline.py` and an automated unit test suite (`tests/test_ingestion.py`) covering normalization, deduplication, and CSV parsing.
- [x] **Verification**: `python3 -m py_compile ingestion/*.py` and `pytest tests/test_ingestion.py` pass 100% (verified via `unittest`).

---

## Phase 4: One-Command Self-Hosting, GitHub CI/CD & Zero-PII Security Gate
**Goal**: Enable any developer to boot FundTrack locally in <2 minutes, enforce Zero-PII gates, and move all deployments onto auditable GitHub Actions pipelines.
- [x] Rename `master` → `main` and connect private GitHub remote during Phase 1–4 cleanup (ready to flip public in Phase 5).
- [x] Add root `.env.example`, `docker-compose.yml` (frontend + backend API + optional cron sync), and `Dockerfile`s.
- [x] Write `scripts/audit_pii.py` to scan all git-tracked / staged files for PII patterns (personal names, card last-4s, private IPs, API keys) and Chinese chars in frontend bundles.
- [x] Add `.github/PULL_REQUEST_TEMPLATE.md` and `.github/workflows/ci.yml` (PR gate: Vite build + Zero-Chinese check + Python unit tests + `audit_pii.py`).
- [ ] Add `.github/workflows/deploy.yml` (automated deploy to `demo-public` & `personal-live` GitHub Environments via Tailscale GitHub Action / self-hosted runner using GitHub Actions Secrets, recording commit SHA, build logs, and rollback target).
- [x] Add **Free Private Cloud 1-Click Deployment** templates (100% full-featured web app, no iCloud drag-and-drop): Cloudflare Pages + Pages Functions + KV/D1 + Access + GitHub Actions daily sync; Vercel + Turso/Supabase + GitHub Actions daily sync; Local Docker + Tailscale (plus PikaPods optional fallback); and `docs/DEPLOY_FREE_CLOUD.md`.
- [x] Add **AI Finance Ecosystem (`mcp_server/`)**: Build `fundtrack-mcp` (FastMCP) exposing deterministic tools (`get_spending_baseline`, `get_maslow_and_persona`, `get_subscriptions_and_leaks`, `reclassify_transaction`) with default **Privacy-First** mode (aggregated/redacted) and opt-in **Forensic** mode for both Claude (stdio + Remote Streamable HTTP) and ChatGPT MCP connectors.
- [ ] **Verification**: Fresh-directory boot test in Demo Mode (`VITE_DEMO_MODE=true`) and CSV Import Mode; `scripts/audit_pii.py` exits `0`; green CI run on GitHub.

---

## Phase 5: Public GitHub Release & Documentation
**Goal**: Polish repository presentation and release discipline for external open-source adopters and interviewers.
- [x] Write executive `README.md` (architecture diagram, live demo preview screenshots, 3-path onboarding comparison: Plaid / SimpleFIN / CSV, quickstart commands).
- [x] Add `LICENSE` (MIT) and `CONTRIBUTING.md` (branching, Conventional Commits, PR rules).
- [x] Update `CHANGELOG.md` for every merged milestone and cut first public SemVer release (`v1.0.0`) with GitHub Release notes.
- [x] **Automated OSS Security Certifications & Official Badges**: Added `SECURITY.md`, `.github/workflows/codeql.yml` (Python + JavaScript SAST), `.github/workflows/scorecard.yml` (OpenSSF Scorecard), and `.github/dependabot.yml`, and wired CodeQL & OpenSSF Scorecard badges into `README.md`.
- [x] Final pre-push review with user before flipping GitHub repo public.

---

## Phase 6: Young-Adult Financial Health v2 (`frontend/` + `backend/`)
**Goal**: Evolve `frontend/` into a calm, jargon-free **6-Page Story Architecture** (`Pulse`, `Cashflow`, `Habits`, `Bills & Cards`, `Future`, `Receipts`) with explicit Time-Range reactivity contracts, Wave 1–3 financial health modules, and 3-Tier Auto-APR Card Payoff (zero guessed Credit Score).
- [x] **6.1 — 6-Page Story Shell & Time-Range Contract**: Refactor `frontend/src/App.jsx` to 6 calm chapters (`Pulse`, `Cashflow`, `Habits`, `Bills & Cards`, `Future`, `Receipts`), move `HowTheWorldSeesYouSection` out of the global footer into `Future`, pass dual-source `activeData` + `fullHorizonData`, fix all 6 audited Time-Range bugs (`App.jsx` hardcoded preset dates, `HowTheWorldSeesYou` reactivity, `Subscriptions` 1M cadence, `MultiMonthCompare` in 1M mode, `FoodDeepDive` 1M view, `SavingsSimulator` monthly-avg baseline), and render explicit Scope Badges (`FILTERED PERIOD` / `ADAPTIVE` / `LIVE · TODAY`) on every card.
- [x] **6.2 — Wave 1 (`Tx-Only`, Immediate)**: Implement `Month Pace` (Flex-only burn-down), `Spending Rhythm` (7×5 Calendar Heatmap in 1M / 7-Day Avg Bars in Multi-M), `Little Taps, Big Total` (`<$25` annualized), `Quiet Price Hikes & Dynamic Overlaps`, and `One-Offs vs. Everyday` (`Life Moment` 1-click tag in `Receipts`), all with jargon-free modern English and `INTENTION` ("How to read this") cues.
- [x] **6.3 — Wave 2 (Opt-In 2-Number Local Profile, Zero Fake Credit Score)**: Add local `Profile Settings` (`Monthly Take-Home` + `Liquid Cash`) unlocking `Safety Cushion`, `Where Every Paycheck Goes` (4-bucket Sankey + `Hide $` privacy toggle), and `Money Pulse` (`0–100`, 3-pillar Spending & Cashflow score). *(Note: 3-Tier Auto-APR Card Payoff engine & UI built and deferred to `v1.1` so `v1.0` stays 100% focused on Spending Intelligence.)*
- [x] **6.4 — Wave 3 (Long-Horizon & Recap)**: Upgrade `SavingsSimulatorTab` into `What This Turns Into` (1Y/5Y/10Y curves + milestone ETA + optional Hours-of-Life) and add `Your Monthly Check-In` (Wins-first 30s recap modal).
- [x] **6.5 — 4-Theme & Release Verification**: Verify all 6 pages across all 4 luxury themes (`forest`, `starry`, `obsidian`, `champagne`), build `VITE_DEMO_MODE=true` & `false`, pass Zero-Chinese check, `scripts/audit_pii.py --check-bundles`, and unit tests *(spec alignment & editorial visual polish pass completed: zero fake credit score, unified `ScopeBadge` + `IntentionBanner`, zero prototype `border-dashed`, zero neon glow, `24/24` Puppeteer theme×tab QA green)*.

---

## Phase 7: Pre-Launch Security Red-Team Audit
**Goal**: Independent white-box security review (OWASP Top 10 / API Top 10 / LLM Top 10) and hardening before Private-First GitHub push.
- [x] **7.1 — Privacy & CI/Docker Drift Closure**: Hardened `.gitignore` (full legacy/private directory & runtime data exclusions), added missing `docker-compose.yml`, `frontend/Dockerfile`, `backend/Dockerfile`, `frontend/nginx.conf`, `.env.example`, `.github/workflows/ci.yml`, and `SECURITY.md`.
- [x] **7.2 — Auth, CORS, Validation & Prototype Pollution Hardening**: Added `backend/security.py`, fail-closed auth (`503` on cloud, `401`/`403` DNS-rebinding Host check on local API), constant-time token checks in JS/Python, strict CORS allowlists, `415`/`413`/`400` validation, `Object.create(null)` maps, and generic `500` responses.
- [x] **7.3 — MCP, Frontend, Ingestion & Workflow Hardening**: Gated MCP writes (`FUNDTRACK_MCP_ALLOW_WRITES=true`), sanitized untrusted text, extended `privacy_first` address redaction, added `BearerAuthASGIMiddleware`, neutralized CSV formula injection (`csvExport.js`), added runtime Settings token input, upgraded Vite to `7.3.8` (`0` npm audit vulns), enforced `0o600` ingestion config writes + safe override basenames + local `Host`/`Origin` checks in `onboard.py`, moved Gemini key to `x-goog-api-key`, and added private-repo guard to `daily-sync.yml`.
- [x] **7.4 — Security Regression Suites & CSP Smoke Test**: Added `tests/test_security.py`, `cloud/tests/cloud_api.test.mjs`, and `frontend/tests/csvExport.test.mjs`; verified `31` Python + `6` Cloud + `4` Frontend tests, `audit_pii --check-bundles`, and headless Chrome CSP smoke test.
- [x] **7.5 — Private-First Push & Green CI**: Created `nowhereland243/fundtrack` (`--private`), renamed `master` → `main`, passed `audit_pii.py --staged --check-bundles`, pushed, and verified GitHub Actions `ci.yml` Run `#46312456966` passes green *(keeping Private until Nolan approves Public launch)*.

---

## Phase 8: Claude & ChatGPT Complementary AI Architecture (`v1.1`)
**Goal**: Upgrade FundTrack into the deterministic private ledger and privacy firewall behind Claude & ChatGPT Finance (`mcp_server/` + `backend/` + `frontend/`).
- [x] **8.1 — Built-In Single-User OAuth 2.1 + PKCE + DCR (`mcp_server/oauth.py`)**: Added RFC 9728 / RFC 8414 discovery, RFC 7591 dynamic client registration, dark-forest `/oauth/authorize` consent page, PKCE `S256` token exchange, refresh token rotation, and static Bearer fallback for local CLI/Desktop clients.
- [x] **8.2 — 11 Deterministic MCP Tools, Prompts & MCP Apps (`mcp_server/server.py`, `mcp_server/ui_apps.py`)**: Upgraded `get_spending_baseline` (`start_month`/`end_month`/`exclude_life_moments`), added `compare_periods`, `get_month_pace_and_rhythm`, `detect_price_hikes_and_overlaps`, `get_tax_and_deductible_summary`, and `simulate_cashflow_stress_test`, registered 4 `@mcp.prompt()` templates and 2 Concept A dark-forest MCP Apps (`fundtrack://ui/pulse-card`, `fundtrack://ui/reclassify-confirm`).
- [x] **8.3 — Multi-Provider BYO-API (`backend/build_spending_data.py`)**: Added `call_anthropic_classify`, `call_openai_classify`, and `classify_unknown_payees` (`FUNDTRACK_AI_PROVIDER=auto|gemini|anthropic|openai`) sharing `ai_learned_rules.json`.
- [x] **8.4 — Dual-Mode AI Bridge (`frontend/src/components/AskAiModal.jsx`)**: Added `Instant Context Pack` (`Monthly Check-In` preset) + `Live MCP Connector` config generator for Claude Desktop, Claude.ai Web, and ChatGPT Developer Mode.
- [x] **8.5 — Docs & Verification (`README.md`, `CHANGELOG.md`, `tests/test_v11_ai_architecture.py`)**: Updated complementary positioning & setup docs and verified Python, Node, Vite builds, Zero-Chinese, and Zero-PII gates.

---

## Phase 9: AI Inbox, Truth Snapshot & Alert Tracking (`v1.2`)
**Goal**: Turn FundTrack into the deterministic source of truth behind Claude/ChatGPT (zero-API-key `fundtrack-patch` writeback + `fundtrack-claims` math referee + `FundTrack_Snapshot.md` + in-app alert inbox with "Watch next bill").
- [x] **9.1 — Shared Deterministic Core (`backend/insights.py`) & `FundTrack_Snapshot.md`**: Extracted all deterministic financial math from `mcp_server/server.py` into `backend/insights.py`, added `compute_coverage_gaps`, `detect_open_alerts` (adjacent-cycle price hikes, 3-day duplicates, unfamiliar high-value charges, coverage lags), `render_truth_snapshot_markdown`, and `mcp_server.get_open_alerts` (`tests/test_v12_insights.py`).
- [x] **9.2 — Zero-API-Key AI Inbox (`fundtrack-patch` + `fundtrack-claims` + CSV IndexedDB)**: Built `backend/patch_protocol.py`, `/api/patch` + `/api/verify-claims`, `AiInboxModal.jsx`, and opt-in IndexedDB persistence (`csvStorage.js`) for local CSV imports.
- [x] **9.3 — In-App Alert Inbox, Watch Next Bill & Coverage Gap UI**: Built `alertsEngine.js`, `AlertInboxCard.jsx`, and `/api/alerts` surfacing deterministic open alerts, statement coverage gap banners, and "Watch next bill" renewal tracking.

---

## Phase 10: DuckDB Data Engine, Safe AI SQL & Unified CLI (`v2.0`)
**Goal**: Add an embedded columnar analytical store (`fundtrack.duckdb` + SQLite fallback), privacy-enforced dynamic SQL for AI agents, append-only audit logging, and a unified `fundtrack` CLI.
- [x] **10.1 — Dual-Write Analytical Store (`backend/duckdb_engine.py`)**: Dual-write `transactions`, `accounts`, `subscriptions`, `monthly_summary`, and redacted views (`v_transactions_redacted`, `v_monthly_category_summary`) on every `generate_analytics_data.py` build.
- [x] **10.2 — Safe AI SQL & Audit Log (`mcp_server/server.py`, `backend/audit_log.py`)**: Added `run_readonly_sql` MCP tool enforcing single-statement `SELECT`/`WITH`, `enable_external_access = false`, `privacy_first` view isolation, and `agent_audit.jsonl` logging.
- [x] **10.3 — Unified `fundtrack` CLI (`cli/fundtrack_cli.py`, `pyproject.toml`)**: Added `status`, `build`, `sync`, `query`, `snapshot`, `alerts`, `audit`, `mcp`, and `onboard` subcommands (`tests/test_v20_duckdb_and_cli.py`).

---

## Phase 11: Native Desktop App (Tauri 2) & Internal Modularization (`v2.1`)
**Goal**: Wrap the shared React + Vite frontend in a lightweight Tauri 2 desktop shell and decouple internal Story modules.
- [x] **11.1 — Tauri 2 Desktop Shell (`desktop/`, `.github/workflows/desktop-release.yml`)**: Created `tauri.conf.json`, `Cargo.toml`, Rust IPC bridge (`get_app_info`, `get_data_paths`, `get_local_analytics`, `run_readonly_sql_cli`), `frontend/src/data/desktopBridge.js`, and cross-platform CI build matrix.
- [x] **11.2 — Internal Module Registry (`frontend/src/modules/registry.js`)**: Separated FundTrack Core from toggleable optional Story modules (`fundtrack_enabled_modules_v1`).

---

## Phase 12: Open Plugin SDK, Official Sample Plugins & PWA Shell (`v3.0`)
**Goal**: Provide a read-only sandboxed Plugin SDK (`@fundtrack/plugin-sdk`), two built-in opt-in plugins, and an installable PWA web manifest.
- [x] **12.1 — Open Plugin SDK (`sdk/plugin-sdk/`)**: Created `definePlugin`, `validatePluginManifest`, `createReadOnlyPluginContext`, and JSON Schema manifest validation.
- [x] **12.2 — Built-In Plugins & Host UI (`frontend/src/plugins/`, `PluginsModal.jsx`, `PluginCardSlot.jsx`)**: Shipped `travel-footprint` (Habits) and `tax-deductible-tracker` (Future) plus `PluginsModal.jsx` and `frontend/tests/pluginSdk.test.mjs`.
- [x] **12.3 — PWA & Mobile Web Shell**: Added `frontend/public/manifest.webmanifest` and mobile web app meta tags in `frontend/index.html`.
