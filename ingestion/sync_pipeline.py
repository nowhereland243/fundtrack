#!/usr/bin/env python3
"""
FundTrack Unified Sync Pipeline
Orchestrates all enabled ingestion adapters (Plaid, SimpleFIN, Local CSV, Legacy Teller),
merges deduplicated transactions into `parsed_payloads/`, and rebuilds
`monthly_spending.json` + `analytics_data.json` for the live dashboard.
"""

import argparse
import json
import os
import subprocess
import sys
from typing import Any, Dict, Optional

try:
    from .common import load_config, save_config
    from .csv_import import sync_csv_imports
    from .enablebanking_sync import sync_enablebanking
    from .lunchflow_sync import sync_lunchflow
    from .plaid_sync import sync_plaid
    from .simplefin_sync import sync_simplefin
    from .teller_sync import sync_teller
except ImportError:
    from common import load_config, save_config
    from csv_import import sync_csv_imports
    from enablebanking_sync import sync_enablebanking
    from lunchflow_sync import sync_lunchflow
    from plaid_sync import sync_plaid
    from simplefin_sync import sync_simplefin
    from teller_sync import sync_teller

DEFAULT_BASE_DIR = os.environ.get(
    "FUNDTRACK_BASE_DIR",
    os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data")),
)


def _resolve_dir(cfg_val: Optional[str], fallback: str, repo_root: str) -> str:
    if not cfg_val:
        return fallback
    if os.path.isabs(cfg_val):
        return cfg_val
    return os.path.normpath(os.path.join(repo_root, cfg_val))


def run_pipeline(
    base_dir: str,
    only_adapter: str = "all",
    dry_run: bool = False,
    config_path: Optional[str] = None,
) -> Dict[str, Any]:
    ingestion_dir = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.dirname(ingestion_dir)
    resolved_config_path = config_path or os.path.join(ingestion_dir, "config.json")
    config = load_config(resolved_config_path)

    payloads_dir = _resolve_dir(
        config.get("payloads_dir"),
        os.path.join(base_dir, "parsed_payloads"),
        repo_root,
    )
    imports_dir = _resolve_dir(
        config.get("imports_dir"),
        os.path.join(base_dir, "imports"),
        repo_root,
    )
    scripts_dir = _resolve_dir(
        config.get("scripts_dir"),
        os.path.abspath(os.path.join(repo_root, "backend")),
        repo_root,
    )

    if not dry_run:
        os.makedirs(payloads_dir, exist_ok=True)
    enabled_adapters = config.get("enabled_adapters") or []

    summary: Dict[str, Any] = {
        "dry_run": dry_run,
        "base_dir": base_dir,
        "payloads_dir": payloads_dir,
        "imports_dir": imports_dir,
        "scripts_dir": scripts_dir,
        "enabled_adapters": enabled_adapters,
        "adapters": {},
    }

    if only_adapter in ("all", "plaid") and ("plaid" in enabled_adapters or only_adapter == "plaid"):
        print("[Sync] Running Plaid adapter..." + (" (dry-run)" if dry_run else ""))
        summary["adapters"]["plaid"] = sync_plaid(config, payloads_dir, dry_run=dry_run)
        if not dry_run:
            save_config(resolved_config_path, config)

    if only_adapter in ("all", "teller") and ("teller" in enabled_adapters or only_adapter == "teller"):
        print("[Sync] Running Teller.io adapter (Legacy)..." + (" (dry-run)" if dry_run else ""))
        summary["adapters"]["teller"] = sync_teller(config, payloads_dir, dry_run=dry_run)

    if only_adapter in ("all", "simplefin") and ("simplefin" in enabled_adapters or only_adapter == "simplefin"):
        print("[Sync] Running SimpleFIN Protocol adapter (SimpleFIN Bridge / Synci)..." + (" (dry-run)" if dry_run else ""))
        summary["adapters"]["simplefin"] = sync_simplefin(config, payloads_dir, dry_run=dry_run)

    if only_adapter in ("all", "enablebanking") and ("enablebanking" in enabled_adapters or only_adapter == "enablebanking"):
        print("[Sync] Running Enable Banking EU/UK adapter..." + (" (dry-run)" if dry_run else ""))
        summary["adapters"]["enablebanking"] = sync_enablebanking(config, payloads_dir, dry_run=dry_run)

    if only_adapter in ("all", "lunchflow") and ("lunchflow" in enabled_adapters or only_adapter == "lunchflow"):
        print("[Sync] Running Lunch Flow Global REST adapter..." + (" (dry-run)" if dry_run else ""))
        summary["adapters"]["lunchflow"] = sync_lunchflow(config, payloads_dir, dry_run=dry_run)

    if only_adapter in ("all", "csv") and ("csv" in enabled_adapters or only_adapter == "csv"):
        print("[Sync] Running Local CSV Drop-In adapter..." + (" (dry-run)" if dry_run else ""))
        csv_overrides = {
            **(config.get("account_payload_map") or {}),
            **((config.get("csv") or {}).get("account_payload_map") or {}),
        }
        summary["adapters"]["csv"] = sync_csv_imports(
            imports_dir,
            payloads_dir,
            overrides=csv_overrides,
            dry_run=dry_run,
        )

    print(json.dumps(summary, indent=2, ensure_ascii=False))

    build_script = os.path.join(scripts_dir, "build_spending_data.py")
    gen_script = os.path.join(scripts_dir, "generate_analytics_data.py")

    if dry_run:
        print(
            "[Dry-Run] Skipped writing payload files, config updates, and downstream "
            f"build scripts ({build_script}, {gen_script})."
        )
        return summary

    # Rebuild monthly_spending.json & analytics_data.json
    if os.path.exists(build_script):
        print(f"[Pipeline] Running {build_script}...")
        subprocess.run([sys.executable, build_script], check=True)
    if os.path.exists(gen_script):
        print(f"[Pipeline] Running {gen_script}...")
        subprocess.run([sys.executable, gen_script], check=True)

    print("[Pipeline] Sync & analytics rebuild complete.")
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="FundTrack Pluggable Sync Pipeline")
    parser.add_argument("--base-dir", default=DEFAULT_BASE_DIR, help="Root FundTrack data directory")
    parser.add_argument(
        "--adapter",
        choices=["all", "plaid", "simplefin", "enablebanking", "lunchflow", "csv", "teller"],
        default="all",
        help="Run a specific adapter or all enabled adapters",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview sync plan without writing payload files or running downstream build scripts",
    )
    args = parser.parse_args()
    run_pipeline(args.base_dir, args.adapter, dry_run=args.dry_run)
