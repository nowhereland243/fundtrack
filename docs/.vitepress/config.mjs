import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'FundTrack Docs',
  description: 'Local-first financial forensics, $0 cloud sync, and AI MCP documentation.',
  base: '/fundtrack/docs/',
  outDir: '../frontend/dist/docs',
  appearance: 'force-dark',
  cleanUrls: true,
  srcExclude: ['research/**'],

  head: [
    ['meta', { name: 'theme-color', content: '#08120A' }],
  ],

  themeConfig: {
    siteTitle: 'FUNDTRACK DOCS',
    search: {
      provider: 'local',
    },
    nav: [
      { text: 'Home', link: 'https://nowhereland243.github.io/fundtrack/' },
      { text: 'Live Demo', link: 'https://nowhereland243.github.io/fundtrack/?view=app&tab=pulse' },
      { text: 'Remote Access', link: '/remote-access' },
      { text: 'MCP Tools', link: '/reference/mcp-tools' },
      { text: 'GitHub', link: 'https://github.com/nowhereland243/fundtrack' },
    ],
    sidebar: [
      {
        text: 'Introduction',
        items: [
          { text: 'Overview', link: '/' },
          { text: 'Getting Started', link: '/getting-started' },
          { text: '6-Page Story Guide', link: '/story-guide' },
        ],
      },
      {
        text: 'Remote Access & Sync',
        items: [
          { text: 'Remote Access & $0 Cloud', link: '/remote-access' },
          { text: 'Bank Connections', link: '/bank-sync' },
          { text: 'Free Cloud Walkthrough', link: '/DEPLOY_FREE_CLOUD' },
        ],
      },
      {
        text: 'AI & Security',
        items: [
          { text: 'AI & MCP Server', link: '/ai-mcp' },
          { text: 'DuckDB Engine & CLI', link: '/duckdb-cli' },
          { text: 'Desktop App (Tauri 2)', link: '/desktop-app' },
          { text: 'Modules & Plugin SDK', link: '/plugins' },
          { text: 'Security & Privacy', link: '/security' },
        ],
      },
      {
        text: 'Auto-Generated Reference',
        items: [
          { text: 'MCP Tools Reference', link: '/reference/mcp-tools' },
          { text: 'Environment Config', link: '/reference/configuration' },
          { text: 'Bank Sync Matrix', link: '/reference/bank-sync' },
          { text: 'Changelog', link: '/changelog' },
        ],
      },
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/nowhereland243/fundtrack' },
    ],
    footer: {
      message: 'Local-First Financial Intelligence &bull; MIT License',
      copyright: 'FundTrack Open Source',
    },
  },
});
