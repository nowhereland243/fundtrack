/**
 * Configuration & Copy-Ready Snippets for FundTrack Landing & Setup Wizard
 */

export const GITHUB_REPO_URL = 'https://github.com/nowhereland243/fundtrack';
export const DEPLOY_GUIDE_URL = `${GITHUB_REPO_URL}/blob/main/docs/DEPLOY_FREE_CLOUD.md`;
export const MCP_GUIDE_URL = `${GITHUB_REPO_URL}/blob/main/mcp_server/README.md`;
export const SECURITY_URL = `${GITHUB_REPO_URL}/blob/main/SECURITY.md`;

const COPY_TONE_STORAGE_KEY = 'fundtrack_copy_tone';

export function getInitialCopyTone() {
  try {
    const saved = window.localStorage.getItem(COPY_TONE_STORAGE_KEY);
    if (saved === 'pro' || saved === 'genz') return saved;
  } catch {
    // Ignore storage errors in restricted environments
  }
  return 'pro';
}

export function saveCopyTone(tone) {
  const valid = tone === 'genz' ? 'genz' : 'pro';
  try {
    window.localStorage.setItem(COPY_TONE_STORAGE_KEY, valid);
  } catch {
    // Ignore storage errors
  }
  return valid;
}

export const HERO_COMMAND_TABS = [
  {
    id: 'docker',
    label: 'Docker',
    badge: '~2 min · Local',
    command:
      'git clone https://github.com/nowhereland243/fundtrack.git && cd fundtrack && cp .env.example .env && docker compose up --build',
    caption: 'Boots the React SPA, Python analytics API, and persistent local volume at localhost:8080.',
    captionGenz: 'One command that spins up your own private money dashboard on your laptop at localhost:8080.',
    docsUrl: `${GITHUB_REPO_URL}#option-b-docker-compose-full-stack-in--2-minutes`,
  },
  {
    id: 'cloud',
    label: 'Free Cloud ($0)',
    badge: '~3 min · No Card',
    command: 'npx wrangler pages deploy frontend/dist --project-name fundtrack',
    caption: 'Deploy to Cloudflare Pages + KV or Vercel + Turso for $0/month with Bearer API protection.',
    captionGenz: 'Host it free in the cloud ($0/mo, no credit card needed) so you can check your spending from your phone.',
    docsUrl: DEPLOY_GUIDE_URL,
  },
  {
    id: 'mcp',
    label: 'Claude & GPT MCP',
    badge: 'Privacy-First',
    command: 'python3 -m mcp_server.server --transport stdio --privacy-mode privacy_first',
    caption: 'Exposes 6 deterministic financial tools to Claude Desktop, Claude.ai, and ChatGPT MCP.',
    captionGenz: 'Lets Claude or ChatGPT answer questions about your spending without ever seeing your bank logins.',
    docsUrl: MCP_GUIDE_URL,
  },
  {
    id: 'csv',
    label: 'Local CSV',
    badge: '~10 sec · Offline',
    command: 'python3 ingestion/onboard.py && python3 ingestion/sync_pipeline.py',
    caption: 'Ingest Chase, Amex, BoA, or generic CSVs offline — or drop a CSV right in your browser above.',
    captionGenz: 'Download a CSV from your bank app and drop it right here. Nothing leaves your browser tab.',
    docsUrl: `${GITHUB_REPO_URL}#3-path-bank-onboarding-comparison`,
  },
];

export const SETUP_PATHS = [
  {
    id: 'csv',
    recommended: true,
    estimatedTime: '~10 seconds',
    cost: '$0 forever',
    proTitle: 'In-Browser CSV Trial',
    genzTitle: 'Drag & Drop Bank CSV',
    proDesc: 'Drop Chase, Amex, BoA, or generic CSVs directly into your browser. Zero installs, zero uploads, 100% data sovereignty.',
    genzDesc: 'Export your card statement as a .csv and drop it right here. Zero coding, zero signups, zero sketchy uploads.',
    needs: [
      'Any bank or credit card .csv export',
      'Zero installs, zero signups, zero uploads',
    ],
  },
  {
    id: 'cloud',
    recommended: true,
    estimatedTime: '~3 minutes',
    cost: '$0/mo · No card',
    proTitle: 'Free Private Cloud',
    genzTitle: 'Your Own Free Cloud App',
    proDesc: 'Deploy to Cloudflare Pages + KV or Vercel + Turso with fail-closed Bearer auth. Full-featured, never sleeps.',
    genzDesc: 'Put your own private money app online for $0/month (no credit card). Or copy our AI prompt and let Claude/Cursor build it.',
    needs: [
      'Free GitHub account',
      'Free Cloudflare or Vercel + Turso account',
      'Optional: Claude Code / Cursor / Antigravity for 1-click Lazy Mode',
    ],
  },
  {
    id: 'docker',
    recommended: false,
    estimatedTime: '~2 minutes',
    cost: '$0 · On your device',
    proTitle: 'Local Docker Stack',
    genzTitle: 'Run on Your Own Laptop',
    proDesc: 'Full React SPA + Python ETL + persistent rules API on your Mac/Linux host or home server + Tailscale HTTPS.',
    genzDesc: 'Keep 100% of your files on your own Mac or home PC. Optionally connect Tailscale so you can peek from your phone.',
    needs: [
      'Docker Desktop + Git installed',
      'Optional: Tailscale (free) for private phone access',
    ],
  },
];

