# AGENTS.md — FundTrack Coordinator & Worker Constitution

> **Purpose**: Single engineering charter for all AI Coordinator and Worker sessions operating in `/Users/nolanfeng/Documents/antigravity/excited-brahmagupta`. Designed for token efficiency, long-running multi-session continuity, strict PII protection, and clean Open-Source preparation.

---

## 1. Coordinator-Worker Session Protocol (Token-Saving & Long-Running)

1. **Minimal Boot Context**: Every new session reads **ONLY** `AGENTS.md` → `STATUS.md` → `PLAN.md`.
   - **NEVER** read `MEMORY.md` (48KB+ historical log containing private data) unless the user explicitly asks for deep historical archaeology.
2. **Coordinator-Worker Pattern**:
   - The **Coordinator** picks the next unchecked milestone from `PLAN.md`, decomposes it into atomic, non-overlapping file/module slices, and delegates read-only audits or parallel code edits to subagents.
   - **Workers** execute strictly within their assigned slice, run local build/syntax/lint verification, and report back exact file paths and test results.
3. **End-of-Milestone Handoff**:
   - Before ending a milestone or session, update `STATUS.md` (current state & drift) and check off completed `[x]` items in `PLAN.md`.
   - Never leave uncommitted breaking changes in active production (`spade_personal_src/`) or public demo (`spade_demo_src/`).

---

## 2. Strict Privacy & Open-Source Security Guardrails

### NEVER-COMMIT / PII Paths (Locked in `.gitignore`)
| Path | Reason |
| :--- | :--- |
| `bank_statements/` | Raw personal PDF/CSV bank statements |
| `MEMORY.md`, `MASTER_PRD.md` | Private server IPs, real names, personal account tables |
| `spade_personal_src/src/data/embeddedData.js` | Real personal transaction ledger fallback |
| `tremor_src/src/data/embeddedData.js` | Legacy personal transaction ledger fallback |
| `ingestion/config.json`, `ingestion/certs/`, `*.pem`, `*.key` | Live SimpleFIN/Plaid/Teller tokens & mTLS certs |
| `extract_tremor.py`, `generate_demo_dataset.py` | Local macOS paths & real-name regex lists |

### Hardcoding Prohibition for OSS-Bound Code
In all code destined for the public Open-Source repo (`frontend/`, `backend/`, `ingestion/`):
- **NO** hardcoded personal card last-4 digits (`2016`, `0317`, `5051`, `7246`, `6656`, `1155`, `3000`, `3014`), real names, or personal payees.
- **NO** hardcoded server IPs, personal Tailscale/domain URLs (`fundtrack.lab-nowhereland.com`), or `/opt/personal/actual` host paths—read from env vars (`VITE_API_URL`, `FUNDTRACK_DATA_DIR`, `config.json`).
- **Mandatory Pre-Commit / Pre-Deploy Checks**: Run both the Zero-Chinese bundle check and Zero-PII grep check (Section 5).

---

## 3. Workspace Directory Map

| Directory / File | Classification | Role & Notes |
| :--- | :--- | :--- |
| `spade_personal_src/` | **Active Production (Private)** + OSS Frontend Base | Live personal SPA (`https://personal-assistant.tail1bf07f.ts.net:8443/`). Has latest features (Spike Attribution drawer, category deep-link, live `/api/analytics-data`). |
| `spade_demo_src/` | **Active Public Demo** + OSS Demo Template | Zero-PII synthetic portfolio SPA (`https://fundtrack.lab-nowhereland.com/demo/`). 15 synthetic cards, 2,391 txs. Pending Spike Attribution UI port. |
| `ingestion/` | **Active Production** + **OSS Core** | Pluggable 3-channel sync engine: Plaid (Free Trial, 10 live OAuth connections), SimpleFIN ($15/yr), Local CSV ($0 offline) + `onboard.py` wizard (`teller_sync.py` is legacy). |
| `generate_nyc_persona_dataset.py` | **OSS Core (Demo Seeder)** | Clean synthetic NYC founder dataset generator (2,391 txs, 34 subscriptions). Safe for OSS demo mode. |
| `/opt/personal/actual/scripts/` & `sorter/` (Remote) | **Active Production Backend** | `build_spending_data.py`, `generate_analytics_data.py`, `api_server.py` (port `8001`). Local `build_spending_data.py` is stale (Oct 6) — see `STATUS.md`. |
| `bank_statements/`, `MEMORY.md`, `MASTER_PRD.md` | **Private / PII (NEVER COMMIT)** | Personal raw data & historical logs. |
| `tremor_demo_src/`, `tremor_src/`, `echarts-lab/`, `evidence/`, `scratch/` | **Legacy / Archive / Dev QA** | Classic V1 demo (`/demo/v2/`), archived labs, and Puppeteer QA scripts. Do not add new features here. |
| `sandbox-friendly/` | **Isolated Experimental Sandbox (Gitignored — DO NOT TOUCH)** | Owned exclusively by the `FundTrack FRIENDLY Version` session (Vite dev port `5199`, preview `4199`). Completely decoupled from `frontend/`, production, and OSS CI/Pages. Other sessions MUST NOT edit, import from, or merge this directory unless explicitly instructed by the user. |

