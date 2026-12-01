#!/usr/bin/env python3
"""
FundTrack MCP Server (`fundtrack-mcp`)
Connects FundTrack's deterministic spending analytics engine to Claude Desktop,
Claude.ai Remote MCP, and ChatGPT MCP Connectors via stdio, streamable-http, or sse.

All financial math runs deterministically in Python against `analytics_data.json`
so LLMs never hallucinate sums, averages, or deltas.
"""

from __future__ import annotations

import argparse
import calendar
import datetime
import inspect
import json
import os
import re
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple, Union

# Ensure repository root is importable when executed directly as `python3 mcp_server/server.py`
_REPO_ROOT = str(Path(__file__).resolve().parent.parent)
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from backend.audit_log import record_audit_event  # noqa: E402
from backend.duckdb_engine import execute_readonly_sql, get_duckdb_path  # noqa: E402
from backend.insights import (  # noqa: E402
    LEVER_SUGGESTIONS,
    MASLOW_LEVEL_META,
    UNTRUSTED_DATA_NOTICE,
    compute_cashflow_stress_test,
    compute_category_spikes,
    compute_compare_periods,
    compute_coverage_gaps,
    compute_maslow_and_persona,
    compute_month_pace_and_rhythm,
    compute_price_hikes_and_overlaps,
    compute_spending_baseline,
    compute_subscriptions_and_leaks,
    compute_tax_and_deductible_summary,
    detect_open_alerts,
    is_life_moment as _is_life_moment,
    mask_account_type as _mask_account_type,
    normalize_accounts_filter as _normalize_accounts_filter,
    parse_period_spec as _parse_period_spec,
    pct as _pct,
    redact_payee_addresses as _redact_payee_addresses,
)
from backend.security import (  # noqa: E402
    bearer_matches,
    is_loopback_host,
    sanitize_untrusted_text,
    validate_category,
    validate_month,
    validate_payee,
    validate_tx_id,
)
from mcp_server.oauth import OAuth21ASGIMiddleware  # noqa: E402
from mcp_server.ui_apps import (  # noqa: E402
    render_pulse_card_html,
    render_reclassify_confirm_html,
)

VALID_PRIVACY_MODES = ("privacy_first", "forensic")
VALID_TRANSPORTS = ("stdio", "streamable-http", "sse")
MCP_INSTRUCTIONS = (
    "FundTrack deterministic financial analytics. "
    + UNTRUSTED_DATA_NOTICE
)


def get_sorter_dir() -> str:
    """Resolve `FUNDTRACK_SORTER_DIR` (default `./data/sorter`)."""
    return os.environ.get("FUNDTRACK_SORTER_DIR", "./data/sorter").strip() or "./data/sorter"


def get_privacy_mode() -> str:
    """Resolve `FUNDTRACK_MCP_PRIVACY_MODE` (`privacy_first` | `forensic`)."""
    raw = os.environ.get("FUNDTRACK_MCP_PRIVACY_MODE", "privacy_first").strip().lower()
    return raw if raw in VALID_PRIVACY_MODES else "privacy_first"


def are_writes_allowed() -> bool:
    """Return True only when `FUNDTRACK_MCP_ALLOW_WRITES=true`."""
    return os.environ.get("FUNDTRACK_MCP_ALLOW_WRITES", "").strip().lower() == "true"


def get_mcp_token() -> str:
    """Resolve remote MCP Bearer token from FUNDTRACK_MCP_TOKEN or FUNDTRACK_API_TOKEN."""
    return (
        os.environ.get("FUNDTRACK_MCP_TOKEN", "").strip()
        or os.environ.get("FUNDTRACK_API_TOKEN", "").strip()
    )


def get_mcp_passphrase() -> str:
    """Resolve optional single-user OAuth 2.1 passphrase from FUNDTRACK_MCP_PASSPHRASE."""
    return os.environ.get("FUNDTRACK_MCP_PASSPHRASE", "").strip()


def get_mcp_public_url() -> str:
    """Resolve optional public HTTPS base URL for OAuth 2.1 metadata discovery."""
    return os.environ.get("FUNDTRACK_MCP_PUBLIC_URL", "").strip().rstrip("/")