export const LANDING_COPY = {
  pro: {
    eyebrow: '100% Data Sovereignty · Local-First · OpenSSF 5.7 · MIT',
    heroTitleLead: 'Own your spending clarity.',
    heroTitleHighlight: '100% data sovereignty.',
    heroSubtitle:
      'A calm 6-chapter financial intelligence app where 100% of your data stays in your hands — on portable JSON, local Docker, or $0 private cloud — with native Claude & ChatGPT MCP tools.',
    ctaDemo: 'Launch Live Demo',
    ctaCsv: 'Try Your Own CSV (100% In-Browser)',
    wizardLink: 'Open Setup Wizard & AI Deploy Prompts',
    previewEyebrow: 'Interactive Architecture Preview',
    previewHeading: '4 Modern Dark Palettes. 6 Calm Chapters.',
    chapters: {
      pulse: {
        headline: 'Your entire spending month at a glance',
        description:
          'See Money Pulse (0–100), Safety Cushion runway, Month Pace flex burn-down, and Concept A 6px category rings with instant >=25% spike attribution.',
      },
      cashflow: {
        headline: 'Where every paycheck actually goes',
        description:
          'Interactive 4-bucket Paycheck Sankey with a 1-click Hide $ privacy toggle, monthly peak comparison, and 31-day single-month daily burn curves.',
      },
      habits: {
        headline: 'Daily rhythm, little taps, and food split',
        description:
          '7x5 spending calendar heatmap, <$25 Little Taps annualizer, Groceries vs. Dining Out breakdown, and the 5-tier Maslow Priorities Pyramid.',
      },
      bills: {
        headline: 'Quiet price hikes and dynamic wallet cards',
        description:
          'Auto-detects recurring SaaS & memberships, flags silent subscription creep, and renders issuer-styled virtual cards directly from your ledger.',
      },
      future: {
        headline: '1Y, 5Y, and 10Y compounding & persona',
        description:
          'Model structural savings levers over 1–10 years with optional Hours-of-Life framing, plus your deterministic behavioral persona.',
      },
      receipts: {
        headline: 'Full-ledger forensics & 1-click reclassify',
        description:
          'Search every transaction, tag Life Moments (one-offs vs. everyday), export formula-safe CSVs, or reclassify merchants across all 6 chapters.',
      },
    },
    bentoEyebrow: 'Built for Data Sovereignty & Speed',
    bentoHeading: 'Everything you need, 100% in your hands.',
    bentoCards: [
      {
        title: '100% Data Sovereignty & Audited Security',
        desc: 'Your ledger stays as portable JSON on your machine or private cloud. Fail-closed Bearer auth, strict CSP headers, and zero third-party telemetry.',
      },
      {
        title: '6-Page Story Architecture',
        desc: 'From Pulse and Paycheck Sankey to Habits, Recurring Bills, 1Y–10Y Future, and Receipts with instant spike attribution and inline rules.',
      },
      {
        title: 'Privacy-First AI MCP',
        desc: 'Connect Claude or ChatGPT via fundtrack-mcp in redacted privacy_first mode, or export a 1-click zero-PII prompt pack.',
      },
    ],
    onboardingEyebrow: 'Zero-Friction Onboarding',
    onboardingHeading: 'Pick your path — clear time & setup requirements',
    onboardingSteps: [
      {
        tag: '01 / INGEST',
        title: 'Drop CSV or Sync Bank',
        desc: 'Test in ~10s in-browser with Chase, Amex, or BoA CSVs, or connect Plaid / SimpleFIN locally.',
      },
      {
        tag: '02 / EXPLORE',
        title: 'Explore 6 Story Chapters',
        desc: 'Filter outliers, inspect category spikes, and reclassify merchants with real-time recalculation.',
      },
      {
        tag: '03 / OWN IT',
        title: '$0 Cloud or Claude / GPT MCP',
        desc: 'Keep 100% ownership on Cloudflare KV, Vercel + Turso, or Docker, and query via MCP safely.',
      },
    ],
  },
  genz: {
    eyebrow: 'Zero Sketchy Uploads · 100% Yours · Free & Open Source',
    heroTitleLead: 'Stop wondering where your paycheck went.',
    heroTitleHighlight: 'Your money, your device.',
    heroSubtitle:
      'No bank-login middlemen selling your data. Drop a bank CSV right in your browser in 10 seconds, see why your spending spiked, and roast your subscriptions with Claude or ChatGPT safely.',
    ctaDemo: 'Play With Live Demo',
    ctaCsv: 'Drop Your Bank CSV (Stays on Your Device)',
    wizardLink: 'Need help? Open Easy Setup Guide & AI Prompts',
    previewEyebrow: 'Vibe Check Your Spending',
    previewHeading: '4 Clean Dark Themes. 6 No-BS Money Views.',
    chapters: {
      pulse: {
        headline: 'The 10-second vibe check on your money',
        description:
          'One clean 0–100 score, how many months your savings could carry you, and instant callouts when a category randomly spikes >=25%.',
      },
      cashflow: {
        headline: 'Where your paycheck actually disappears',
        description:
          'A visual money flow showing rent/bills vs. fun spending vs. savings — plus a Hide $ button so nobody peeking at your screen sees numbers.',
      },
      habits: {
        headline: 'Your $6 coffees & late-night DoorDash, exposed',
        description:
          'See which days of the week you spend most, what those "tiny" under-$25 purchases add up to per year, and groceries vs. takeout.',
      },
      bills: {
        headline: 'Catch sneaky subscriptions & price hikes',
        description:
          'Finds every recurring charge automatically, flags when an app quietly raised your price, and spots duplicate subscriptions.',
      },
      future: {
        headline: 'What skipping that impulse buy turns into',
        description:
          'Slide a few spending tweaks and watch what that money grows into in 1, 5, or 10 years — even translated into hours of your life.',
      },
      receipts: {
        headline: 'Every receipt, searchable in 1 click',
        description:
          'Tag one-off trips so they do not wreck your monthly average, fix wrong categories in one tap, and download clean spreadsheets.',
      },
    },
    bentoEyebrow: 'Why People Switch to FundTrack',
    bentoHeading: 'Zero corporate creepiness. 100% in your control.',
    bentoCards: [
      {
        title: 'Your Data Never Leaves Your Hands',
        desc: 'No sketchy fintech selling your purchase history. Everything lives on your browser, your laptop, or your own free private cloud.',
      },
      {
        title: '6 Clean Views Instead of 50 Ugly Tables',
        desc: 'Built like a modern app you actually want to open: clean rings, virtual cards, and zero confusing Wall Street jargon.',
      },
      {
        title: 'Ask Claude or ChatGPT Without Oversharing',
        desc: 'One click copies a scrubbed summary (no bank names or account numbers) so AI can give real advice without seeing your private info.',
      },
    ],
    onboardingEyebrow: 'Super Easy Setup',
    onboardingHeading: 'How fast do you want to start? (No tech degree needed)',
    onboardingSteps: [
      {
        tag: 'STEP 1 · 10 SEC',
        title: 'Download a CSV from Your Bank',
        desc: 'Open Chase, Amex, or BoA, hit Export CSV, and drop it here. It never leaves your browser tab.',
      },
      {
        tag: 'STEP 2 · INSTANT',
        title: 'See What Actually Happened',
        desc: 'Spot your top spending spikes, little daily taps, and sneaky subscriptions right away.',
      },
      {
        tag: 'STEP 3 · OPTIONAL',
        title: 'Keep It Forever for $0',
        desc: 'Copy our pre-written prompt into Claude Code or Cursor and let the AI set up your free private cloud in 3 mins.',
      },
    ],
  },
};

