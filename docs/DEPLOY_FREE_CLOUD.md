# Deploy FundTrack in the Cloud for $0/Month (No Credit Card Required)

This visual, step-by-step guide walks you through running **FundTrack**—live charts, transaction search, category filtering, reclassification, and automated daily bank sync—for **$0/month without entering a credit card**.

> **Live-Tested Standard (2026):** Every cloud workflow, dashboard path, environment variable, and screenshot below was verified end-to-end against live provider consoles. Where a platform's 2026 free tier introduced a new restriction (such as Cloudflare Zero Trust checkout or PikaPods' curated-only app catalog), it is documented upfront.

---

## Quick Comparison

| Option | Monthly Cost | Credit Card? | Never Sleeps? | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **1. Cloudflare Pages + KV** *(Recommended)* | **$0** forever | **No** *(using `FUNDTRACK_API_TOKEN`)* | Yes | Edge speed, zero server maintenance, built-in Bearer API protection |
| **2. Vercel + Turso + GitHub Actions** | **$0** forever | **No** | Yes | 1-click GitHub-connected workflow with edge SQLite storage |
| **3. Local Docker + Tailscale** | **$0** forever | **No** | Yes *(while host is on)* | 100% sovereign Mac mini / Linux home server with zero cloud storage |
| **4. PikaPods** *(Managed Actual Budget)* | ~$2.00/mo (`$5` trial credit) | **No** for trial | Yes | Hosting **Actual Budget** (curated catalog only; no custom Docker images) |

---

## ⚡ Lazy Mode: Let Your AI Agent Deploy It For You

If you use an AI coding agent (**Claude Code, Antigravity, Cursor, Windsurf, or Codex**), you don't have to click through most of these dashboards yourself.

**Why not 100% zero-click?** Every cloud provider puts a **CAPTCHA / Turnstile** or **email 6-digit OTP** on signup and token creation. Once you spend ~60 seconds signing up and handing your agent a CLI login or API token, **the agent can automate 100% of the rest**—building the app, creating KV/SQL tables, generating a secure `FUNDTRACK_API_TOKEN`, wiring secrets, deploying, and verifying `401` / `200` responses with `curl`.

### What You Do vs. What Your AI Agent Automates

| Option | Human (~60 sec, CAPTCHA/OTP) | AI Agent (100% Automated) |
| :--- | :--- | :--- |
| **1. Cloudflare Pages + KV** | Sign up at Cloudflare + run `npx wrangler login` (or create 1 API token) | Build `frontend/dist`, create `FUNDTRACK_DATA` KV, create Pages project (`--force`), bind `FUNDTRACK_KV`, generate `FUNDTRACK_API_TOKEN`, deploy, verify `/api/health` & `/api/analytics-data` |
| **2. Vercel + Turso** | Sign up at Turso (`turso auth login` or create DB + token) & Vercel (`npx vercel login` or token) | Create `fundtrack_kv` table in Turso, build `frontend/dist`, stage `cloud/vercel/*`, set all 4 Production env vars, `vercel deploy --prod`, verify `401`/`200` |
| **3. Local Docker + Tailscale** | Start Docker Desktop & sign into Tailscale | Copy `.env.example` → `.env`, run `docker compose up -d --build`, run `tailscale serve --bg 8080`, verify `localhost:8080` & print your private `.ts.net` URL |
| **4. PikaPods** | Sign up, confirm email, click `+ Add Pod → Actual Budget` | *(No public CLI—takes ~30 seconds in the PikaPods UI)* |

### Copy-Paste Prompts for Your AI Agent

<details>
<summary><strong>🤖 Prompt for Option 1: Cloudflare Pages + KV (Click to expand & copy)</strong></summary>

