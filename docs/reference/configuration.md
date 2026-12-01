---
title: Environment Configuration
description: Auto-generated environment variable reference from .env.example.
---

# Environment Configuration

> **Auto-generated** from [`.env.example`](https://github.com/nowhereland243/fundtrack/blob/main/.env.example) by `scripts/generate_docs.py`. Do not edit manually.

Copy `.env.example` to `.env` before running Docker Compose or the self-hosted API server. **Never commit `.env`.**

| Variable | Default | Description |
| :--- | :--- | :--- |
| `FUNDTRACK_PORT` | `8080` | Configuration variable. |
| `FUNDTRACK_API_TOKEN` | _empty_ | Strongly recommended: generate a long random secret and enter it in Settings -> API access token |
| `FUNDTRACK_ALLOW_ANONYMOUS` | `true` | Only safe when Docker Compose publishes on 127.0.0.1 and is reached through Tailscale; set to false once FUNDTRACK_API_TOKEN is configured. |
| `FUNDTRACK_CORS_ORIGIN` | _empty_ | Optional comma-separated CORS origin allowlist (empty = same-origin only) |
| `FUNDTRACK_AI_PROVIDER` | `auto` | Optional BYO-API AI keys for automatic unknown-merchant categorization Provider routing: auto (default: first available key) \| gemini \| anthropic \| openai |
| `GEMINI_API_KEY` | _empty_ | Configuration variable. |
| `ANTHROPIC_API_KEY` | _empty_ | Configuration variable. |
| `OPENAI_API_KEY` | _empty_ | Configuration variable. |
| `FUNDTRACK_MCP_PRIVACY_MODE` | `privacy_first` | MCP Server defaults (Privacy-First, read-only) |
| `FUNDTRACK_MCP_ALLOW_WRITES` | `false` | Configuration variable. |
| `FUNDTRACK_MCP_TOKEN` | _empty_ | Configuration variable. |
| `FUNDTRACK_MCP_PASSPHRASE` | _empty_ | Optional OAuth 2.1 + PKCE passphrase & public HTTPS URL for Claude.ai Web / ChatGPT Developer Mode |
| `FUNDTRACK_MCP_PUBLIC_URL` | _empty_ | Configuration variable. |
| `FUNDTRACK_DUCKDB_PATH` | _empty_ | Optional DuckDB analytical store & agent audit log paths (defaults inside FUNDTRACK_SORTER_DIR) |
| `FUNDTRACK_AUDIT_LOG` | _empty_ | Configuration variable. |

::: warning Client Build Safety
Never set `VITE_API_TOKEN` at build time for public or cloud static hosts—Vite bakes `VITE_*` variables into client-side JavaScript. Enter your API token at runtime in **My Numbers -> API access token** instead.
:::
