#!/usr/bin/env python3
"""
FundTrack Unified CLI (`fundtrack`)

Subcommands:
  status    Show data paths, DuckDB/SQLite store readiness, and summary stats
  build     Rebuild monthly_spending.json, analytics_data.json, and DuckDB/SQLite store
  sync      Run the ingestion sync pipeline (`--dry-run` supported)
  query     Execute a validated read-only SQL query against the local analytical store
  snapshot  Render deterministic `FundTrack_Snapshot.md` truth snapshot
  alerts    Show deterministic open alerts and coverage gaps
  audit     Show recent Agent/MCP audit log entries
  mcp       Launch the FundTrack MCP server
  onboard   Launch the interactive ingestion onboarding wizard
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

_REPO_ROOT = str(Path(__file__).resolve().parent.parent)
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from backend.audit_log import read_recent_audit_events, record_audit_event  # noqa: E402
from backend.build_spending_data import build_spending_data, get_config_paths, load_json_safe  # noqa: E402
from backend.duckdb_engine import (  # noqa: E402
    HAS_DUCKDB,
    execute_readonly_sql,
    get_duckdb_path,
    sync_analytics_to_duckdb,
)
from backend.generate_analytics_data import generate_analytics_data  # noqa: E402
from backend.insights import (  # noqa: E402
    compute_coverage_gaps,
    detect_open_alerts,
    render_truth_snapshot_markdown,
)


def _load_analytics(sorter_dir: str) -> Dict[str, Any]:
    path = os.path.join(sorter_dir, "analytics_data.json")
    if not os.path.exists(path):
        raise FileNotFoundError(f"analytics_data.json not found in {sorter_dir}. Run `fundtrack build` first.")
    return load_json_safe(path, {})


def cmd_status(args: argparse.Namespace) -> int:
    data_dir, sorter_dir, rules_file = get_config_paths()
    analytics_path = os.path.join(sorter_dir, "analytics_data.json")
    db_path = get_duckdb_path(sorter_dir)
    analytics = load_json_safe(analytics_path, {}) if os.path.exists(analytics_path) else {}
    summary = analytics.get("summary") or {}
    payload = {
        "dataDir": data_dir,
        "sorterDir": sorter_dir,
        "rulesFile": rules_file,
        "analyticsReady": os.path.exists(analytics_path),
        "duckdbNative": HAS_DUCKDB,
        "dbPath": db_path,
        "dbReady": os.path.exists(db_path),
        "monthsCount": summary.get("monthsCount", 0),
        "totalSpend": summary.get("totalSpend", 0),
    }
    print(json.dumps(payload, indent=2))
    return 0


def cmd_build(args: argparse.Namespace) -> int:
    data_dir, sorter_dir, rules_file = get_config_paths()
    build_spending_data(data_dir=data_dir, sorter_dir=sorter_dir, rules_file=rules_file)
    analytics = generate_analytics_data(sorter_dir=sorter_dir, rules_file=rules_file)
    db_path = get_duckdb_path(sorter_dir)
    sync_info = sync_analytics_to_duckdb(analytics, db_path)
    print(json.dumps({"ok": True, **sync_info}, indent=2))
    return 0


def cmd_query(args: argparse.Namespace) -> int:
    _, sorter_dir, _ = get_config_paths()
    db_path = get_duckdb_path(sorter_dir)
    analytics_path = os.path.join(sorter_dir, "analytics_data.json")
    analytics_fallback = load_json_safe(analytics_path, None) if os.path.exists(analytics_path) else None
    privacy_mode = args.privacy_mode or "privacy_first"
    try:
        res = execute_readonly_sql(
            db_path,
            args.sql,
            privacy_mode=privacy_mode,
            limit=args.limit,
            analytics_fallback=analytics_fallback,
        )
        record_audit_event(
            sorter_dir,
            tool="cli:query",
            privacy_mode=privacy_mode,
            transport="cli",
            status="ok",
            row_count=res.get("rowCount", 0),
            summary=f"relations={','.join(res.get('referencedRelations') or [])}",
        )
        print(json.dumps(res, indent=2))
        return 0
    except Exception as exc:
        record_audit_event(
            sorter_dir,
            tool="cli:query",
            privacy_mode=privacy_mode,
            transport="cli",
            status="blocked",
            row_count=0,
            summary=str(exc)[:180],
        )
        print(json.dumps({"ok": False, "error": str(exc)}, indent=2), file=sys.stderr)
        return 1


def cmd_snapshot(args: argparse.Namespace) -> int:
    _, sorter_dir, _ = get_config_paths()
    data = _load_analytics(sorter_dir)
    md = render_truth_snapshot_markdown(data, privacy_mode=args.privacy_mode)
    if args.out:
        out_path = os.path.abspath(args.out)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(md)
        print(f"Wrote truth snapshot to {out_path}")
    else:
        print(md)
    return 0


def cmd_alerts(args: argparse.Namespace) -> int:
    _, sorter_dir, _ = get_config_paths()
    data = _load_analytics(sorter_dir)
    coverage = compute_coverage_gaps(data)
    alerts = detect_open_alerts(data, privacy_mode=args.privacy_mode)
    print(json.dumps({"coverage": coverage, "alertCount": len(alerts), "alerts": alerts}, indent=2))
    return 0


def cmd_audit(args: argparse.Namespace) -> int:
    _, sorter_dir, _ = get_config_paths()
    events = read_recent_audit_events(sorter_dir, limit=args.limit)
    print(json.dumps({"count": len(events), "events": events}, indent=2))
    return 0


def cmd_sync(args: argparse.Namespace) -> int:
    from ingestion.sync_pipeline import main as sync_main

    sys.argv = ["sync_pipeline.py"] + (["--dry-run"] if args.dry_run else [])
    sync_main()
    return 0


def cmd_mcp(args: argparse.Namespace) -> int:
    from mcp_server.server import main as mcp_main

    argv = ["server.py", "--transport", args.transport]
    if args.host:
        argv += ["--host", args.host]
    if args.port:
        argv += ["--port", str(args.port)]
    sys.argv = argv
    mcp_main()
    return 0


def cmd_onboard(_args: argparse.Namespace) -> int:
    from ingestion.onboard import main as onboard_main

    onboard_main()
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="fundtrack", description="FundTrack Personal Financial Intelligence CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    p_status = sub.add_parser("status", help="Show local data paths and store readiness")
    p_status.set_defaults(func=cmd_status)

    p_build = sub.add_parser("build", help="Rebuild analytics_data.json and DuckDB/SQLite store")
    p_build.set_defaults(func=cmd_build)

    p_sync = sub.add_parser("sync", help="Run bank ingestion sync pipeline")
    p_sync.add_argument("--dry-run", action="store_true", help="Preview sync without writing files")
    p_sync.set_defaults(func=cmd_sync)

    p_query = sub.add_parser("query", help="Run validated read-only SQL against DuckDB/SQLite")
    p_query.add_argument("sql", help="Read-only SELECT/WITH SQL query")
    p_query.add_argument("--limit", type=int, default=50, help="Max rows (1-200)")
    p_query.add_argument("--privacy-mode", choices=["privacy_first", "forensic"], default="privacy_first")
    p_query.set_defaults(func=cmd_query)

    p_snap = sub.add_parser("snapshot", help="Render FundTrack_Snapshot.md")
    p_snap.add_argument("--privacy-mode", choices=["privacy_first", "forensic"], default="privacy_first")
    p_snap.add_argument("--out", default="", help="Optional output markdown path")
    p_snap.set_defaults(func=cmd_snapshot)

    p_alerts = sub.add_parser("alerts", help="List deterministic open alerts and coverage gaps")
    p_alerts.add_argument("--privacy-mode", choices=["privacy_first", "forensic"], default="privacy_first")
    p_alerts.set_defaults(func=cmd_alerts)

    p_audit = sub.add_parser("audit", help="Inspect recent Agent/MCP audit log entries")
    p_audit.add_argument("--limit", type=int, default=20)
    p_audit.set_defaults(func=cmd_audit)

    p_mcp = sub.add_parser("mcp", help="Start FundTrack MCP server")
    p_mcp.add_argument("--transport", choices=["stdio", "streamable-http", "sse"], default="stdio")
    p_mcp.add_argument("--host", default="")
    p_mcp.add_argument("--port", type=int, default=0)
    p_mcp.set_defaults(func=cmd_mcp)

    p_onboard = sub.add_parser("onboard", help="Launch interactive bank onboarding wizard")
    p_onboard.set_defaults(func=cmd_onboard)

    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
