import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_COMMAND_TABS,
  LAZY_MODE_PROMPTS,
  SETUP_PATHS,
  LANDING_COPY,
  buildMcpConfigJson,
} from '../src/data/onboardingConfig.js';

test('HERO_COMMAND_TABS contains all 4 deployment/usage tabs with pro and genz captions', () => {
  const ids = HERO_COMMAND_TABS.map((t) => t.id);
  assert.deepEqual(ids, ['docker', 'cloud', 'mcp', 'csv']);
  HERO_COMMAND_TABS.forEach((tab) => {
    assert.ok(tab.command.length > 10);
    assert.ok(tab.label.length > 0);
    assert.ok(tab.captionGenz.length > 10);
  });
});

test('SETUP_PATHS includes estimatedTime, needs, and recommended flags', () => {
  assert.equal(SETUP_PATHS.length, 3);
  SETUP_PATHS.forEach((p) => {
    assert.ok(p.estimatedTime.length > 0);
    assert.ok(Array.isArray(p.needs) && p.needs.length >= 2);
    assert.equal(typeof p.recommended, 'boolean');
    assert.ok(p.proTitle.length > 0 && p.genzTitle.length > 0);
  });
  assert.equal(SETUP_PATHS.filter((p) => p.recommended).length, 2);
});

test('LANDING_COPY has complete pro and genz dictionaries with zero luxury wording', () => {
  ['pro', 'genz'].forEach((tone) => {
    const c = LANDING_COPY[tone];
    assert.ok(c.heroTitleLead.length > 0);
    assert.ok(c.heroTitleHighlight.length > 0);
    assert.equal(c.bentoCards.length, 3);
    assert.equal(c.onboardingSteps.length, 3);
    assert.ok(!JSON.stringify(c).toLowerCase().includes('luxury'));
  });
  assert.ok(LANDING_COPY.pro.eyebrow.includes('Data Sovereignty'));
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