def enforce_remote_auth(
    transport: str,
    host: str,
    token: str,
    passphrase: str = "",
) -> None:
    """Fail closed if a non-stdio transport binds a non-loopback host without auth."""
    if (
        transport != "stdio"
        and not is_loopback_host(host)
        and not (token or "").strip()
        and not (passphrase or "").strip()
    ):
        raise SystemExit(
            f"Refusing to start MCP transport '{transport}' on non-loopback host '{host}' "
            "without FUNDTRACK_MCP_PASSPHRASE, FUNDTRACK_MCP_TOKEN, or FUNDTRACK_API_TOKEN."
        )


class BearerAuthASGIMiddleware:
    """Pure ASGI middleware enforcing Bearer token auth on HTTP scopes."""

    def __init__(self, app: Any, token: str) -> None:
        self.app = app
        self.token = token

    async def __call__(self, scope: Dict[str, Any], receive: Any, send: Any) -> None:
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        auth_header = ""
        for k, v in scope.get("headers") or []:
            if k.lower() == b"authorization":
                auth_header = v.decode("latin-1", errors="ignore")
                break

        if not bearer_matches(auth_header, self.token):
            body = json.dumps({"error": "Unauthorized"}).encode("utf-8")
            await send(
                {
                    "type": "http.response.start",
                    "status": 401,
                    "headers": [
                        (b"content-type", b"application/json; charset=utf-8"),
                        (b"content-length", str(len(body)).encode("ascii")),
                        (b"www-authenticate", b"Bearer"),
                        (b"cache-control", b"no-store"),
                    ],
                }
            )
            await send({"type": "http.response.body", "body": body})
            return

        await self.app(scope, receive, send)


def get_transport_config() -> Tuple[str, str, int]:
    """Resolve transport, host, and port from environment variables."""
    transport = os.environ.get("FUNDTRACK_MCP_TRANSPORT", "stdio").strip().lower()
    if transport not in VALID_TRANSPORTS:
        transport = "stdio"
    host = os.environ.get("FUNDTRACK_MCP_HOST", "127.0.0.1").strip() or "127.0.0.1"
    try:
        port = int(os.environ.get("FUNDTRACK_MCP_PORT", "8002"))
    except ValueError:
        port = 8002
    return transport, host, port