export const LAZY_MODE_PROMPTS = [
  {
    id: 'cloudflare',
    label: 'Cloudflare Pages + KV',
    badge: '$0 · Edge',
    humanStep: 'Sign up at Cloudflare + run `npx wrangler login` (~60s)',
    prompt: `Deploy FundTrack from this repository to Cloudflare Pages + Workers KV (100% card-free, no Zero Trust checkout needed).

1. Check if \`CLOUDFLARE_API_TOKEN\` and \`CLOUDFLARE_ACCOUNT_ID\` are set, or run \`npx wrangler whoami\` (if not logged in, prompt me to run \`npx wrangler login\`).
2. Build the frontend (\`cd frontend && npm ci && npm run build\`) and stage a clean deploy directory containing \`frontend/dist/*\` plus \`cloud/cloudflare/functions/\` at the root.
3. Create a Workers KV namespace named \`FUNDTRACK_DATA\` (if it doesn't exist) and note its Namespace ID.
4. Create the Cloudflare Pages project (\`npx wrangler pages project create fundtrack --production-branch main --force\`).
5. Generate a strong random \`FUNDTRACK_API_TOKEN\`, configure Production env vars (\`VITE_DEMO_MODE=false\`, \`VITE_API_URL=/api/analytics-data\`, \`FUNDTRACK_API_TOKEN\`), and bind \`FUNDTRACK_KV\` -> \`FUNDTRACK_DATA\`.
6. Deploy from the staged directory (\`npx wrangler pages deploy . --project-name fundtrack --branch main\`) and verify \`/api/health\` (200) and \`/api/analytics-data\` (401 without token, 200 with Bearer token).
7. NEVER commit any tokens or secrets to Git. Print the live \`*.pages.dev\` URL and \`FUNDTRACK_API_TOKEN\` once at the end.`,
  },
  {
    id: 'vercel',
    label: 'Vercel + Turso',
    badge: '$0 · SQLite',
    humanStep: 'Sign up at Turso & Vercel + run CLI login (~60s)',
    prompt: `Deploy FundTrack from this repository to Vercel Hobby + Turso (100% card-free).

1. Ask me for \`TURSO_DATABASE_URL\` and \`TURSO_AUTH_TOKEN\` (or run \`turso db create fundtrack\` + \`turso db tokens create fundtrack\` if \`turso\` CLI is logged in), and verify \`npx vercel whoami\`.
2. Initialize the \`fundtrack_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)\` table in Turso.
3. Build the frontend (\`cd frontend && npm ci && npm run build\`), stage a clean deploy directory with \`frontend/dist\`, \`cloud/vercel/vercel.json\`, \`cloud/vercel/package.json\`, and \`cloud/vercel/api/\`.
4. Generate a strong random \`FUNDTRACK_API_TOKEN\`, link the Vercel project, and set Production env vars (\`VITE_DEMO_MODE=false\`, \`TURSO_DATABASE_URL\`, \`TURSO_AUTH_TOKEN\`, \`FUNDTRACK_API_TOKEN\`).
5. Run \`npx vercel deploy --prod --yes\` and verify \`/api/analytics-data\` returns HTTP 401 without token and HTTP 200 with Bearer token.
6. NEVER commit any tokens or secrets to Git. Print the live \`*.vercel.app\` URL and \`FUNDTRACK_API_TOKEN\` once at the end.`,
  },
  {
    id: 'docker',
    label: 'Docker + Tailscale',
    badge: '$0 · Sovereign',
    humanStep: 'Start Docker Desktop & sign into Tailscale',
    prompt: `Boot FundTrack locally with Docker Compose and expose it privately over HTTPS via Tailscale Serve.

1. Verify \`docker info\` and \`tailscale status\` are both running (if either is stopped, tell me to start it first).
2. If \`.env\` does not exist, copy \`.env.example\` to \`.env\` (never overwrite an existing \`.env\` or commit it).
3. Run \`docker compose up -d --build\` and verify \`http://localhost:8080\` responds cleanly.
4. Run \`tailscale serve --bg 8080\` and print my private \`https://<machine>.<tailnet>.ts.net\` URL.`,
  },
];

