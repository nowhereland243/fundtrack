---
title: DuckDB Engine & CLI
description: Local columnar SQL analytics, privacy-first views, agent audit logging, and the unified fundtrack CLI.
---

# DuckDB Engine & Unified CLI

FundTrack v2.0 adds an embedded analytical data layer (`backend/duckdb_engine.py`) alongside `analytics_data.json`, plus a unified `fundtrack` CLI (`cli/fundtrack_cli.py`).

## Dual-Track Analytical Store

Every `generate_analytics_data.py` or `fundtrack build` run automatically dual-writes:
- `analytics_data.json` for zero-latency web/cloud rendering
- `fundtrack.duckdb` (or `fundtrack.sqlite` fallback when `duckdb` is not installed)

### Privacy-First Views vs. Forensic Tables

| Relation | Mode | Description |
| :--- | :--- | :--- |
| `v_transactions_redacted` | `privacy_first` | Street addresses & card suffixes masked |
| `v_monthly_category_summary` | `privacy_first` | Monthly category totals and tx counts |
| `subscriptions` | `privacy_first` | Recurring subscription run rates |
| `monthly_summary` | `privacy_first` | Fixed vs. discretionary monthly totals |
| `transactions`, `accounts` | `forensic` | Full unredacted local records (opt-in) |

## Safe AI SQL Guardrails

Both `fundtrack query` and the MCP tool `run_readonly_sql` enforce:
1. Single-statement `SELECT` / `WITH` queries only (DDL, DML, `PRAGMA`, `COPY`, `ATTACH`, and file-reading functions like `read_csv` are blocked).
2. Read-only database connection with `SET enable_external_access = false` in DuckDB.
3. Automatic row cap (`1–200`, default `50`) and append-only audit logging to `agent_audit.jsonl`.

## CLI Quick Reference

```bash
pip install -e ".[all]"
fundtrack status
fundtrack build
fundtrack query "SELECT category, ROUND(SUM(amount), 2) AS total FROM v_transactions_redacted GROUP BY category ORDER BY total DESC"
fundtrack alerts
fundtrack audit --limit 20
```