def _load_analytics_data(sorter_dir: Optional[str] = None) -> Dict[str, Any]:
    """Load `analytics_data.json` from the resolved sorter directory."""
    resolved_dir = sorter_dir or get_sorter_dir()
    analytics_path = os.path.join(resolved_dir, "analytics_data.json")
    if not os.path.exists(analytics_path):
        raise FileNotFoundError(
            f"analytics_data.json not found at {analytics_path}. "
            "Run backend/generate_analytics_data.py or check FUNDTRACK_SORTER_DIR."
        )
    with open(analytics_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError(f"Invalid analytics_data.json structure at {analytics_path}")
    return data


def get_spending_baseline(
    month: Optional[str] = None,
    exclude_outliers: bool = True,
    outlier_threshold: float = 1500.0,
    accounts: Optional[Union[Sequence[str], str]] = None,
    start_month: Optional[str] = None,
    end_month: Optional[str] = None,
    exclude_life_moments: bool = False,
) -> Dict[str, Any]:
    """Compute deterministic spending baseline, fixed/discretionary split, and category totals."""
    return compute_spending_baseline(
        _load_analytics_data(),
        month=month,
        exclude_outliers=exclude_outliers,
        outlier_threshold=outlier_threshold,
        accounts=accounts,
        start_month=start_month,
        end_month=end_month,
        exclude_life_moments=exclude_life_moments,
    )


def get_maslow_and_persona(month: Optional[str] = None) -> Dict[str, Any]:
    """Return Maslow 5-level spending shares and deterministic behavioral summary."""
    return compute_maslow_and_persona(_load_analytics_data(), month=month)


def get_subscriptions_and_leaks(month: Optional[str] = None) -> Dict[str, Any]:
    """Return recurring subscriptions matrix, monthly total, and top discretionary savings levers."""
    return compute_subscriptions_and_leaks(
        _load_analytics_data(),
        month=month,
        privacy_mode=get_privacy_mode(),
    )


def get_category_spikes(
    month: Optional[str] = None,
    threshold_pct: float = 25.0,
) -> Dict[str, Any]:
    """Compare target month (or latest month) against full-horizon monthly average."""
    return compute_category_spikes(
        _load_analytics_data(),
        month=month,
        threshold_pct=threshold_pct,
        privacy_mode=get_privacy_mode(),
    )


def reclassify_transaction(
    category: str,
    tx_id: Optional[str] = None,
    payee: Optional[str] = None,
    persist_rule: bool = False,
) -> Dict[str, Any]:
    """Reclassify a transaction or payee via `backend.api_server._update_overrides_and_rebuild`.

    Requires `FUNDTRACK_MCP_ALLOW_WRITES=true` (or `--allow-writes`).

    Args:
        category: Target FundTrack category name.
        tx_id: Optional transaction ID to override.
        payee: Optional payee name to override (or turn into a persistent rule).
        persist_rule: If True with `payee`, saves a keyword rule to `confirmed_rules.json`.
    """
    if not are_writes_allowed():
        raise PermissionError(
            "reclassify_transaction is disabled by default. "
            "Set FUNDTRACK_MCP_ALLOW_WRITES=true or pass --allow-writes to enable writes."
        )

    validated_category = validate_category(category)
    validated_tx_id = validate_tx_id(tx_id)
    validated_payee = validate_payee(payee)

    from backend.api_server import _update_overrides_and_rebuild

    payload: Dict[str, Any] = {
        "category": validated_category,
        "tx_id": validated_tx_id,
        "payee": validated_payee,
        "persist_rule": bool(persist_rule),
    }
    return _update_overrides_and_rebuild(payload)


def search_transactions(
    query: str = "",
    month: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 20,
) -> Dict[str, Any]:
    """Search transactions with privacy-mode enforcement (`privacy_first` vs `forensic`).

    In `privacy_first` mode (default), masks `account` to generic type, strips raw `notes`,
    and redacts street-address patterns. In `forensic` mode, returns sanitized matching rows.
    """
    month = validate_month(month)
    data = _load_analytics_data()
    all_txs: List[Dict[str, Any]] = data.get("allTransactions") or []
    privacy_mode = get_privacy_mode()

    q_norm = (query or "").strip().lower()
    cat_norm = (category or "").strip().lower() if category else None
    max_rows = max(1, min(int(limit), 200))

    matches: List[Dict[str, Any]] = []
    for tx in all_txs:
        if month and tx.get("month") != month:
            continue
        tx_cat = str(tx.get("category") or "")
        if cat_norm and tx_cat.strip().lower() != cat_norm:
            continue
        if q_norm:
            haystack = " ".join(
                [
                    str(tx.get("id") or ""),
                    str(tx.get("payee") or ""),
                    tx_cat,
                    str(tx.get("notes") or "") if privacy_mode == "forensic" else "",
                ]
            ).lower()
            if q_norm not in haystack:
                continue
        matches.append(tx)

    total_matches = len(matches)
    sliced = matches[:max_rows]

    if privacy_mode == "forensic":
        forensic_rows: List[Dict[str, Any]] = []
        for tx in sliced:
            row = dict(tx)
            row["payee"] = sanitize_untrusted_text(tx.get("payee") or "Unknown", 160)
            row["category"] = sanitize_untrusted_text(tx.get("category") or "Uncategorized", 160)
            if "notes" in row and row["notes"] is not None:
                row["notes"] = sanitize_untrusted_text(row["notes"], 500)
            forensic_rows.append(row)
        return {
            "privacyMode": "forensic",
            "dataNotice": UNTRUSTED_DATA_NOTICE,
            "totalMatches": total_matches,
            "returnedCount": len(forensic_rows),
            "transactions": forensic_rows,
        }

    redacted_rows: List[Dict[str, Any]] = []
    for tx in sliced:
        redacted_rows.append(
            {
                "id": tx.get("id"),
                "date": tx.get("date"),
                "month": tx.get("month"),
                "payee": sanitize_untrusted_text(
                    _redact_payee_addresses(str(tx.get("payee") or "Unknown")),
                    160,
                ),
                "category": sanitize_untrusted_text(tx.get("category"), 160),
                "maslowLevel": tx.get("maslowLevel"),
                "maslowName": tx.get("maslowName"),
                "account": _mask_account_type(str(tx.get("account") or "")),
                "amount": tx.get("amount"),
                "isDiscretionary": tx.get("isDiscretionary"),
            }
        )

    return {
        "privacyMode": "privacy_first",
        "dataNotice": UNTRUSTED_DATA_NOTICE,
        "privacyNotice": (
            "Privacy-First mode active: account names are masked to generic types, "
            "raw notes are stripped, and street addresses are redacted. "
            "Set FUNDTRACK_MCP_PRIVACY_MODE=forensic to inspect full raw rows."
        ),
        "totalMatches": total_matches,
        "returnedCount": len(redacted_rows),
        "transactions": redacted_rows,
    }


def compare_periods(
    period_a: str,
    period_b: str,
    exclude_outliers: bool = True,
    outlier_threshold: float = 1500.0,
) -> Dict[str, Any]:
    """Compare two periods (`YYYY-MM` or `YYYY-MM..YYYY-MM`) with zero LLM math drift."""
    return compute_compare_periods(
        _load_analytics_data(),
        period_a=period_a,
        period_b=period_b,
        exclude_outliers=exclude_outliers,
        outlier_threshold=outlier_threshold,
        privacy_mode=get_privacy_mode(),
    )


def get_month_pace_and_rhythm(
    month: Optional[str] = None,
    flex_budget_target: Optional[float] = None,
) -> Dict[str, Any]:
    """Compute Flex-only Month Pace burn-down and weekday-vs-weekend Spending Rhythm."""
    return compute_month_pace_and_rhythm(
        _load_analytics_data(),
        month=month,
        flex_budget_target=flex_budget_target,
    )


def detect_price_hikes_and_overlaps(
    lookback_months: int = 12,
    min_hike_pct: float = 5.0,
) -> Dict[str, Any]:
    """Detect quiet subscription price hikes, overlapping SaaS/media tools, and <$25 Little Taps."""
    return compute_price_hikes_and_overlaps(
        _load_analytics_data(),
        lookback_months=lookback_months,
        min_hike_pct=min_hike_pct,
        privacy_mode=get_privacy_mode(),
    )


def get_tax_and_deductible_summary(tax_year: Optional[str] = None) -> Dict[str, Any]:
    """Summarize potentially tax-deductible categories (`Philanthropy`, `Medical`, `AI + Tech`, `Professional Services`)."""
    return compute_tax_and_deductible_summary(
        _load_analytics_data(),
        tax_year=tax_year,
        privacy_mode=get_privacy_mode(),
    )


def simulate_cashflow_stress_test(
    monthly_income: float,
    liquid_cash: float,
    income_drop_pct: float = 25.0,
    category_cuts: Optional[Dict[str, float]] = None,
    annual_return_pct: float = 7.0,
) -> Dict[str, Any]:
    """Run a deterministic cashflow stress test, runway calculation, and 1Y/5Y/10Y compound projection."""
    return compute_cashflow_stress_test(
        _load_analytics_data(),
        monthly_income=monthly_income,
        liquid_cash=liquid_cash,
        income_drop_pct=income_drop_pct,
        category_cuts=category_cuts,
        annual_return_pct=annual_return_pct,
    )


def get_open_alerts(include_coverage_gaps: bool = True) -> Dict[str, Any]:
    """Return deterministic open alerts (price hikes, duplicates, unfamiliar charges, coverage gaps)."""
    data = _load_analytics_data()
    privacy_mode = get_privacy_mode()
    coverage = compute_coverage_gaps(data)
    alerts = detect_open_alerts(
        data,
        privacy_mode=privacy_mode,
        include_coverage_gaps=include_coverage_gaps,
    )
    return {
        "dataNotice": UNTRUSTED_DATA_NOTICE,
        "asOf": coverage.get("asOf"),
        "coverageStatus": "incomplete" if coverage.get("hasGaps") else "complete",
        "alertCount": len(alerts),
        "alerts": alerts,
    }


def run_readonly_sql(sql: str, limit: int = 50) -> Dict[str, Any]:
    """Execute a validated read-only SELECT/WITH SQL query against FundTrack's DuckDB/SQLite store."""
    sorter_dir = get_sorter_dir()
    privacy_mode = get_privacy_mode()
    db_path = get_duckdb_path(sorter_dir)
    analytics_data = _load_analytics_data()
    try:
        res = execute_readonly_sql(
            db_path,
            sql,
            privacy_mode=privacy_mode,
            limit=limit,
            analytics_fallback=analytics_data,
        )
        record_audit_event(
            sorter_dir,
            tool="run_readonly_sql",
            privacy_mode=privacy_mode,
            transport="mcp",
            status="ok",
            row_count=res.get("rowCount", 0),
            summary=f"relations={','.join(res.get('referencedRelations') or [])}",
        )
        return {
            "dataNotice": UNTRUSTED_DATA_NOTICE,
            **res,
        }
    except Exception as exc:
        record_audit_event(
            sorter_dir,
            tool="run_readonly_sql",
            privacy_mode=privacy_mode,
            transport="mcp",
            status="blocked",
            row_count=0,
            summary=str(exc)[:180],
        )
        raise


def create_mcp_server(host: Optional[str] = None, port: Optional[int] = None) -> Any:
    """Create and register the FastMCP server instance when `mcp` is installed."""
    try:
        from mcp.server.fastmcp import FastMCP
    except ImportError as exc:
        raise RuntimeError(
            "The 'mcp' package (>=1.10,<2) is required to run the MCP server. "
            "Install dependencies with: pip install -r mcp_server/requirements.txt"
        ) from exc

    _, default_host, default_port = get_transport_config()
    resolved_host = host or default_host
    resolved_port = port if port is not None else default_port

    kwargs: Dict[str, Any] = {"host": resolved_host, "port": resolved_port}
    if "instructions" in inspect.signature(FastMCP).parameters:
        kwargs["instructions"] = MCP_INSTRUCTIONS

    mcp = FastMCP("fundtrack-mcp", **kwargs)
    experimental_ui = os.environ.get("FUNDTRACK_MCP_EXPERIMENTAL_UI", "").strip().lower() == "true"
    tool_accepts_meta = experimental_ui and "meta" in inspect.signature(mcp.tool).parameters

    read_tools: List[Tuple[Any, Optional[str]]] = [
        (get_spending_baseline, "fundtrack://ui/pulse-card"),
        (get_maslow_and_persona, None),
        (get_subscriptions_and_leaks, None),
        (get_category_spikes, "fundtrack://ui/pulse-card"),
        (search_transactions, None),
        (compare_periods, None),
        (get_month_pace_and_rhythm, None),
        (detect_price_hikes_and_overlaps, None),
        (get_tax_and_deductible_summary, None),
        (simulate_cashflow_stress_test, None),
        (get_open_alerts, None),
        (run_readonly_sql, None),
    ]
    for fn, ui_uri in read_tools:
        if ui_uri and tool_accepts_meta:
            mcp.tool(meta={"ui": {"resourceUri": ui_uri}})(fn)
        else:
            mcp.tool()(fn)

    if are_writes_allowed():
        mcp.tool()(reclassify_transaction)

    if experimental_ui and hasattr(mcp, "resource"):
        @mcp.resource("fundtrack://ui/pulse-card", mime_type="text/html;profile=mcp-app")
        def pulse_card_ui() -> str:
            return render_pulse_card_html()

        @mcp.resource("fundtrack://ui/reclassify-confirm", mime_type="text/html;profile=mcp-app")
        def reclassify_confirm_ui() -> str:
            return render_reclassify_confirm_html()

    if hasattr(mcp, "prompt"):
        @mcp.prompt()
        def cashflow_stress_test(monthly_income: float = 12000.0, liquid_cash: float = 30000.0) -> str:
            """Run a deterministic 20%/35% income contraction stress test on FundTrack data."""
            return (
                "Call `get_spending_baseline` and `simulate_cashflow_stress_test` "
                f"(monthly_income={monthly_income}, liquid_cash={liquid_cash}, income_drop_pct=25). "
                "Quantify my fixed survival floor, elastic discretionary categories, and 90-day runway plan."
            )

        @mcp.prompt()
        def subscription_leak_audit() -> str:
            """Audit recurring subscriptions, quiet price hikes, overlaps, and <$25 Little Taps."""
            return (
                "Call `get_subscriptions_and_leaks` and `detect_price_hikes_and_overlaps`. "
                "Highlight silent price increases, overlapping SaaS/media tools, and rank top 5 cuts by annualized savings."
            )

        @mcp.prompt()
        def tax_philanthropy_review(tax_year: str = "") -> str:
            """Summarize potentially deductible categories (Philanthropy, Medical, AI+Tech, Professional Services)."""
            year_arg = f'tax_year="{tax_year}"' if tax_year else ""
            return (
                f"Call `get_tax_and_deductible_summary({year_arg})` and summarize potentially deductible totals "
                "and CPA verification questions."
            )

        @mcp.prompt()
        def monthly_checkin_brief(month: str = "") -> str:
            """Generate a 30-second wins-first Monthly Check-In from deterministic spikes and pace."""
            m_arg = f'month="{month}"' if month else ""
            return (
                f"Call `get_month_pace_and_rhythm({m_arg})` and `get_category_spikes({m_arg})`. "
                "Deliver a concise wins-first 30-second monthly recap with 1-2 concrete next-month habits."
            )

    return mcp


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    """Parse CLI arguments for the FundTrack MCP server."""
    default_transport, default_host, default_port = get_transport_config()
    parser = argparse.ArgumentParser(
        prog="fundtrack-mcp",
        description="FundTrack MCP Server for Claude and ChatGPT connectors.",
    )
    parser.add_argument(
        "--transport",
        choices=VALID_TRANSPORTS,
        default=default_transport,
        help="MCP transport protocol (default: FUNDTRACK_MCP_TRANSPORT or stdio).",
    )
    parser.add_argument(
        "--privacy-mode",
        choices=VALID_PRIVACY_MODES,
        default=get_privacy_mode(),
        help="Transaction detail level (default: FUNDTRACK_MCP_PRIVACY_MODE or privacy_first).",
    )
    parser.add_argument(
        "--allow-writes",
        action="store_true",
        default=are_writes_allowed(),
        help="Enable write tool `reclassify_transaction` (default: disabled / FUNDTRACK_MCP_ALLOW_WRITES).",
    )
    parser.add_argument(
        "--host",
        default=default_host,
        help="Bind host for streamable-http/sse transports (default: 127.0.0.1).",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=default_port,
        help="Bind port for streamable-http/sse transports (default: 8002).",
    )
    parser.add_argument(
        "--sorter-dir",
        default=None,
        help="Override FUNDTRACK_SORTER_DIR path containing analytics_data.json.",
    )
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> None:
    args = parse_args(argv)
    os.environ["FUNDTRACK_MCP_PRIVACY_MODE"] = args.privacy_mode
    os.environ["FUNDTRACK_MCP_TRANSPORT"] = args.transport
    os.environ["FUNDTRACK_MCP_HOST"] = args.host
    os.environ["FUNDTRACK_MCP_PORT"] = str(args.port)
    if args.allow_writes:
        os.environ["FUNDTRACK_MCP_ALLOW_WRITES"] = "true"
    if args.sorter_dir:
        os.environ["FUNDTRACK_SORTER_DIR"] = args.sorter_dir

    token = get_mcp_token()
    passphrase = get_mcp_passphrase()
    public_url = get_mcp_public_url()
    enforce_remote_auth(args.transport, args.host, token, passphrase=passphrase)

    if args.transport != "stdio" and not is_loopback_host(args.host) and args.privacy_mode == "forensic":
        print(
            "[MCP][WARNING] Running forensic privacy mode over non-loopback network transport.",
            file=sys.stderr,
        )

    mcp = create_mcp_server(host=args.host, port=args.port)
    if args.transport in ("streamable-http", "sse") and (passphrase or token):
        import uvicorn

        app = mcp.streamable_http_app() if args.transport == "streamable-http" else mcp.sse_app()
        if passphrase:
            oauth_state_file = (
                os.environ.get("FUNDTRACK_MCP_OAUTH_STATE_FILE", "").strip()
                or os.path.join(get_sorter_dir(), "mcp_oauth_state.json")
            )
            wrapped = OAuth21ASGIMiddleware(
                app,
                passphrase=passphrase,
                public_url=public_url,
                static_token=token,
                state_file=oauth_state_file,
            )
        else:
            wrapped = BearerAuthASGIMiddleware(app, token)
        uvicorn.run(wrapped, host=args.host, port=args.port)
    else:
        mcp.run(transport=args.transport)


if __name__ == "__main__":
    main()
