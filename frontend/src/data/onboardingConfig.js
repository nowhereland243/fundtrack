/**
 * Configuration & Copy-Ready Snippets for FundTrack Landing & Setup Wizard
 */

export const GITHUB_REPO_URL = 'https://github.com/nowhereland243/fundtrack';
export const DEPLOY_GUIDE_URL = `${GITHUB_REPO_URL}/blob/main/docs/DEPLOY_FREE_CLOUD.md`;
export const MCP_GUIDE_URL = `${GITHUB_REPO_URL}/blob/main/mcp_server/README.md`;
export const SECURITY_URL = `${GITHUB_REPO_URL}/blob/main/SECURITY.md`;

export const HERO_COMMAND_TABS = [
  {
    id: 'docker',
    label: 'Docker',
    badge: '< 2 min · Local',
    command:
      'git clone https://github.com/nowhereland243/fundtrack.git && cd fundtrack && cp .env.example .env && docker compose up --build',
    caption: 'Boots the React SPA, Python analytics API, and persistent local volume at localhost:8080.',
    docsUrl: `${GITHUB_REPO_URL}#option-b-docker-compose-full-stack-in--2-minutes`,
  },
  {
    id: 'cloud',
    label: 'Free Cloud ($0)',
    badge: 'No Credit Card',
    command: 'npx wrangler pages deploy frontend/dist --project-name fundtrack',
    caption: 'Deploy to Cloudflare Pages + KV or Vercel + Turso for $0/month with Bearer API protection.',
    docsUrl: DEPLOY_GUIDE_URL,
  },
  {
    id: 'mcp',
    label: 'Claude & GPT MCP',
    badge: 'Privacy-First',
    command: 'python3 -m mcp_server.server --transport stdio --privacy-mode privacy_first',
    caption: 'Exposes 6 deterministic financial tools to Claude Desktop, Claude.ai, and ChatGPT MCP.',
    docsUrl: MCP_GUIDE_URL,
  },
  {
    id: 'csv',
    label: 'Local CSV',
    badge: '$0 · Air-Gapped',
    command: 'python3 ingestion/onboard.py && python3 ingestion/sync_pipeline.py',
    caption: 'Ingest Chase, Amex, BoA, or generic CSVs offline — or drop a CSV right in your browser above.',
    docsUrl: `${GITHUB_REPO_URL}#3-path-bank-onboarding-comparison`,
  },
];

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