```text
Deploy FundTrack from this repository to Cloudflare Pages + Workers KV (100% card-free, no Zero Trust checkout needed).

1. Check if `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set, or run `npx wrangler whoami` (if not logged in, prompt me to run `npx wrangler login` or provide a token with Cloudflare Pages:Edit + Workers KV Storage:Edit).
2. Build the frontend (`cd frontend && npm ci && npm run build`) and stage a clean deploy directory containing `frontend/dist/*` plus `cloud/cloudflare/functions/` at the root.
3. Create a Workers KV namespace named `FUNDTRACK_DATA` (if it doesn't exist) and note its Namespace ID.
4. Create the Cloudflare Pages project (`npx wrangler pages project create fundtrack --production-branch main --force`).
5. Generate a strong random `FUNDTRACK_API_TOKEN`, configure Production env vars (`VITE_DEMO_MODE=false`, `VITE_API_URL=/api/analytics-data`, `FUNDTRACK_API_TOKEN`), and bind `FUNDTRACK_KV` -> `FUNDTRACK_DATA`.
6. Deploy from the staged directory (`npx wrangler pages deploy . --project-name fundtrack --branch main`) and verify:
   - `GET /api/health` returns HTTP 200
   - `GET /api/analytics-data` returns HTTP 401 without token and HTTP 200 (or 404 before first sync) with `Authorization: Bearer <FUNDTRACK_API_TOKEN>`.
7. NEVER commit any tokens or secrets to Git. Print the live `*.pages.dev` URL and the generated `FUNDTRACK_API_TOKEN` once at the end.
```

</details>

<details>
<summary><strong>🤖 Prompt for Option 2: Vercel + Turso (Click to expand & copy)</strong></summary>

```text
Deploy FundTrack from this repository to Vercel Hobby + Turso (100% card-free).

1. Ask me for `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (or run `turso db create fundtrack` + `turso db tokens create fundtrack` if `turso` CLI is logged in), and verify `npx vercel whoami` (or ask me to run `npx vercel login` / provide `VERCEL_TOKEN`).
2. Initialize the `fundtrack_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)` table in Turso via its HTTP v2 pipeline or `turso db shell`.
3. Build the frontend (`cd frontend && npm ci && npm run build`), stage a clean deploy directory with `frontend/dist`, `cloud/vercel/vercel.json`, `cloud/vercel/package.json`, and `cloud/vercel/api/`.
4. Generate a strong random `FUNDTRACK_API_TOKEN`, link the Vercel project, and set Production env vars (`VITE_DEMO_MODE=false`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `FUNDTRACK_API_TOKEN`).
5. Run `npx vercel deploy --prod --yes` and verify `/api/analytics-data` returns HTTP 401 without token and HTTP 200 (or 404 before first sync) with `Authorization: Bearer <FUNDTRACK_API_TOKEN>`.
6. NEVER commit any tokens or secrets to Git. Print the live `*.vercel.app` URL and the generated `FUNDTRACK_API_TOKEN` once at the end.
```

</details>

<details>
<summary><strong>🤖 Prompt for Option 3: Local Docker + Tailscale (Click to expand & copy)</strong></summary>

