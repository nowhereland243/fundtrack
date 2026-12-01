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
    if (saved === 'eli5' || saved === 'genz') return 'eli5';
    if (saved === 'pro') return 'pro';
  } catch {
    // Ignore storage errors in restricted environments
  }
  return 'pro';
}

export function saveCopyTone(tone) {
  const valid = tone === 'eli5' || tone === 'genz' ? 'eli5' : 'pro';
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
    captionEli5: 'One copy-paste command that parks your entire money tracker on your own laptop at localhost:8080.',
    docsUrl: `${GITHUB_REPO_URL}#option-b-docker-compose-full-stack-in--2-minutes`,
  },
  {
    id: 'cloud',
    label: 'Free Cloud ($0)',
    badge: '~3 min · No Card',
    command: 'npx wrangler pages deploy frontend/dist --project-name fundtrack',
    caption: 'Deploy to Cloudflare Pages + KV or Vercel + Turso for $0/month with Bearer API protection.',
    captionEli5: 'Puts your private dashboard on your own $0/month cloud (no credit card) so it runs 24/7.',
    docsUrl: DEPLOY_GUIDE_URL,
  },
  {
    id: 'mcp',
    label: 'Claude & GPT MCP',
    badge: '13 Tools · Safe SQL',
    command: 'python3 -m mcp_server.server --transport stdio --privacy-mode privacy_first',
    caption: '13 deterministic MCP tools + safe DuckDB SQL over redacted views — zero LLM math hallucination.',
    captionEli5: 'Supercharges Claude or ChatGPT with 13 exact-math tools and safe SQL — zero AI counting mistakes.',
    docsUrl: MCP_GUIDE_URL,
  },
  {
    id: 'cli',
    label: 'fundtrack CLI',
    badge: 'DuckDB · Local',
    command: 'pip install -e ".[all]" && fundtrack status && fundtrack snapshot',
    caption: 'Run DuckDB/SQLite queries, print FundTrack_Snapshot.md, inspect open alerts, and audit AI SQL calls.',
    captionEli5: 'One local command for instant snapshots, bill alerts, and super-fast DuckDB spending queries.',
    docsUrl: `${GITHUB_REPO_URL}/blob/main/docs/duckdb-cli.md`,
  },
  {
    id: 'csv',
    label: 'Local CSV',
    badge: '~10 sec · Offline',
    command: 'python3 ingestion/onboard.py && python3 ingestion/sync_pipeline.py',
    caption: 'Ingest Chase, Amex, BoA, or generic CSVs offline — or drop a CSV in-browser with IndexedDB persistence.',
    captionEli5: 'Export a CSV from your bank and drop it right here (saved locally in IndexedDB). Zero servers, 100% yours.',
    docsUrl: `${GITHUB_REPO_URL}#3-path-bank-onboarding-comparison`,
  },
];

export const PLATFORM_HIGHLIGHTS = [
  {
    id: 'ai-inbox',
    badge: 'Zero-API-Key',
    titlePro: 'AI Inbox & Math Referee',
    titleEli5: 'AI Paste-Back & Fact Checker',
    descPro:
      'Paste fundtrack-patch or fundtrack-claims blocks from Claude or ChatGPT to apply verified category rules, track Watch Next Bill alerts, and audit AI math against your real ledger.',
    descEli5:
      'No API key needed. Copy a reply from Claude or ChatGPT, paste it into AI Inbox, and FundTrack double-checks every dollar before saving your updates.',
  },
  {
    id: 'duckdb-cli',
    badge: 'Embedded Analytics',
    titlePro: 'DuckDB Engine & Unified CLI',
    titleEli5: 'Fast Local Database & CLI',
    descPro:
      'Every build dual-writes into fundtrack.duckdb (with stdlib sqlite3 fallback), redacted SQL views, append-only agent_audit.jsonl, and the fundtrack CLI.',
    descEli5:
      'Your spending builds a fast local DuckDB database automatically, with a clean command-line tool for instant snapshots, alerts, and safe SQL.',
  },
  {
    id: 'desktop-pwa',
    badge: 'Native + Mobile',
    titlePro: 'Tauri 2 Desktop & PWA Shell',
    titleEli5: 'Desktop App & Phone Install',
    descPro:
      'Wrap the React UI in a lightweight Tauri 2 native shell (macOS, Windows, Linux) or install the responsive PWA straight from your browser.',
    descEli5:
      'Run FundTrack as a real native desktop app on Mac, Windows, or Linux — or add it to your phone home screen as a fast PWA.',
  },
  {
    id: 'plugin-sdk',
    badge: 'Read-Only Sandbox',
    titlePro: 'Open Plugin SDK (@fundtrack/plugin-sdk)',
    titleEli5: 'Safe Read-Only Plugins',
    descPro:
      'Extend Habits and Future with manifest-validated plugins (built-in Travel Footprint and Tax-Deductible Tracker) that never mutate your ledger.',
    descEli5:
      'Turn on built-in extras like Travel Footprint or Tax-Deductible Tracker — or build your own in a safe read-only sandbox.',
  },
];

