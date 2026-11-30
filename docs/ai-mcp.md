---
title: AI & MCP Server
description: Connect Claude Desktop, Claude Web, or ChatGPT Developer Mode to FundTrack via MCP.
---

# AI & MCP Server

FundTrack includes a standalone **Model Context Protocol (MCP)** server (`mcp_server/server.py`) with **11+ deterministic tools**, built-in **OAuth 2.1 + PKCE + Dynamic Client Registration (DCR)**, and **2 privacy tiers**:

- **`privacy_first` (Default)**: Redacts raw merchant street addresses, exact card numbers, and sensitive notes before sending summaries to an LLM.
- **`forensic`**: Full transaction-level inspection for local/private audits.
- **Read-Only by Default**: Writes (`reclassify_transaction`) are disabled unless `FUNDTRACK_MCP_ALLOW_WRITES=true`.

## Run Locally (Claude Desktop `stdio`)

```bash
python3 -m mcp_server.server --transport stdio
```

## Run Remotely (Claude.ai Web / ChatGPT Developer Mode)

```bash
python3 -m mcp_server.server --transport streamable-http --host 0.0.0.0 --port 8090
```

Explore every available tool signature in the auto-generated [MCP Tools Reference](/reference/mcp-tools).