```text
Boot FundTrack locally with Docker Compose and expose it privately over HTTPS via Tailscale Serve.

1. Verify `docker info` and `tailscale status` are both running (if either is stopped, tell me to start it first).
2. If `.env` does not exist, copy `.env.example` to `.env` (never overwrite an existing `.env` or commit it).
3. Run `docker compose up -d --build` and verify `http://localhost:8080` responds cleanly.
4. Run `tailscale serve --bg 8080` and print my private `https://<machine>.<tailnet>.ts.net` URL.
```

</details>

---

## Option 1 (Recommended): Cloudflare Pages + KV + GitHub Actions

> [!TIP]
> **🤖 Lazy Mode:** Want your AI coding agent to run Steps 3–4 for you? Use the **Option 1 Agent Prompt** in [Lazy Mode](#-lazy-mode-let-your-ai-agent-deploy-it-for-you) after creating your Cloudflare account.

**Cost:** `$0/month` forever · **Credit Card:** Not required · **Sleep behavior:** Never sleeps.

With this architecture, **GitHub Actions** runs your bank sync (`ingestion/sync_pipeline.py`) and ETL (`backend/`) on a private daily schedule, writes `analytics_data.json` into **Cloudflare Workers KV**, and **Cloudflare Pages** serves the React SPA + `/api/*` Pages Functions from `cloud/cloudflare/functions/api/[[path]].js`.

### Step 1: Fork FundTrack as a Private Repository
1. Create a free [GitHub](https://github.com) account if you don't already have one.
2. Create a **Private** repository (or mirror this repository privately so your personal configuration and GitHub Actions workflow logs stay private).
3. Clone your private repo locally, run `python3 ingestion/onboard.py` to link Plaid, SimpleFIN, Enable Banking, or Lunch Flow, and test `python3 ingestion/sync_pipeline.py --dry-run`.

### Step 2: Create a Free Cloudflare Account & Workers KV Namespace
1. Sign up at [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up) (no credit card is needed for Workers, Pages, or KV).
2. In the left sidebar, go to **Storage & databases → Workers KV** and click **Create a KV namespace**.
3. Name it `FUNDTRACK_DATA` and copy the generated **Namespace ID**.

![Cloudflare Workers KV namespace FUNDTRACK_DATA created](./images/deploy/cf-01-kv-create.png)

### Step 3: Create a Scoped Cloudflare API Token
1. Open [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens) → **Create Token → Create Custom Token**.
2. Name it `fundtrack-deploy` and grant:
   - **Account → Cloudflare Pages → Edit**
   - **Account → Workers KV Storage → Edit**
3. Save the token (you will use it for GitHub Actions or CLI deployments).

![Cloudflare Custom API Token permissions summary](./images/deploy/cf-02-token-perms.png)

### Step 4: Deploy to Cloudflare Pages & Bind KV
You can connect your private GitHub repository in the Cloudflare dashboard (**Compute → Workers & Pages → Create → Pages**) or deploy via Wrangler CLI:

> [!TIP]
> **Wrangler v4+ Note:** When creating a brand-new Pages project from the CLI, pass `--force` so Wrangler creates a Pages project instead of delegating to Workers:
> ```bash
> npx wrangler pages project create my-fundtrack --production-branch main --force
> ```

1. Configure your build settings (if connecting via Git):
   - **Framework preset**: `Vite`
   - **Build command**: `cd frontend && npm ci && npm run build`
   - **Build output directory**: `frontend/dist`
   - Copy `cloud/cloudflare/functions/` to your deployment root (or set your Pages root accordingly so `/api/*` functions are bundled).
2. In **Workers & Pages → `<your-project>` → Settings → Variables and secrets**, add:
   - `FUNDTRACK_API_TOKEN` *(Secret)*: a long random passphrase protecting `/api/analytics-data` and `/api/reclassify` (cloud endpoints fail closed with `503` if unset, unless `FUNDTRACK_ALLOW_ANONYMOUS=true` is explicitly set).
   - **Browser Login**: Do **not** bake `VITE_API_TOKEN` into public frontend builds. Instead, open your deployed app and enter your `FUNDTRACK_API_TOKEN` in **Settings → API access token** (stored only in your browser's `localStorage`).
   - `VITE_DEMO_MODE` *(Text)*: `false`
   - `VITE_API_URL` *(Text)*: `/api/analytics-data`
3. In **Settings → Bindings**, add a **KV namespace** binding:
   - **Variable name**: `FUNDTRACK_KV`
   - **KV namespace**: `FUNDTRACK_DATA`
4. Trigger a redeploy so the new binding and secrets take effect.

![Cloudflare Pages Variables, Secrets, and KV Namespace Binding](./images/deploy/cf-03-pages-bindings.png)

5. Verify your deployment:
   - `GET https://<your-project>.pages.dev/api/health` → `{"status":"ok","service":"fundtrack-cloudflare","analytics_ready":true}`
   - `GET https://<your-project>.pages.dev/api/analytics-data` without a token → `401 Unauthorized`
   - `GET https://<your-project>.pages.dev/api/analytics-data` with `Authorization: Bearer <FUNDTRACK_API_TOKEN>` → `200 OK`

![Live FundTrack app running on Cloudflare Pages HTTPS](./images/deploy/cf-06-live-app.png)

### Step 5: Optional Email OTP Login (Cloudflare Zero Trust Access)
> [!IMPORTANT]
> **2026 Live-Test Finding:** While **Zero Trust Free** is still `$0/month` for up to 50 users, activating it in the Cloudflare dashboard now requires putting a **Credit Card or PayPal** on file at checkout (`Due today: $0/month`) for overage authorization.
> - **Want 100% card-free?** Skip Zero Trust—your `/api/*` endpoints are already protected by `FUNDTRACK_API_TOKEN` Bearer authentication.
> - **Have PayPal/card and want Email OTP?** Activate Zero Trust Free, go to **Access → Applications → Add an application → Self-hosted**, enter your `*.pages.dev` domain, and add an **Allow** policy with **Selector: Emails** set to your personal email.

![Cloudflare Zero Trust Free checkout payment method requirement](./images/deploy/cf-05-zerotrust-card-gate.png)

### Step 6: Automate Daily Sync with GitHub Actions
1. In your private GitHub repo, open **Settings → Secrets and variables → Actions** and add:
   - `CLOUDFLARE_API_TOKEN` (from Step 3)
   - `CLOUDFLARE_ACCOUNT_ID`
   - `FUNDTRACK_INGESTION_CONFIG` (contents of your local `ingestion/config.json`)
   - *(Optional)* `GEMINI_API_KEY` for AI merchant categorization
2. Enable the scheduled GitHub Actions workflow (`cron: "15 4 * * *"`) to run `sync_pipeline.py` and push the freshly built `analytics_data.json` to `FUNDTRACK_KV`.

---

## Option 2 (1-Click): Vercel + Turso + GitHub Actions

> [!TIP]
> **🤖 Lazy Mode:** Want your AI coding agent to initialize Turso, set all 4 Vercel env vars, and deploy for you? Use the **Option 2 Agent Prompt** in [Lazy Mode](#-lazy-mode-let-your-ai-agent-deploy-it-for-you).

**Cost:** `$0/month` forever · **Credit Card:** Not required · **Sleep behavior:** Never sleeps.

Great if you prefer Vercel's GitHub workflow and want a persistent serverless SQLite database (**Turso**, free starter tier with no credit card required).

### Step 1: Create a Free Turso Database & Auth Token
1. Sign up at [app.turso.tech](https://app.turso.tech) (supports GitHub/Google OAuth or email/password with no credit card).
2. Create a database named `fundtrack` in the region closest to you.
3. Click **+ Create Token** (Read & Write) and copy both your **Database URL** (`libsql://...`) and **Auth Token**.

![Turso fundtrack database overview](./images/deploy/vercel-01-turso-db.png)

![Turso Auth Token and Database URL modal](./images/deploy/vercel-02-turso-token.png)

4. Initialize the `fundtrack_kv` table (automatically created on first sync/reclassify, or pre-created via Turso HTTP v2 / CLI):
   ```sql
   CREATE TABLE IF NOT EXISTS fundtrack_kv (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );
   ```

### Step 2: Deploy to Vercel Hobby ($0, No Card)
1. Sign up at [vercel.com/signup](https://vercel.com/signup) and choose the **Hobby** (`$0`) plan.
2. Ensure your deployment root includes `cloud/vercel/vercel.json`, `cloud/vercel/package.json` (`{"type": "module"}`), and `cloud/vercel/api/` (or import your repo with those files at root).
3. In your Vercel project, go to **Settings → Environment Variables** and add for **Production**:
   - `VITE_DEMO_MODE` = `false`
   - `TURSO_DATABASE_URL` = `<your-libsql-url>`
   - `TURSO_AUTH_TOKEN` = `<your-turso-auth-token>`
   - `FUNDTRACK_API_TOKEN` = `<a-long-random-passphrase>` *(protects `/api/analytics-data` and `/api/reclassify`)*

![Vercel Production Environment Variables configured](./images/deploy/vercel-03-env-vars.png)

4. Deploy (or redeploy) and verify:
   - `GET https://<your-project>.vercel.app/api/analytics-data` without a token → `401 Unauthorized`
   - `GET https://<your-project>.vercel.app/api/analytics-data` with `Authorization: Bearer <FUNDTRACK_API_TOKEN>` → `200 OK`

![Live FundTrack app running on Vercel HTTPS](./images/deploy/vercel-04-live-app.png)

### Step 3: Schedule Daily Sync via GitHub Actions
1. Add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and `FUNDTRACK_INGESTION_CONFIG` to your private GitHub repository **Actions Secrets**.
2. Your daily GitHub Actions job runs `ingestion/sync_pipeline.py` + `backend/` ETL and upserts `analytics_data` into `fundtrack_kv` in Turso so Vercel serves live data immediately with zero cold-starts.

---

## Option 3 (Home Mesh): Local Docker + Tailscale

> [!TIP]
> **🤖 Lazy Mode:** Once Docker Desktop and Tailscale are running, use the **Option 3 Agent Prompt** in [Lazy Mode](#-lazy-mode-let-your-ai-agent-deploy-it-for-you) to boot and expose your private HTTPS URL in one shot.

**Cost:** `$0/month` forever · **Credit Card:** Not required · **Privacy:** 100% local—zero third-party cloud storage.

If you have an always-on Mac mini, Linux desktop, or Raspberry Pi at home, this is the simplest and most sovereign setup.

### Step 1: Install & Start Docker + Tailscale
1. Install and start [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine on Linux).
2. Install and sign into [Tailscale](https://tailscale.com/download) on both the host machine and your phone/laptop.

### Step 2: Boot FundTrack Locally
```bash
cp .env.example .env
docker compose up -d --build
```
Verify locally by visiting `http://localhost:8080`.

### Step 3: Expose Privately Over HTTPS via Tailscale Serve
Run one command on the host machine:
```bash
tailscale serve --bg 8080
```
Tailscale automatically provisions an encrypted `https://<machine-name>.<your-tailnet>.ts.net` URL that is **only reachable by your logged-in devices**. Zero public ports are opened on your home router.

---

## Option 4 (Managed Actual Budget Backend): PikaPods

**Cost:** `$5.00` free trial credit (no card required) · **After trial:** from `~$2.00/month`.

> [!NOTE]
> **2026 Live-Test Finding:** PikaPods gives new accounts **$5.00** in free trial credit with **no credit card required**, **but does not support custom Docker images or Dockerfiles**. The **Add Pod** menu only deploys from PikaPods' curated catalog of 49 open-source apps.

Because **Actual Budget** is one of PikaPods' curated apps, you can use PikaPods to host your **Actual Budget** server (for bank sync & ledger storage) without managing a VPS, and pair it with **Option 1 (Cloudflare Pages)** or **Option 2 (Vercel)** for the FundTrack intelligence dashboard:

1. Sign up at [pikapods.com/register](https://www.pikapods.com/register) and confirm your email—your dashboard immediately shows **`$5.00`** credit with no payment method required.

![PikaPods dashboard showing $5.00 card-free welcome credit](./images/deploy/pikapods-01-trial-credit.png)

2. Click **+ Add Pod → Choose App → Actual Budget**, pick your region (`US` or `EU`), and launch your managed Actual Budget pod.

![PikaPods Add Pod curated catalog showing Actual Budget](./images/deploy/pikapods-02-curated-catalog.png)

3. Point your local or GitHub Actions `ingestion/` sync script to your PikaPods Actual Budget URL.

---

## 2026 Providers to Avoid

Do **not** deploy FundTrack onto these platforms if you are looking for a card-free, reliable `$0/month` home:

> [!WARNING]
> **Avoid these providers for free FundTrack hosting in 2026:**
> - **Fly.io**: Free tier has been sunsetted and a credit card is required upfront.
> - **Koyeb**: Places a credit card pre-authorization hold even on starter plans.
> - **Zeabur**: Shutting down in late December 2026—do not start new deployments here.
> - **Oracle Cloud (Always Free)**: Strict credit card verification rejections and aggressive idle-VM reclamation risks.