export const CORE_PILLARS = [
  {
    rank: '01',
    id: 'multicard',
    pro: {
      badge: '#1 Why We Built This',
      title: 'Track 5, 10, or 20+ Cards Together',
      desc: 'Bank apps only show their own cards. FundTrack unifies Chase, Amex, Citi, Bilt, Capital One, Apple Card, and corporate cards into one ledger with 1-click card filtering and dynamic virtual wallet cards.',
    },
    eli5: {
      badge: '#1 The Whole Point',
      title: 'All Your Credit Cards on One Platform — Visibility Into Your Entire Spending',
      desc: 'Juggling Chase, Amex, Bilt, and store cards? No single bank app can show your real total spend. FundTrack merges every card automatically and lets you slice by 1 card or all 20 in one tap.',
    },
  },
  {
    rank: '02',
    id: 'security',
    pro: {
      badge: '#2 Data Sovereignty',
      title: '100% Data Sovereignty & Zero Telemetry',
      desc: 'Your ledger lives as portable JSON on your device or your own private cloud. Fail-closed Bearer auth, strict CSP headers, CodeQL SAST, and OpenSSF 5.7 — zero SaaS lock-in.',
    },
    eli5: {
      badge: '#2 Nobody Touches Your Stuff',
      title: '100% Yours. Zero Creepy Spying.',
      desc: 'Other apps sell your burrito history to advertisers. Here, your data stays on your own browser, laptop, or private cloud. We literally cannot see it even if we tried.',
    },
  },
  {
    rank: '03',
    id: 'automation',
    pro: {
      badge: '#3 Automated Pipeline',
      title: 'Set Once, Automated Forever',
      desc: 'Connect Plaid, SimpleFIN, Enable Banking, Lunch Flow, or local CSV once. Daily sync, transfer exclusion, deduplication, and rule-based + optional AI categorization run automatically.',
    },
    eli5: {
      badge: '#3 Lazy Mode Approved',
      title: 'Set It Once. Never Touch a Spreadsheet Again.',
      desc: 'Hook it up one time and forget about it. It grabs new transactions, hides boring credit-card autopays, and sorts your groceries from your late-night tacos automatically.',
    },
  },
  {
    rank: '04',
    id: 'cloud247',
    pro: {
      badge: '#4 Always-On Private Cloud',
      title: 'Easy Deploy & Your Own 24/7 Cloud',
      desc: 'Boot in ~2–3 minutes on Cloudflare Pages + KV, Vercel + Turso, or Docker + Tailscale. Always-on 24/7 private access that never sleeps.',
    },
    eli5: {
      badge: '#4 Open 24/7 Like a Waffle House',
      title: 'Your Own Private Cloud That Never Sleeps',
      desc: 'Takes ~3 minutes to put on your own free cloud (or paste our prompt into an AI agent to do it for you). Check your money at 3 AM from anywhere — zero sleep-mode delays.',
    },
  },
  {
    rank: '05',
    id: 'free',
    pro: {
      badge: '#5 Free & Accessible',
      title: 'Built for Everyone · 100% Free ($0)',
      desc: 'Zero coding required. MIT-licensed open source with $0/month cloud tiers and 10 free Plaid OAuth links — no credit card and no surprise paywalls.',
    },
    eli5: {
      badge: '#5 Actually Free ($0)',
      title: 'Zero Coding Needed. Zero Paywalls.',
      desc: 'Not a programmer? No problem. No "7-day free trial then $15/mo" traps — it is $0 forever, even without a credit card.',
    },
  },
  {
    rank: '06',
    id: 'mobile',
    pro: {
      badge: '#6 Mobile-Ready',
      title: 'Access Anywhere on Any Phone',
      desc: 'Responsive dark UI built for mobile browsers on the go, complete with a 1-tap Hide $ privacy toggle for public spaces.',
    },
    eli5: {
      badge: '#6 Phone-Friendly',
      title: 'Check It on Your Phone (With a Panic-Hide Button)',
      desc: 'Works cleanly on iPhone and Android browsers. Standing in line at Target? One tap hides all dollar amounts so nobody peeking over your shoulder sees your balance.',
    },
  },
  {
    rank: '07',
    id: 'design',
    pro: {
      badge: '#7 Modern Craft',
      title: 'Modern Design That Feels Calm',
      desc: '4 modern dark palettes and 6 focused chapters replace cluttered 1990s accounting tables.',
    },
    eli5: {
      badge: '#7 Clean & Calm',
      title: 'Clean Enough That You Will Actually Open It',
      desc: '4 clean dark themes and 6 calm screens instead of depressing beige spreadsheets that feel like doing your taxes.',
    },
  },
  {
    rank: '08',
    id: 'ai',
    pro: {
      badge: '#8 BYO-API AI Agents',
      title: 'AI Agents With Your Own API Key (Any Provider)',
      desc: 'Bring your own API key (Gemini, Claude, OpenAI, or any LLM) for autonomous merchant classification, cached rules, and MCP co-pilot workflows that complement Claude & ChatGPT Finance — zero vendor lock-in.',
    },
    eli5: {
      badge: '#8 Your AI, Your Key',
      title: 'Built-In AI Agents (Pick Any Model You Want)',
      desc: 'Plug in whichever AI API key you already have (Gemini, Claude, or OpenAI). FundTrack cleans the messy numbers first so your AI agents actually give smart, accurate answers.',
    },
  },
];