export function buildMcpConfigJson({
  client = 'claude-stdio',
  privacyMode = 'privacy_first',
  repoPath = '/path/to/fundtrack',
  remoteUrl = 'https://fundtrack.example.com/mcp',
} = {}) {
  const safeMode = privacyMode === 'forensic' ? 'forensic' : 'privacy_first';
  const cleanRepo = String(repoPath || '/path/to/fundtrack').replace(/\/+$/, '');
  const cleanUrl = String(remoteUrl || 'https://fundtrack.example.com/mcp').trim();

  if (client === 'remote-http') {
    return JSON.stringify(
      {
        mcpServers: {
          fundtrack: {
            transport: 'streamable-http',
            url: cleanUrl,
            headers: {
              Authorization: 'Bearer YOUR_FUNDTRACK_API_TOKEN',
            },
            privacyMode: safeMode,
          },
        },
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      mcpServers: {
        fundtrack: {
          command: 'python3',
          args: [
            '-m',
            'mcp_server.server',
            '--transport',
            'stdio',
            '--privacy-mode',
            safeMode,
          ],
          cwd: cleanRepo,
          env: {
            FUNDTRACK_DATA_DIR: `${cleanRepo}/data/parsed_payloads`,
            FUNDTRACK_SORTER_DIR: `${cleanRepo}/data/sorter`,
            FUNDTRACK_MCP_PRIVACY_MODE: safeMode,
          },
        },
      },
    },
    null,
    2
  );
}