---

## 4. Non-Negotiable UI/UX & Copywriting Standards

### Donut Rings (`DonutChart.jsx`) — Concept A: 6px Ultra-Slim Ice Emerald Ring
- **Geometry**: `r=84`, `strokeWidth=6`, `2.5px` optical micro-gaps, subtle `feGaussianBlur` (`2px` default, `4px` hover), hover expands stroke to `8.5px` while dimming siblings to `35%` opacity.
- **Strict 6-Color Cold Spectrum ONLY**:
  1. `#A3E635` (Electric Lime)
  2. `#4ADE80` (Mint Emerald)
  3. `#2DD4BF` (Aqua Teal)
  4. `#38BDF8` (Glacier Sky)
  5. `#818CF8` (Soft Indigo)
  6. `#E2E8F0` (Platinum Mist)
  - Overflow slices (`idx >= 6`) degrade to `rgba(255, 255, 255, 0.18)`.
- **Forbidden**: ZERO warm orange (`#F59E0B`) or terracotta (`#E07A5F`) in donut rings. (Champagne Ochre `#E5B869` and Smoked Terracotta `#E07A5F` are reserved exclusively for non-ring luxury fintech alerts, badges, and Maslow tiers on the `#0B180E` / `#0D1B10` dark forest canvas.)

### Language, Brand Independence & Copywriting
- **100% Pure English UI**: Zero Chinese characters (`[\u4e00-\u9fff]`) permitted in compiled `dist/assets/*.js` or rendered DOM.
- **Brand Independence**: Visually inspired by Together's geological topographic contours + Mercury-grade spacing, kerning, and dark forest glass cards (`rounded-[32px]` / `36px`, zero stark white cards). **NEVER** display Spade logos, mention `"Spade Style"`, or expose V1/V2 version links in the public demo.
- **Grounded Executive Tone**: Direct, crisp copy—use `"Cashflow"` (not `"Sovereign Capital"`), `"Where You Can Save More"` (not `"Effortless Lifestyle Optimization"`), `"High-Velocity Tech Founder"`, and keep the 4 identity pillars scannable with collapsed `Details ▾`.

### Functional Invariants
- **Chronological Order**: Latest month first (`YYYY-MM` descending).
- **Single Source of Reactivity**: All 7 tabs (`Overview`, `Peaks`, `Food`, `Subscriptions`, `Simulator`, `Maslow`, `Ledger`) must compute strictly from `activeTransactions` (never hardcoded fallback numbers).
- **Single-Month Line Charts**: Selecting a single month switches line charts to 31-day `dailySpendSeries` (never a blank SVG path).
- **Ledger Dates**: Every ledger row must display its formatted date (no same-day date hiding).
- **At-a-Glance Spike Attribution**: Baseline delta pills (`≥25%` vs. full-horizon monthly avg), inline Top-4 merchant drivers accordion on click, and one-click `"Inspect all N txs"` deep-link to the `Transactions` tab pre-filtered to that category.
- **Interactive Savings**: Monthly plan dynamically reacts to the selected completed month; Annual plan holds fixed structural levers.
- **`Philanthropy` Category**: Dedicated tax-deductible category for museum memberships, art foundations, and cultural non-profits (excluding retail gift stores & cafes).