export const ENRICHMENT_SAMPLES = [
  {
    id: 'coffee',
    raw: 'SQ *BLUE BOTTLE SOHO NYC 10012',
    merchant: 'Blue Bottle Coffee',
    category: 'Takeouts',
    card: 'Chase Sapphire',
    tag: 'Maslow L3 · Little Tap (<$25)',
    amount: '$7.50',
  },
  {
    id: 'museum',
    raw: 'MET MUSEUM PATRON 800-555-0199 NY',
    merchant: 'Metropolitan Museum Membership',
    category: 'Philanthropy (Tax-Deductible)',
    card: 'Amex Gold',
    tag: 'Maslow L5 · Growth & Giving',
    amount: '$220.00',
  },
  {
    id: 'ai',
    raw: 'OPENAI *CHATGPT SUBSCR SAN FRANCISCO',
    merchant: 'OpenAI ChatGPT Plus',
    category: 'AI + Tech',
    card: 'Bilt Mastercard',
    tag: 'Recurring · Verified Monthly',
    amount: '$20.00',
  },
];

export const BANK_CONNECTIONS = [
  {
    id: 'plaid',
    name: 'Plaid',
    regions: ['us'],
    priceBadge: '$0 · Free up to 10 Links',
    tag: 'Best for ≤10 Cards',
    pricingUrl: 'https://plaid.com/pricing/',
    pricingLabel: 'Plaid Pay-as-you-go pricing',
    proDesc:
      'Best choice under 10 cards. Free Trial includes up to 10 live OAuth bank logins (US & Canada) with zero stored passwords. Past 10 links switches to Pay-as-you-go.',
    eli5Desc:
      'Best if you have 10 cards or fewer. Free up to 10 bank logins with official OAuth (never share your password). Over 10 logins switches to Pay-as-you-go.',
    highlights: [
      'Free up to 10 live OAuth bank links (US/CA)',
      'Pay-as-you-go per login past 10 (no minimum)',
      '12,000+ US & Canadian banks · Daily auto-sync',
    ],
  },
  {
    id: 'simplefin',
    name: 'SimpleFIN Bridge',
    regions: ['us'],
    priceBadge: '~$1.25 / mo ($15/yr) · Up to 25 Banks',
    tag: 'Best for 10+ Cards',
    pricingUrl: 'https://beta-bridge.simplefin.org/',
    pricingLabel: 'SimpleFIN Bridge ($1.50/mo or $15/yr)',
    proDesc:
      'Best for 10–25+ US & Canadian cards. Flat $1.50/mo or $15/yr covers up to 25 bank institutions with zero-maintenance daily sync — no developer approval needed.',
    eli5Desc:
      'Best if you carry 10+ US or Canadian cards. Flat $1.50/mo (or $15/yr) covers up to 25 banks — just paste one token and it syncs every morning.',
    highlights: [
      'Up to 25 US/CA bank institutions (10–50+ cards)',
      'Flat $1.50/mo or $15/yr · No developer approval',
      'Zero-maintenance daily auto-sync · 1-token setup',
    ],
  },
  {
    id: 'enablebanking',
    name: 'Enable Banking',
    regions: ['eu'],
    priceBadge: '$0 Personal · 2,500+ EU/UK Banks',
    tag: 'Best for EU / UK (Free)',
    pricingUrl: 'https://enablebanking.com/',
    pricingLabel: 'Enable Banking PSD2 docs',
    proDesc:
      'Official EU/UK PSD2 Open Banking adapter replacing the deprecated GoCardless free tier. Uses RS256 JWT + 90-day OAuth consent across 2,500+ banks — free for personal use.',
    eli5Desc:
      'Free official bank connector for Europe & UK (2,500+ banks), replacing GoCardless. Connect your own European cards safely with PSD2 OAuth and daily sync.',
    highlights: [
      'Free personal access across 2,500+ EU & UK banks',
      'Replaces deprecated GoCardless/Nordigen free tier',
      'RS256 JWT + 90-day PSD2 OAuth consent',
    ],
  },
  {
    id: 'synci',
    name: 'Synci',
    regions: ['eu'],
    priceBadge: '€4.99 / mo · SimpleFIN Protocol',
    tag: 'Hands-Off EU / NZ',
    pricingUrl: 'https://synci.io/',
    pricingLabel: 'Synci EU/NZ plans',
    proDesc:
      'Zero-setup European & New Zealand SimpleFIN-protocol bridge. Paste one Synci Access URL into FundTrack — works out of the box with no developer app setup.',
    eli5Desc:
      'The easiest plug-and-play option for Europe & New Zealand if you do not want to set up developer keys — just paste one token and it syncs daily.',
    highlights: [
      'Native SimpleFIN protocol for EU & NZ banks',
      'Zero developer app setup · 1-token paste',
      '14-day free trial · Daily auto-sync',
    ],
  },
  {
    id: 'lunchflow',
    name: 'Lunch Flow',
    regions: ['us', 'eu'],
    priceBadge: '7-Day Free Trial · 40+ Countries',
    tag: 'Global · 25,000+ Banks',
    pricingUrl: 'https://lunchflow.app',
    pricingLabel: 'Lunch Flow REST API & plans',
    proDesc:
      'Global multi-aggregator bank sync covering 25,000+ banks and brokerages across 40+ countries. Generate one REST API key (`x-api-key`) and pull normalized transactions across US, EU, UK, and international accounts.',
    eli5Desc:
      'Works almost anywhere in the world (25,000+ banks across 40+ countries). Turn on the REST API destination in Lunch Flow, paste one key into FundTrack, and sync every account automatically.',
    highlights: [
      '25,000+ banks across 40+ countries (US/CA/EU/UK/Global)',
      'Single x-api-key REST API setup · Normalized schema',
      '7-day free trial · Pools MX, GoCardless, Finicity & SnapTrade',
    ],
  },
  {
    id: 'csv',
    name: 'Local CSV Drop',
    regions: ['us', 'eu'],
    priceBadge: '$0 Forever · Any Country',
    tag: 'Global / History / Offline',
    proDesc:
      'Works for Asia, LatAm, and niche store cards that API aggregators miss — plus 2–10+ year historical backfills and 100% air-gapped privacy with zero third-party aggregators.',
    eli5Desc:
      'Works for Asian/global/store cards that APIs miss, importing years of old statements at once, or staying 100% offline with zero third-party bank connections.',
    highlights: [
      'Asia, LatAm & niche cards not on US/EU APIs',
      'Backfill 2–10+ years of past statements instantly',
      '100% offline / zero third-party bank aggregator',
    ],
  },
];

