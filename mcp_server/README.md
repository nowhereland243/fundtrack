# FundTrack MCP Server (`fundtrack-mcp`)

Connects FundTrack's deterministic financial analytics (`analytics_data.json`) and override reclassification engine to **Claude** (Claude Desktop, Claude Code, Claude.ai Remote MCP) and **ChatGPT** (Developer Mode / Apps SDK MCP Connectors) with **zero LLM math hallucination**.

## Installation

```bash
pip install -r mcp_server/requirements.txt
```

## Available Tools (11 Deterministic Tools)

| Tool | Purpose |
| :--- | :--- |
| `get_spending_baseline` | Deterministic spend total, monthly avg, tx count, fixed vs. discretionary split, and category totals (supports `month`, `start_month`/`end_month`, `exclude_outliers`, `exclude_life_moments`, and `accounts`). |
| `get_maslow_and_persona` | Maslow 5-level allocation shares and deterministic behavioral persona summary. |
| `get_subscriptions_and_leaks` | Recurring subscriptions matrix, monthly/annualized run-rate, and top discretionary savings levers. |
| `get_category_spikes` | Compares target/latest month against full-horizon monthly average and returns categories exceeding `threshold_pct` (default `25%`) with Top-4 merchant drivers. |
| `search_transactions` | Searches transactions with privacy enforcement (`privacy_first` masks accounts & strips notes/addresses; `forensic` returns full rows). |
| `compare_periods` | Compares two periods (`YYYY-MM` or `YYYY-MM..YYYY-MM`) with exact category deltas and Top-3 merchant drivers. |
| `get_month_pace_and_rhythm` | Computes Flex-only Month Pace burn-down, daily velocity, projected month-end spend, and weekday-vs-weekend Spending Rhythm. |
| `detect_price_hikes_and_overlaps` | Detects quiet subscription price hikes, overlapping SaaS/media clusters, and `<$25` Little Taps annualized total. |
| `get_tax_and_deductible_summary` | Summarizes potentially deductible buckets (`Philanthropy`, `Medical`, `AI + Tech`, `Professional Services`) for a given `tax_year`. |
| `simulate_cashflow_stress_test` | Deterministic income-drop stress test, fixed survival floor, emergency runway months, and 1Y/5Y/10Y compound projections. |
| `reclassify_transaction` | *(Write-gated)* Persists transaction/payee overrides (`manual_overrides.json` / `confirmed_rules.json`) and rebuilds `analytics_data.json`. |

## Built-In MCP Prompts & Experimental MCP Apps UI

- **Prompts**: `cashflow_stress_test`, `subscription_leak_audit`, `tax_philanthropy_review`, `monthly_checkin_brief`.
- **Experimental MCP Apps (`FUNDTRACK_MCP_EXPERIMENTAL_UI=true`)**: Opt-in dark-forest Concept A 6px Ice Emerald donut ring widget (`fundtrack://ui/pulse-card`). Disabled by default until host iframe handshakes are verified end-to-end.
- **Persistent OAuth State (`FUNDTRACK_MCP_OAUTH_STATE_FILE`)**: OAuth 2.1 clients and tokens persist atomically (`0o600`) to `data/sorter/mcp_oauth_state.json` by default so restarts do not drop active connections.

## Privacy Modes (`FUNDTRACK_MCP_PRIVACY_MODE`)

- **`privacy_first` (default)**: Masks `account` names to generic types (e.g., `Credit Card`, `Checking Account`), strips raw `notes`, and redacts street addresses. Recommended for cloud-hosted LLM connectors.
- **`forensic`**: Returns full transaction rows including exact `account` names and `notes`. Recommended only for trusted local analysis.

## 1. Claude Desktop / Claude Code (`stdio` Transport)

Add the following to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "fundtrack": {
      "command": "python3",
      "args": [
        "-m",
        "mcp_server.server",
        "--transport",
        "stdio",
        "--privacy-mode",
        "privacy_first"
      ],
      "cwd": "/path/to/fundtrack",
      "env": {
        "FUNDTRACK_DATA_DIR": "/path/to/fundtrack/data/parsed_payloads",
        "FUNDTRACK_SORTER_DIR": "/path/to/fundtrack/data/sorter",
        "FUNDTRACK_MCP_PRIVACY_MODE": "privacy_first"
      }
    }
  }
}
```

## 2. Claude.ai Web & ChatGPT Developer Mode (`streamable-http` + Built-In OAuth 2.1)

Web-based remote MCP connectors in **Claude.ai** and **ChatGPT** require **OAuth 2.1 + PKCE (`S256`) + Dynamic Client Registration (DCR)** rather than static Bearer tokens. FundTrack includes a zero-dependency single-user OAuth 2.1 server activated by `FUNDTRACK_MCP_PASSPHRASE`:

```bash
export FUNDTRACK_SORTER_DIR=/path/to/fundtrack/data/sorter
export FUNDTRACK_MCP_PRIVACY_MODE=privacy_first
export FUNDTRACK_MCP_TRANSPORT=streamable-http
export FUNDTRACK_MCP_HOST=127.0.0.1
export FUNDTRACK_MCP_PORT=8002
export FUNDTRACK_MCP_PASSPHRASE="your-strong-passphrase"
export FUNDTRACK_MCP_PUBLIC_URL="https://your-fundtrack-domain.example.com"
# Optional: also allow static Bearer token for CLI/scripts
export FUNDTRACK_MCP_TOKEN="your-optional-static-bearer-token"

python3 -m mcp_server.server --transport streamable-http --host 127.0.0.1 --port 8002
```

Expose `127.0.0.1:8002` over HTTPS (e.g., Cloudflare Tunnel, Tailscale Funnel, or Caddy), then connect:

- **Endpoint URL**: `https://your-fundtrack-domain.example.com/mcp`
- **Claude.ai Web**: *Settings → Connectors → Add custom connector* → paste URL → complete the OAuth 2.1 passphrase prompt.
- **ChatGPT**: *Settings → Apps & Connectors → Advanced → Enable Developer Mode* → *Create Connector* → paste URL → complete the OAuth 2.1 passphrase prompt.
- **Write Gating**: `reclassify_transaction` is **disabled by default**. Pass `--allow-writes` or set `FUNDTRACK_MCP_ALLOW_WRITES=true` only when you explicitly want write access.
