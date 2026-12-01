import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_COMMAND_TABS,
  CORE_PILLARS,
  ENRICHMENT_SAMPLES,
  BANK_CONNECTIONS,
  BEGINNER_START_GUIDES,
  SAFETY_CERTIFICATIONS,
  LAZY_MODE_PROMPTS,
  SETUP_PATHS,
  LANDING_COPY,
  buildMcpConfigJson,
} from '../src/data/onboardingConfig.js';

test('HERO_COMMAND_TABS contains all 5 deployment/usage tabs with pro and eli5 captions', () => {
  const ids = HERO_COMMAND_TABS.map((t) => t.id);
  assert.deepEqual(ids, ['docker', 'cloud', 'mcp', 'cli', 'csv']);
  HERO_COMMAND_TABS.forEach((tab) => {
    assert.ok(tab.command.length > 10);
    assert.ok(tab.label.length > 0);
    assert.ok(tab.captionEli5.length > 10);
  });
});

test('CORE_PILLARS preserves exact #1-#8 priority order leading with multi-card tracking', () => {
  assert.deepEqual(
    CORE_PILLARS.map((p) => p.id),
    ['multicard', 'security', 'automation', 'cloud247', 'free', 'mobile', 'design', 'ai']
  );
  CORE_PILLARS.forEach((p) => {
    assert.ok(p.pro.title.length > 0 && p.pro.desc.length > 0);
    assert.ok(p.eli5.title.length > 0 && p.eli5.desc.length > 0);
  });
});

test('BANK_CONNECTIONS lists Plaid, SimpleFIN, Enable Banking, Synci, Lunch Flow, and Local CSV with region filtering', () => {
  assert.deepEqual(
    BANK_CONNECTIONS.map((c) => c.id),
    ['plaid', 'simplefin', 'enablebanking', 'synci', 'lunchflow', 'csv']
  );
  const usCards = BANK_CONNECTIONS.filter((c) => c.regions.includes('us'));
  const euCards = BANK_CONNECTIONS.filter((c) => c.regions.includes('eu'));
  assert.equal(usCards.length, 4);
  assert.equal(euCards.length, 4);
  BANK_CONNECTIONS.forEach((conn) => {
    assert.ok(conn.priceBadge.length > 0);
    assert.ok(Array.isArray(conn.highlights) && conn.highlights.length >= 3);
    assert.ok(conn.proDesc.length > 0 && conn.eli5Desc.length > 0);
    if (conn.id !== 'csv') {
      assert.ok(conn.pricingUrl && conn.pricingUrl.startsWith('https://'));
    }
  });
  const simplefin = BANK_CONNECTIONS.find((c) => c.id === 'simplefin');
  assert.ok(simplefin.priceBadge.includes('/ mo'));
});

test('BEGINNER_START_GUIDES provides cloud and laptop checklists and finish steps', () => {
  ['cloud', 'laptop'].forEach((track) => {
    const guide = BEGINNER_START_GUIDES[track];
    assert.ok(guide && Array.isArray(guide.checklist) && guide.checklist.length >= 3);
    assert.ok(Array.isArray(guide.finishSteps) && guide.finishSteps.length === 3);
  });
});

test('ENRICHMENT_SAMPLES lists 3 valid raw-to-structured examples', () => {
  assert.equal(ENRICHMENT_SAMPLES.length, 3);
  ENRICHMENT_SAMPLES.forEach((s) => {
    assert.ok(s.raw && s.merchant && s.category && s.card && s.amount);
  });
});

test('SAFETY_CERTIFICATIONS lists all 6 verifiable safety/security badges', () => {
  assert.equal(SAFETY_CERTIFICATIONS.length, 6);
  SAFETY_CERTIFICATIONS.forEach((cert) => {
    assert.ok(cert.title.length > 0 && cert.metric.length > 0 && cert.href.startsWith('https://'));
  });
});

test('SETUP_PATHS leads with automated cloud and docker before sandbox', () => {
  assert.deepEqual(
    SETUP_PATHS.map((p) => p.id),
    ['cloud', 'docker', 'sandbox']
  );
  SETUP_PATHS.forEach((p) => {
    assert.ok(p.estimatedTime.length > 0);
    assert.ok(Array.isArray(p.needs) && p.needs.length >= 2);
    assert.equal(typeof p.recommended, 'boolean');
    assert.ok(p.proTitle.length > 0 && p.eli5Title.length > 0);
  });
  assert.equal(SETUP_PATHS.filter((p) => p.recommended).length, 2);
});

test('LANDING_COPY has complete pro and eli5 dictionaries with zero awkward phrasing', () => {
  ['pro', 'eli5'].forEach((tone) => {
    const c = LANDING_COPY[tone];
    assert.ok(c.heroTitleLead.length > 0);
    assert.ok(c.heroTitleHighlight.length > 0);
    assert.equal(c.onboardingSteps.length, 3);
    const serialized = JSON.stringify(c).toLowerCase();
    assert.ok(!serialized.includes('luxury'));
    assert.ok(!serialized.includes('gen-z'));
    assert.ok(!serialized.includes('fake money'));
    assert.ok(!serialized.includes('nice bonus'));
    assert.ok(!serialized.includes('spade'));
  });
  assert.ok(LANDING_COPY.pro.heroSubtitle.includes('structured, verified records'));
  assert.ok(LANDING_COPY.eli5.heroTitleHighlight.includes('selling your soul for'));
});

test('LAZY_MODE_PROMPTS covers cloudflare, vercel, and docker', () => {
  const ids = LAZY_MODE_PROMPTS.map((p) => p.id);
  assert.deepEqual(ids, ['cloudflare', 'vercel', 'docker']);
});

test('buildMcpConfigJson outputs valid JSON for stdio and remote-http modes', () => {
  const stdioRaw = buildMcpConfigJson({
    client: 'claude-stdio',
    privacyMode: 'privacy_first',
    repoPath: '/Users/demo/fundtrack/',
  });
  const stdioParsed = JSON.parse(stdioRaw);
  assert.equal(stdioParsed.mcpServers.fundtrack.command, 'python3');
  assert.equal(stdioParsed.mcpServers.fundtrack.cwd, '/Users/demo/fundtrack');
  assert.equal(stdioParsed.mcpServers.fundtrack.env.FUNDTRACK_MCP_PRIVACY_MODE, 'privacy_first');

  const httpRaw = buildMcpConfigJson({
    client: 'remote-http',
    privacyMode: 'forensic',
    remoteUrl: 'https://finance.example.com/mcp',
  });
  const httpParsed = JSON.parse(httpRaw);
  assert.equal(httpParsed.mcpServers.fundtrack.transport, 'streamable-http');
  assert.equal(httpParsed.mcpServers.fundtrack.url, 'https://finance.example.com/mcp');
  assert.equal(httpParsed.mcpServers.fundtrack.privacyMode, 'forensic');
});