export const SAFETY_CERTIFICATIONS = [
  {
    id: 'openssf',
    title: 'OpenSSF Scorecard',
    metric: '5.7 / 10',
    subtitle: 'Automated Supply-Chain Audit',
    href: 'https://scorecard.dev/viewer/?uri=github.com/nowhereland243/fundtrack',
  },
  {
    id: 'codeql',
    title: 'GitHub CodeQL SAST',
    metric: 'Clean',
    subtitle: 'Python & JavaScript Static Analysis',
    href: `${GITHUB_REPO_URL}/actions/workflows/codeql.yml`,
  },
  {
    id: 'ci',
    title: 'GitHub Actions CI',
    metric: 'Passing',
    subtitle: '50+ Unit, Security & Zero-PII Checks',
    href: `${GITHUB_REPO_URL}/actions/workflows/ci.yml`,
  },
  {
    id: 'owasp',
    title: 'OWASP Hardened',
    metric: 'Audited',
    subtitle: 'Web / API / LLM Red-Team Verified',
    href: SECURITY_URL,
  },
  {
    id: 'csp',
    title: 'Strict CSP & Zero Telemetry',
    metric: 'Locked',
    subtitle: 'Fail-Closed Auth · Zero Tracking',
    href: SECURITY_URL,
  },
  {
    id: 'mit',
    title: 'MIT Open Source',
    metric: '100% Open',
    subtitle: 'Fully Auditable Codebase',
    href: `${GITHUB_REPO_URL}/blob/main/LICENSE`,
  },
];