---

## 5. Canonical Build, Verification & Deployment Commands

### Build & Local Checks
- **Personal Frontend**: `cd spade_personal_src && npm run build` (`vite build`, `base: "./"`)
- **Public Demo Frontend**: `cd spade_demo_src && npm run build`
- **Zero-Chinese Bundle Check** (run inside `spade_personal_src/` or `spade_demo_src/`):
  ```bash
  python3 -c "import glob, re, sys; hits=[f for f in glob.glob('dist/assets/*.js') if re.search(r'[\u4e00-\u9fff]', open(f).read())]; sys.exit(1 if hits else 0)"
  ```
- **Ingestion Syntax Check**: `python3 -m py_compile ingestion/*.py`
- **Visual QA (Puppeteer)**: Uses `echarts-lab/node_modules/puppeteer` with `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (see `scratch/verify_live_concept_a.js`).

### Deployment (Interim Pre-GitHub Method — Replaced by GitHub Actions in Phase 4)
*(Tailscale SSH `root@100.127.65.105` preferred)*
- **Personal Live (`https://personal-assistant.tail1bf07f.ts.net:8443/`)**:
  `rsync -avz --delete spade_personal_src/dist/ root@100.127.65.105:/opt/personal/actual/apps/tremor/`
- **Flagship Public Demo (`https://fundtrack.lab-nowhereland.com/demo/`)**:
  `rsync -avz --delete spade_demo_src/dist/ root@100.127.65.105:/opt/personal/actual/apps/spade-demo/`
- **Ingestion Suite**:
  `rsync -avz ingestion/ root@100.127.65.105:/opt/personal/actual/ingestion/`
- **Server Services**: Actual Budget Docker (`127.0.0.1:5006`), Analytics API (`/opt/personal/actual/sorter/api_server.py`, `127.0.0.1:8001`), Caddy (`/etc/caddy/Caddyfile`), Daily SimpleFIN sync cron (`15 4 * * *`).

---

## 6. Small-Startup Git, CI/CD & Audit-Trail Standard

1. **GitHub-First Deployment Rule**:
   - Once GitHub Actions CI/CD is enabled (Phase 4/5), **forbid ad-hoc manual `rsync`** to production. Every deploy to `demo-public` and `personal-live` must run through GitHub Actions tied to an immutable commit SHA or SemVer Release tag.
2. **Branching, PRs & Conventional Commits**:
   - Trunk-based **`main`** branch + short-lived working branches (`feat/<slug>`, `fix/<slug>`, `refactor/<slug>`, `chore/<slug>`, `docs/<slug>`).
   - Strict **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).
   - PR-based **Squash & Merge** only after mandatory green CI (`ci.yml`: Vite build, Zero-Chinese check, Python tests, `audit_pii.py`).
3. **Full Release & Audit Records**:
   - Log every user-visible change in `CHANGELOG.md` (*Keep a Changelog* format).
   - Cut SemVer tags (`vX.Y.Z`) + GitHub Releases, with GitHub Deployment Environments (`demo-public`, `personal-live`) recording timestamp, commit SHA, build logs, and rollback target.
4. **Secrets Hygiene**:
   - All deploy credentials (SSH deploy key, Tailscale OAuth client) live exclusively in **GitHub Actions Secrets** — never in repository files.

---

## 7. Open-Source GitHub Launch Standard (`nowhereland243/fundtrack`)

All future Coordinator and Worker sessions must follow this standard when preparing and publishing FundTrack as the user's flagship open-source project:

