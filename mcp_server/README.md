# FundTrack MCP Server (`fundtrack-mcp`)

Connects FundTrack's deterministic financial analytics (`analytics_data.json`) and override reclassification engine to **Claude** (Claude Desktop / Claude.ai Remote MCP) and **ChatGPT** (MCP Connectors) with zero LLM math hallucination.

## Installation

```bash
pip install -r mcp_server/requirements.txt
```

## Available Tools

| Tool | Purpose |
| :--- | :--- |
| `get_spending_baseline` | Deterministic spend total, monthly avg, tx count, fixed vs. discretionary split, and category totals (with outlier & account filters). |
| `get_maslow_and_persona` | Maslow 5-level allocation shares and deterministic behavioral persona summary. |
| `get_subscriptions_and_leaks` | Recurring subscriptions matrix, monthly/annualized run-rate, and top discretionary savings levers. |
| `get_category_spikes` | Compares target/latest month against full-horizon monthly average and returns categories exceeding `threshold_pct` (default `25%`) with Top-4 merchant drivers. |
| `reclassify_transaction` | Persists transaction/payee overrides (`manual_overrides.json` / `confirmed_rules.json`) and rebuilds `analytics_data.json`. |
| `search_transactions` | Searches transactions with privacy enforcement (`privacy_first` masks accounts & strips notes/addresses; `forensic` returns full rows). |

## Privacy Modes (`FUNDTRACK_MCP_PRIVACY_MODE`)

- **`privacy_first` (default)**: Masks `account` names to generic types (e.g., `Credit Card`, `Checking Account`), strips raw `notes`, and redacts street addresses in `search_transactions`. Recommended for cloud-hosted LLM connectors.
- **`forensic`**: Returns full transaction rows including exact `account` names and `notes`. Recommended only for trusted local analysis.

## 1. Claude Desktop (`stdio` Transport)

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

## 2. Claude.ai Remote MCP & ChatGPT MCP Connector (`streamable-http`)

Start the HTTP MCP server behind your TLS reverse proxy (e.g., Caddy or Tailscale Funnel):

```bash
export FUNDTRACK_SORTER_DIR=/path/to/fundtrack/data/sorter
export FUNDTRACK_MCP_PRIVACY_MODE=privacy_first
export FUNDTRACK_MCP_TRANSPORT=streamable-http
export FUNDTRACK_MCP_HOST=127.0.0.1
export FUNDTRACK_MCP_PORT=8002
export FUNDTRACK_API_TOKEN=your-strong-bearer-token

python3 -m mcp_server.server --transport streamable-http --host 127.0.0.1 --port 8002
```

Then configure your connector:

- **Endpoint URL**: `https://your-fundtrack-domain.example.com/mcp`
- **Authentication & Write Gating**:
  - `reclassify_transaction` is **disabled by default** to prevent indirect prompt injection from triggering ledger writes. Pass `--allow-writes` or set `FUNDTRACK_MCP_ALLOW_WRITES=true` only when you explicitly want write access.
  - Non-`stdio` transports (`streamable-http` / `sse`) on non-loopback hosts **fail closed** unless `FUNDTRACK_MCP_TOKEN` (or `FUNDTRACK_API_TOKEN`) is set; HTTP requests are protected by constant-time Bearer auth (`BearerAuthASGIMiddleware`).
  - Keep `FUNDTRACK_MCP_PRIVACY_MODE=privacy_first` unless forensic row-level inspection is explicitly required.