export const SETUP_PATHS = [
  {
    id: 'cloud',
    recommended: true,
    estimatedTime: '~3 minutes',
    cost: '$0/mo · No card',
    proTitle: 'Free Private Cloud (Auto-Sync)',
    eli5Title: 'Your Own 24/7 Free Cloud',
    proDesc: 'Deploy to Cloudflare Pages + KV or Vercel + Turso with fail-closed Bearer auth + automated Plaid/SimpleFIN daily sync.',
    eli5Desc: 'Put your own private money app online for $0/month (no credit card). Or copy our AI prompt and let Claude/Cursor deploy it.',
    needs: [
      'Free GitHub account + Cloudflare or Vercel account',
      'Plaid (10 free OAuth links) or SimpleFIN (~$1.25/mo)',
      'Optional: Any AI API key (Gemini/Claude/OpenAI) for AI agents',
    ],
  },
  {
    id: 'docker',
    recommended: true,
    estimatedTime: '~2 minutes',
    cost: '$0 · On your device',
    proTitle: 'Local Docker + Tailscale',
    eli5Title: 'Run on Your Own Laptop',
    proDesc: 'Full React SPA + Python ETL + automated daily bank sync on your Mac/Linux host or home server with Tailscale HTTPS.',
    eli5Desc: 'Keep 100% of your files on your own Mac or home PC. Add free Tailscale so you can check it from your phone anywhere.',
    needs: [
      'Docker Desktop + Git installed',
      'Plaid (10 free links) or SimpleFIN (~$1.25/mo) for auto-sync',
      'Optional: Tailscale (free) for private phone access',
    ],
  },
  {
    id: 'sandbox',
    recommended: false,
    estimatedTime: '~5 seconds',
    cost: '$0 · Zero real data',
    proTitle: 'Interactive Statement Sandbox',
    eli5Title: 'Test With a Fake Statement PDF',
    proDesc: 'Generate a realistic synthetic bank statement PDF in 1 click and drag-and-drop it in-browser — zero real bank data needed.',
    eli5Desc: 'Do not want to share real data while testing? Generate a fake Chase statement PDF in 1 click and drag it in.',
    needs: [
      'Zero real bank files or credentials required',
      'Runs 100% in-browser (optional offline CSV also supported)',
    ],
  },
];

