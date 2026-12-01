# STATUS.md — FundTrack Current Source of Truth

**Last Updated**: `2026-11-30`

---

## Live Environments

| Environment | URL | Data Scope | Status |
| :--- | :--- | :--- | :--- |
| **Personal Live** | `https://personal-assistant.tail1bf07f.ts.net:8443/` | 24 mos (`2024-12`–`2026-11`), 7 accounts, 1,533 consumer txs, `$159,537` | **Live & Healthy** — SimpleFIN daily cron (`04:15`), Spike Attribution UI + `Philanthropy` category active |
| **Flagship Public Demo** | `https://fundtrack.lab-nowhereland.com/demo/` | 22 mos synthetic NYC founder (2,391 txs, 15 cards, 0 PII) | **Live & Healthy** — Concept A 6px ring live; pending Spike Attribution UI port |
| **Classic Tremor Demo** | `https://fundtrack.lab-nowhereland.com/demo/v2/` | 22 mos synthetic (Tremor V1) | **Retained Fallback** |

---

## Git & Deployment Pipeline

- **Current Git State**: Published public GitHub repo [`nowhereland243/fundtrack`](https://github.com/nowhereland243/fundtrack) (branch `main`), `v1.2.0` release (Phases 9–12 shipped: AI Inbox/Alerts, DuckDB/CLI/13 MCP tools, Tauri 2 Desktop shell preview, Plugin SDK & PWA). GitHub Actions `FundTrack CI`, `CodeQL SAST`, `OpenSSF Scorecard`, `Pages`, and `Desktop Release` configured.
- **Current Deploy Method**: Manual `rsync` over Tailscale SSH (interim only — migrating to GitHub Actions CI/CD with `demo-public` & `personal-live` deployment audit logs in Phase 4/5).

---

## Module Readiness Matrix

| Module | Location | Current State | OSS Readiness |
| :--- | :--- | :--- | :--- |
| **Unified OSS Frontend** | `frontend/` | **orca.dev-Style Product Landing** (Demo/Public default) + **Zero-Friction Onboarding** (`Load My CSV` 100% in-browser parser + `Setup Wizard` w/ Lazy Mode AI prompts & MCP JSON generator) + **6-Page Story Architecture** (`Pulse`, `Cashflow`, `Habits`, `Bills & Cards`, `Future`, `Receipts`), `Ask Claude / GPT`, and **4-Theme Luxury Switcher** (`Forest Emerald`, `Starry Night Blue`, `Pure Obsidian`, `Champagne Noir`) | **OSS Ready & Live on GitHub Pages** — Demo & Live Vite builds pass (0 Chinese, 0 PII), `30/30` Frontend Node tests + headless Chrome 6-page × 4-theme QA green |
| **Personal Frontend** | `spade_personal_src/` | Active Private Production (`:8443/`) — untouched | Kept isolated as live private prod |
| **Demo Frontend** | `spade_demo_src/` | Active Public Demo (`/demo/`) — untouched | Kept isolated until GitHub deploy |
| **Ingestion Suite** | `ingestion/` | `plaid_sync.py`, `simplefin_sync.py`, `enablebanking_sync.py`, `lunchflow_sync.py`, `csv_import.py`, `onboard.py`, `sync_pipeline.py` (`teller_sync.py` legacy) | **OSS Ready** — personal last-4 maps & `/opt/personal/actual` defaults stripped; `--dry-run` & unit tests passing |
| **Backend ETL & API** | `backend/` (OSS) + Server `/opt/personal/actual/scripts/` & `sorter/` | Config-driven ETL (BYO-API Gemini / Anthropic / OpenAI + `ai_learned_rules.json`) + `api_server.py` (optional `FUNDTRACK_API_TOKEN` Bearer auth) + `push_to_cloud.py` (Cloudflare KV / Turso) | **OSS Ready** — remote SSH (`100.127.65.105` / `40.160.54.226`) timed out; server-only personal rule diff sync deferred |
| **AI MCP Server** | `mcp_server/` | `fundtrack-mcp` (11 deterministic tools, built-in OAuth 2.1 + PKCE + DCR, 4 MCP Prompts, 2 MCP Apps UI cards, `privacy_first` & `forensic` modes) | **OSS Ready (`v1.1`)** — unit tests passing |
| **Free Cloud & Docker/CI** | `cloud/`, `docker-compose.yml`, `frontend/Dockerfile`, `backend/Dockerfile`, `frontend/nginx.conf`, `.env.example`, `.github/workflows/`, `docs/` | Cloudflare Pages Functions + Vercel/Turso + Docker/nginx + `ci.yml` + `daily-sync.yml` + `README.md` + `DEPLOY_FREE_CLOUD.md` + `LICENSE` + `SECURITY.md` | **OSS Ready** — zero-PII verified, drift resolved |
| **Security Audit & Gate** | `backend/security.py`, `scripts/audit_pii.py`, `tests/test_security.py`, `cloud/tests/`, `frontend/tests/` | Pre-launch Red-Team Security Audit (OWASP Web/API/LLM) completed; all High/Med findings fixed | **Active & Passing** (`32` Python + `6` Cloud + `15` Frontend tests, `audit_pii: clean`) |
| **FRIENDLY Redesign Sandbox** | `sandbox-friendly/` | Isolated Vite + React + Tailwind web redesign experiment (port `5199`, gitignored, zero shared imports) | **Isolated Sandbox — DO NOT TOUCH** from other sessions |

---

## Known Drift & Remaining Release Items (For `PLAN.md`)

1. **GitHub Remote & Release (`Phase 4/5`)**: Connect GitHub remote, rename `master` → `main`, add `deploy.yml` secrets, and cut `v1.0.0` release.
2. **Remote Server Rule Diff (`Phase 1`)**: Server-side personal rule diff (`Philanthropy`, `Amex Blue Cash 3000`) sync pending Tailscale SSH reachability (`100.127.65.105`).
3. **Phase 6 & Free Cloud Verification**: **Completed & Verified** (`6.1`–`6.5` checked off in `PLAN.md`, 4 README showcase screenshots + 11 blurred cloud deploy screenshots in `docs/images/`, `CHANGELOG.md` promoted to `v1.0.0`). Ready for Private-First GitHub push to `nowhereland243/fundtrack` upon Nolan's approval.
4. **Legacy Private/Demo Sources**: `spade_personal_src/` and `spade_demo_src/` remain untouched as live production/demo fallbacks until GitHub Actions deploy takes over.
5. **FRIENDLY Redesign Sandbox (`sandbox-friendly/`)**: Isolated, gitignored web redesign experiment owned by the `FundTrack FRIENDLY Version` session (port `5199`). Completely decoupled from `frontend/`, `backend/`, and OSS CI/Pages — other sessions must not modify or merge it.
