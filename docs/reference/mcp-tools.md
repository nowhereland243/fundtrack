---
title: MCP Tools Reference
description: Auto-generated reference of every deterministic FundTrack MCP tool.
---

# MCP Tools Reference

> **Auto-generated** from [`mcp_server/server.py`](https://github.com/nowhereland243/fundtrack/blob/main/mcp_server/server.py) by `scripts/generate_docs.py`. Do not edit manually.

FundTrack exposes **13 deterministic MCP tools** to Claude Desktop, Claude Web, and ChatGPT Developer Mode.

## Overview

| Tool | Mode | Purpose |
| :--- | :--- | :--- |
| [`compare_periods`](#compare-periods) | Read-Only | Compare two periods (`YYYY-MM` or `YYYY-MM..YYYY-MM`) with zero LLM math drift. |
| [`detect_price_hikes_and_overlaps`](#detect-price-hikes-and-overlaps) | Read-Only | Detect quiet subscription price hikes, overlapping SaaS/media tools, and <$25 Little Taps. |
| [`get_category_spikes`](#get-category-spikes) | Read-Only | Compare target month (or latest month) against full-horizon monthly average. |
| [`get_maslow_and_persona`](#get-maslow-and-persona) | Read-Only | Return Maslow 5-level spending shares and deterministic behavioral summary. |
| [`get_month_pace_and_rhythm`](#get-month-pace-and-rhythm) | Read-Only | Compute Flex-only Month Pace burn-down and weekday-vs-weekend Spending Rhythm. |
| [`get_open_alerts`](#get-open-alerts) | Read-Only | Return deterministic open alerts (price hikes, duplicates, unfamiliar charges, coverage gaps). |
| [`get_spending_baseline`](#get-spending-baseline) | Read-Only | Compute deterministic spending baseline, fixed/discretionary split, and category totals. |
| [`get_subscriptions_and_leaks`](#get-subscriptions-and-leaks) | Read-Only | Return recurring subscriptions matrix, monthly total, and top discretionary savings levers. |
| [`get_tax_and_deductible_summary`](#get-tax-and-deductible-summary) | Read-Only | Summarize potentially tax-deductible categories (`Philanthropy`, `Medical`, `AI + Tech`, `Professional Services`). |
| [`reclassify_transaction`](#reclassify-transaction) | Write (opt-in) | Reclassify a transaction or payee via `backend.api_server._update_overrides_and_rebuild`. |
| [`run_readonly_sql`](#run-readonly-sql) | Read-Only | Execute a validated read-only SELECT/WITH SQL query against FundTrack's DuckDB/SQLite store. |
| [`search_transactions`](#search-transactions) | Read-Only | Search transactions with privacy-mode enforcement (`privacy_first` vs `forensic`). |
| [`simulate_cashflow_stress_test`](#simulate-cashflow-stress-test) | Read-Only | Run a deterministic cashflow stress test, runway calculation, and 1Y/5Y/10Y compound projection. |

## Tool Details

### `compare_periods`

Compare two periods (`YYYY-MM` or `YYYY-MM..YYYY-MM`) with zero LLM math drift.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `period_a` | `str` | `required` |
| `period_b` | `str` | `required` |
| `exclude_outliers` | `bool` | `True` |
| `outlier_threshold` | `float` | `1500.0` |

### `detect_price_hikes_and_overlaps`

Detect quiet subscription price hikes, overlapping SaaS/media tools, and <$25 Little Taps.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `lookback_months` | `int` | `12` |
| `min_hike_pct` | `float` | `5.0` |

### `get_category_spikes`

Compare target month (or latest month) against full-horizon monthly average.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `month` | `Optional[str]` | `None` |
| `threshold_pct` | `float` | `25.0` |

### `get_maslow_and_persona`

Return Maslow 5-level spending shares and deterministic behavioral summary.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `month` | `Optional[str]` | `None` |

### `get_month_pace_and_rhythm`

Compute Flex-only Month Pace burn-down and weekday-vs-weekend Spending Rhythm.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `month` | `Optional[str]` | `None` |
| `flex_budget_target` | `Optional[float]` | `None` |

### `get_open_alerts`

Return deterministic open alerts (price hikes, duplicates, unfamiliar charges, coverage gaps).

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `include_coverage_gaps` | `bool` | `True` |

### `get_spending_baseline`

Compute deterministic spending baseline, fixed/discretionary split, and category totals.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `month` | `Optional[str]` | `None` |
| `exclude_outliers` | `bool` | `True` |
| `outlier_threshold` | `float` | `1500.0` |
| `accounts` | `Optional[Union[Sequence[str], str]]` | `None` |
| `start_month` | `Optional[str]` | `None` |
| `end_month` | `Optional[str]` | `None` |
| `exclude_life_moments` | `bool` | `False` |

### `get_subscriptions_and_leaks`

Return recurring subscriptions matrix, monthly total, and top discretionary savings levers.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `month` | `Optional[str]` | `None` |

### `get_tax_and_deductible_summary`

Summarize potentially tax-deductible categories (`Philanthropy`, `Medical`, `AI + Tech`, `Professional Services`).

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `tax_year` | `Optional[str]` | `None` |

### `reclassify_transaction`

Reclassify a transaction or payee via `backend.api_server._update_overrides_and_rebuild`.

Requires `FUNDTRACK_MCP_ALLOW_WRITES=true` (or `--allow-writes`).

Args:
    category: Target FundTrack category name.
    tx_id: Optional transaction ID to override.
    payee: Optional payee name to override (or turn into a persistent rule).
    persist_rule: If True with `payee`, saves a keyword rule to `confirmed_rules.json`.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `category` | `str` | `required` |
| `tx_id` | `Optional[str]` | `None` |
| `payee` | `Optional[str]` | `None` |
| `persist_rule` | `bool` | `False` |

### `run_readonly_sql`

Execute a validated read-only SELECT/WITH SQL query against FundTrack's DuckDB/SQLite store.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `sql` | `str` | `required` |
| `limit` | `int` | `50` |

### `search_transactions`

Search transactions with privacy-mode enforcement (`privacy_first` vs `forensic`).

In `privacy_first` mode (default), masks `account` to generic type, strips raw `notes`,
and redacts street-address patterns. In `forensic` mode, returns sanitized matching rows.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `query` | `str` | `''` |
| `month` | `Optional[str]` | `None` |
| `category` | `Optional[str]` | `None` |
| `limit` | `int` | `20` |

### `simulate_cashflow_stress_test`

Run a deterministic cashflow stress test, runway calculation, and 1Y/5Y/10Y compound projection.

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `monthly_income` | `float` | `required` |
| `liquid_cash` | `float` | `required` |
| `income_drop_pct` | `float` | `25.0` |
| `category_cuts` | `Optional[Dict[str, float]]` | `None` |
| `annual_return_pct` | `float` | `7.0` |