export const LANDING_COPY = {
  pro: {
    eyebrow: 'Track 5, 10, or 20+ Cards · BYO-API AI Agents · $0 Free Cloud · MIT',
    heroTitleLead: 'All your cards. Structured, verified, and automated.',
    heroTitleHighlight: "Your bank app just won't do.",
    heroSubtitle:
      'FundTrack takes messy transaction data across 5, 10, or 20+ cards and turns it into structured, verified records — with BYO-API AI agents (Gemini, Claude, OpenAI, or any model you choose) that help you use it everywhere it matters.',
    ctaDemo: 'Try Interactive Demo',
    ctaSecondary: 'Connect Banks & Deploy',
    csvTrialLink: 'Want to test ingestion with zero real data? Generate a synthetic statement & drag it in',
    wizardLink: 'Open Setup Wizard & AI Deploy Prompts',
    connectionsEyebrow: 'Automated Bank Connections',
    connectionsHeading: 'Connect safely via OAuth or Bridge — zero stored bank passwords',
    pillarsEyebrow: 'Ranked by What Matters Most',
    pillarsHeading: 'Every card in one place. 100% private. Fully automated.',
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
    onboardingEyebrow: 'How to Start',
    onboardingHeading: 'Start in 3 minutes — zero coding needed',
    onboardingSteps: [
      {
        tag: '01 / DEPLOY (~2–3 MIN)',
        title: 'Deploy Your Private Instance',
        desc: 'Launch on $0 Cloudflare/Vercel cloud or local Docker (or paste our Lazy Mode prompt into an AI agent).',
      },
      {
        tag: '02 / CONNECT ONCE',
        title: 'Link Banks via OAuth or Bridge',
        desc: 'Connect Plaid (10 free links), SimpleFIN (~$1.25/mo), Enable Banking (EU $0), or Lunch Flow (40+ countries) once — zero stored bank passwords.',
      },
      {
        tag: '03 / AUTOPILOT 24/7',
        title: 'Daily Sync & AI Co-Pilot',
        desc: 'Automated daily categorization, spike attribution, and Claude/ChatGPT MCP insights forever.',
      },
    ],
  },
  eli5: {
    eyebrow: 'All Your Cards Together · BYO-API AI Agents · Free Forever ($0)',
    heroTitleLead: 'All your credit cards in one place',
    heroTitleHighlight: 'to track what you are selling your soul for.',
    heroSubtitle:
      'Takes messy bank statements from every card you own and turns them into crystal-clear records — plus optional AI agents using whichever API key you pick (Gemini, Claude, or ChatGPT), 100% under your control.',
    ctaDemo: 'Try Interactive Demo',
    ctaSecondary: 'Set Up Auto-Sync ($0 Cloud)',
    csvTrialLink: 'Want to test without real data? Generate a fake bank statement PDF & drag it in',
    wizardLink: 'Help! Show me the easiest way to set this up',
    connectionsEyebrow: 'Safe Bank Connections',
    connectionsHeading: 'Hook up your banks automatically — we never see or store your passwords',
    pillarsEyebrow: 'Why This Exists (In Plain English)',
    pillarsHeading: 'All your cards together. 100% private. Runs on autopilot.',
    previewEyebrow: 'Interactive Preview',
    previewHeading: '4 Dark Themes. 6 No-Headache Screens.',
    chapters: {
      pulse: {
        headline: 'The 10-second report card on your money',
        description:
          'One simple 0–100 score, how many months your emergency cash lasts, and big friendly flags whenever you accidentally spent >=25% more than usual.',
      },
      cashflow: {
        headline: 'Watch your paycheck split into buckets',
        description:
          'A visual flow showing bills vs. fun stuff vs. savings — plus a Hide $ panic button so nobody sitting next to you can see your numbers.',
      },
      habits: {
        headline: 'Your $6 coffees & 11 PM DoorDash, busted',
        description:
          'See which days of the week drain your wallet, what all those tiny under-$25 purchases add up to in a year, and groceries vs. takeout.',
      },
      bills: {
        headline: 'Catch sneaky subscriptions & silent price hikes',
        description:
          'Finds every monthly bill automatically, yells at apps that quietly raised your price, and spots duplicate subscriptions you forgot to cancel.',
      },
      future: {
        headline: 'What skipping that impulse buy turns into',
        description:
          'Drag a few sliders and see what your saved cash grows into in 1, 5, or 10 years — even translated into hours of your life.',
      },
      receipts: {
        headline: 'Every receipt, searchable in 1 click',
        description:
          'Tag one-off vacations so they do not ruin your monthly average, fix wrong categories in one tap, and download clean spreadsheets.',
      },
    },
    onboardingEyebrow: 'How to Start',
    onboardingHeading: 'Pick one option — we walk you through every click',
    onboardingSteps: [
      {
        tag: 'STEP 1 · ~3 MIN',
        title: 'Launch Your Own Private Cloud ($0)',
        desc: 'Copy our magic prompt into Claude Code or Cursor and let the AI set up your free 24/7 cloud.',
      },
      {
        tag: 'STEP 2 · ~1 MIN',
        title: 'Link Your Banks Safely',
        desc: 'Sign into Plaid (free for 10 accounts) or SimpleFIN once — we never see or store your bank password.',
      },
      {
        tag: 'STEP 3 · FOREVER',
        title: 'Open Anytime, Zero Effort',
        desc: 'Fresh transactions, spike alerts, and Claude/ChatGPT insights wait for you every morning.',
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

export const BEGINNER_START_GUIDES = {
  cloud: {
    id: 'cloud',
    label: 'Free 24/7 Cloud',
    badge: 'Recommended · ~3 min · $0/mo',
    summary: 'Your own private website that works on your phone 24/7. No credit card required.',
    checklist: [
      {
        id: 'github',
        title: '1. Free GitHub Account',
        why: 'Holds your private copy of FundTrack so your cloud updates automatically.',
        cost: 'Free · 30 sec',
        optional: false,
        url: 'https://github.com/signup',
        urlLabel: 'Sign up free',
      },
      {
        id: 'cloudflare',
        title: '2. Free Cloudflare (or Vercel) Account',
        why: 'Runs your personal dashboard 24/7 for $0/month (no credit card needed).',
        cost: 'Free · 1 min',
        optional: false,
        url: 'https://dash.cloudflare.com/sign-up',
        urlLabel: 'Create free account',
      },
      {
        id: 'bank',
        title: '3. Pick 1 Bank Connector',
        why: 'US/CA ≤10 cards: Plaid ($0). US/CA 10+ cards: SimpleFIN ($15/yr). EU/UK: Enable Banking ($0). Global (40+ countries): Lunch Flow.',
        cost: 'Free or ~$1.25/mo',
        optional: false,
        url: 'https://plaid.com/pricing/',
        urlLabel: 'Compare connectors',
      },
      {
        id: 'ai',
        title: '4. Your AI Key (Optional)',
        why: 'Bring a Gemini, Claude, or OpenAI key if you want smart auto-tagging & AI chat.',
        cost: 'Optional · Pay-per-use',
        optional: true,
        url: 'https://aistudio.google.com/apikey',
        urlLabel: 'Get Gemini key',
      },
    ],
    finishSteps: [
      {
        num: '01',
        title: 'Open your brand-new private URL',
        desc: 'The AI will print your private `*.pages.dev` or `*.vercel.app` link and a secret password token — bookmark it.',
      },
      {
        num: '02',
        title: 'Connect your cards once (no bank passwords)',
        desc: 'Run the 1-line bank link helper or drop in a CSV. You never give FundTrack your bank username or password.',
      },
      {
        num: '03',
        title: 'Add to your iPhone / Android Home Screen',
        desc: 'Tap Share → "Add to Home Screen" in Safari or Chrome. It works just like a native mobile app.',
      },
    ],
  },
  laptop: {
    id: 'laptop',
    label: 'Run on My Laptop',
    badge: '100% Local · ~2 min · $0',
    summary: 'Everything stays on your Mac or Windows PC. Nothing ever touches a cloud server.',
    checklist: [
      {
        id: 'docker',
        title: '1. Install Docker Desktop (Free)',
        why: 'Lets you run FundTrack in 1 click without installing Python or Node manually.',
        cost: 'Free · 1 min',
        optional: false,
        url: 'https://www.docker.com/products/docker-desktop/',
        urlLabel: 'Download Docker',
      },
      {
        id: 'git',
        title: '2. Git (already on most Macs)',
        why: 'Downloads the FundTrack folder onto your computer.',
        cost: 'Free · Built-in',
        optional: false,
        url: 'https://git-scm.com/downloads',
        urlLabel: 'Check Git',
      },
      {
        id: 'bank-local',
        title: '3. Bank Connector or CSVs',
        why: 'Use Plaid ($0 ≤10 cards), SimpleFIN ($15/yr 10+ cards), Enable Banking (EU $0), Lunch Flow (40+ countries), or bank CSVs.',
        cost: 'Free or ~$1.25/mo',
        optional: false,
        url: 'https://beta-bridge.simplefin.org/',
        urlLabel: 'View SimpleFIN',
      },
    ],
    finishSteps: [
      {
        num: '01',
        title: 'Open http://localhost:8080',
        desc: 'Once Docker finishes starting (~30s), your private FundTrack dashboard opens right in your browser.',
      },
      {
        num: '02',
        title: 'Drop CSVs or run `python3 ingestion/onboard.py`',
        desc: 'The interactive wizard asks which bank connector you want and saves everything locally in `data/`.',
      },
      {
        num: '03',
        title: 'Optional: Peek from your phone with Tailscale',
        desc: 'Install free Tailscale on your laptop & phone to check your dashboard privately from anywhere.',
      },
    ],
  },
};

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