1. **Dedicated Fresh Repository**:
   - Publish to a brand-new repository **`nowhereland243/fundtrack`** (do NOT reuse existing repos).
   - Before staging any commit, ensure `.gitignore` (or explicit staging) excludes all legacy/private/archive directories (`spade_personal_src/`, `spade_demo_src/`, `tremor_src/`, `tremor_demo_src/`, `echarts-lab/`, `evidence/`, root legacy scripts) so only clean OSS modules (`frontend/`, `backend/`, `ingestion/`, `mcp_server/`, `cloud/`, `docs/`, `scripts/`, `tests/`, `.github/`, `docker-compose.yml`, `.env.example`, `README.md`, `LICENSE`, `CONTRIBUTING.md`, `CHANGELOG.md`, `AGENTS.md`, `STATUS.md`, `PLAN.md`) are tracked.
2. **Pre-Push Quality & Forensic Audit Gate**:
   - **Do NOT push** until Phase 6 and an independent synthetic-user forensic QA audit (step-by-step UI click-through, screenshots, math reconciliation across all time ranges, cards, and all 4 luxury themes) are complete and verified with 0 regressions.
3. **Private-First Rehearsal Rule (Mandatory)**:
   - Create the repository as **Private** first (`gh repo create nowhereland243/fundtrack --private`), rename local branch `master` → `main`, run `python3 scripts/audit_pii.py --staged --check-bundles`, and push.
   - Verify `.github/workflows/ci.yml` passes green on GitHub and inspect the remote file tree + commit history for zero PII/legacy noise.
   - **NEVER** flip the repository to Public without explicit user sign-off.
4. **GitHub Presentation "Launch Kit" (Before Flipping Public)**:
   - **About Metadata**: Set crisp Description, Live Demo Website URL, and Topics (`personal-finance`, `local-first`, `self-hosted`, `mcp`, `claude`, `chatgpt`, `react`, `fintech`, `open-source`).
   - **Visual Showcase**: Capture high-res hero screenshots (dark forest / starry / obsidian / `Ask Claude / GPT` / 6-page story views) in `docs/images/`, embed them at the top of `README.md` alongside the CI badge, and upload a `1280×640` Social Preview banner in GitHub Repo Settings.
   - **Community & Release Hygiene**: Enable GitHub Discussions, optionally create a clean 3-column public Roadmap board (`Roadmap` → `In Progress` → `Shipped`), protect `main`, cut the first public SemVer tag **`v1.0.0`** + GitHub Release from `CHANGELOG.md`, and pin `fundtrack` to the user's GitHub profile.

---

## 8. 4-Surface Documentation & Release Sync Standard (Auto-Keep-Updated)

Whenever an AI agent or contributor ships a change, apply this **4-Surface Sync** rule based on scope:

1. **Bug Fixes & Visual Polish (`fix:` / `style:`)**:
   - Update code + tests; record user-visible fixes in `CHANGELOG.md` and run `python3 scripts/generate_docs.py` if reference tables changed. Leave `LandingPage.jsx` marketing copy untouched unless behavior changed.
2. **New Features, New Bank Channels, MCP Tools, or Version Releases (`feat:` / `vX.Y.0`)**:
   - **Surface 1 — Standalone Docs (`docs/`)**: Update the relevant guide page (`docs/story-guide.md`, `docs/remote-access.md`, `docs/bank-sync.md`, `docs/ai-mcp.md`, etc.) and run `python3 scripts/generate_docs.py` to regenerate `docs/reference/*.md` and `docs/changelog.md`.
   - **Surface 2 — Landing Home Page (`frontend/src/components/LandingPage.jsx` & `onboardingConfig.js`)**: Update shared data (`BANK_CONNECTIONS`, `CORE_PILLARS`, `HERO_COMMAND_TABS`) and any affected 6-chapter preview cards.
   - **Surface 3 — GitHub Repository (`README.md`, `CHANGELOG.md`, Repo About)**: Keep `README.md` feature highlights & `CHANGELOG.md` aligned; for major releases, update GitHub About metadata/topics via `gh repo edit` if needed.
   - **Surface 4 — Automated Build & Deploy (`.github/workflows/ci.yml` & `pages.yml`)**: Both `ci.yml` and `pages.yml` run `python3 scripts/generate_docs.py --check`, failing CI if generated docs drift from source code, and automatically publish the updated Landing Page, Demo App, and VitePress Docs (`/fundtrack/docs/`) on every push to `main`.
