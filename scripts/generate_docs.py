#!/usr/bin/env python3
"""
Auto-generates reference documentation from live FundTrack source-of-truth files:
  1. mcp_server/server.py                   -> docs/reference/mcp-tools.md
  2. .env.example                           -> docs/reference/configuration.md
  3. frontend/src/data/onboardingConfig.js  -> docs/reference/bank-sync.md
  4. CHANGELOG.md                           -> docs/changelog.md

Usage:
  python3 scripts/generate_docs.py           # write generated docs
  python3 scripts/generate_docs.py --check   # exit 1 if any generated doc is out of date
"""

from __future__ import annotations

import argparse
import ast
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Tuple

ROOT = Path(__file__).resolve().parent.parent

MCP_TOOL_NAMES = {
    "get_spending_baseline",
    "get_maslow_and_persona",
    "get_subscriptions_and_leaks",
    "get_category_spikes",
    "reclassify_transaction",
    "search_transactions",
    "compare_periods",
    "get_month_pace_and_rhythm",
    "detect_price_hikes_and_overlaps",
    "get_tax_and_deductible_summary",
    "simulate_cashflow_stress_test",
    "get_open_alerts",
    "run_readonly_sql",
}


def _clean_md_cell(text: str) -> str:
    return re.sub(r"\s+", " ", str(text or "")).strip().replace("|", "\\|")


def _extract_mcp_tools() -> str:
    src_path = ROOT / "mcp_server" / "server.py"
    source = src_path.read_text(encoding="utf-8")
    tree = ast.parse(source)

    tools: List[Dict[str, Any]] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef) and node.name in MCP_TOOL_NAMES:
            doc = ast.get_docstring(node) or "No description provided."
            summary = doc.strip().splitlines()[0].strip()

            args = node.args.args
            defaults = node.args.defaults
            pad = len(args) - len(defaults)
            params: List[Tuple[str, str, str]] = []
            for idx, arg in enumerate(args):
                ann = ast.unparse(arg.annotation) if arg.annotation else "Any"
                default_val = "required"
                if idx >= pad:
                    default_val = ast.unparse(defaults[idx - pad])
                params.append((arg.arg, ann, default_val))

            tools.append(
                {
                    "name": node.name,
                    "summary": summary,
                    "doc": doc.strip(),
                    "params": params,
                    "write": node.name == "reclassify_transaction",
                }
            )

    tools.sort(key=lambda t: t["name"])

    lines: List[str] = [
        "---",
        "title: MCP Tools Reference",
        "description: Auto-generated reference of every deterministic FundTrack MCP tool.",
        "---",
        "",
        "# MCP Tools Reference",
        "",
        "> **Auto-generated** from [`mcp_server/server.py`](https://github.com/nowhereland243/fundtrack/blob/main/mcp_server/server.py) by `scripts/generate_docs.py`. Do not edit manually.",
        "",
        f"FundTrack exposes **{len(tools)} deterministic MCP tools** to Claude Desktop, Claude Web, and ChatGPT Developer Mode.",
        "",
        "## Overview",
        "",
        "| Tool | Mode | Purpose |",
        "| :--- | :--- | :--- |",
    ]

    for t in tools:
        mode = "Write (opt-in)" if t["write"] else "Read-Only"
        lines.append(f"| [`{t['name']}`](#{t['name'].replace('_', '-')}) | {mode} | {_clean_md_cell(t['summary'])} |")

    lines.append("")
    lines.append("## Tool Details")
    lines.append("")

    for t in tools:
        lines.append(f"### `{t['name']}`")
        lines.append("")
        lines.append(t["doc"])
        lines.append("")
        if t["params"]:
            lines.append("| Parameter | Type | Default |")
            lines.append("| :--- | :--- | :--- |")
            for p_name, p_type, p_def in t["params"]:
                lines.append(f"| `{p_name}` | `{_clean_md_cell(p_type)}` | `{_clean_md_cell(p_def)}` |")
            lines.append("")
        else:
            lines.append("_Takes no parameters._")
            lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def _extract_env_config() -> str:
    env_path = ROOT / ".env.example"
    raw_lines = env_path.read_text(encoding="utf-8").splitlines()

    entries: List[Tuple[str, str, str]] = []
    comment_buf: List[str] = []
    for raw in raw_lines:
        stripped = raw.strip()
        if not stripped:
            comment_buf = []
            continue
        if stripped.startswith("#"):
            text = stripped.lstrip("#").strip()
            if not text.startswith("FundTrack Environment") and not text.startswith("Copy to `.env`"):
                comment_buf.append(text)
            continue
        if "=" in stripped:
            key, val = stripped.split("=", 1)
            key = key.strip()
            val = val.strip() or "_empty_"
            desc = " ".join(comment_buf) if comment_buf else "Configuration variable."
            entries.append((key, val, desc))
            comment_buf = []

    lines: List[str] = [
        "---",
        "title: Environment Configuration",
        "description: Auto-generated environment variable reference from .env.example.",
        "---",
        "",
        "# Environment Configuration",
        "",
        "> **Auto-generated** from [`.env.example`](https://github.com/nowhereland243/fundtrack/blob/main/.env.example) by `scripts/generate_docs.py`. Do not edit manually.",
        "",
        "Copy `.env.example` to `.env` before running Docker Compose or the self-hosted API server. **Never commit `.env`.**",
        "",
        "| Variable | Default | Description |",
        "| :--- | :--- | :--- |",
    ]
    for key, val, desc in entries:
        val_fmt = val if val == "_empty_" else f"`{val}`"
        lines.append(f"| `{key}` | {val_fmt} | {_clean_md_cell(desc)} |")

    lines.extend(
        [
            "",
            "::: warning Client Build Safety",
            "Never set `VITE_API_TOKEN` at build time for public or cloud static hosts—Vite bakes `VITE_*` variables into client-side JavaScript. Enter your API token at runtime in **My Numbers -> API access token** instead.",
            ":::",
            "",
        ]
    )
    return "\n".join(lines)


def _load_bank_connections() -> List[Dict[str, Any]]:
    js_path = ROOT / "frontend" / "src" / "data" / "onboardingConfig.js"
    try:
        proc = subprocess.run(
            [
                "node",
                "--input-type=module",
                "-e",
                f"import {{ BANK_CONNECTIONS }} from '{js_path.as_posix()}'; console.log(JSON.stringify(BANK_CONNECTIONS));",
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        return json.loads(proc.stdout)
    except Exception:
        return []


def _extract_bank_sync() -> str:
    conns = _load_bank_connections()
    lines: List[str] = [
        "---",
        "title: Bank Sync Matrix",
        "description: Auto-generated comparison of supported bank connection channels.",
        "---",
        "",
        "# Bank Sync Matrix",
        "",
        "> **Auto-generated** from [`frontend/src/data/onboardingConfig.js`](https://github.com/nowhereland243/fundtrack/blob/main/frontend/src/data/onboardingConfig.js) by `scripts/generate_docs.py`. Do not edit manually.",
        "",
        "| Provider | Regions | Pricing | Summary |",
        "| :--- | :--- | :--- | :--- |",
    ]

    for c in conns:
        regions = ", ".join(r.upper() for r in (c.get("regions") or []))
        price = c.get("priceBadge") or "Free"
        desc = c.get("proDesc") or ""
        name = c.get("name") or c.get("id")
        pricing_url = c.get("pricingUrl")
        name_col = f"[{name}]({pricing_url})" if pricing_url else f"**{name}**"
        lines.append(f"| {name_col} | {regions} | `{_clean_md_cell(price)}` | {_clean_md_cell(desc)} |")

    lines.append("")
    for c in conns:
        lines.append(f"## {c.get('name', c.get('id'))}")
        lines.append("")
        lines.append(c.get("proDesc") or "")
        lines.append("")
        for h in c.get("highlights") or []:
            lines.append(f"- {h}")
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def _extract_changelog() -> str:
    changelog_path = ROOT / "CHANGELOG.md"
    raw = changelog_path.read_text(encoding="utf-8").strip()
    return "\n".join(
        [
            "---",
            "title: Changelog",
            "description: Release history synced from CHANGELOG.md.",
            "---",
            "",
            "> **Auto-synced** from [`CHANGELOG.md`](https://github.com/nowhereland243/fundtrack/blob/main/CHANGELOG.md) by `scripts/generate_docs.py`.",
            "",
            raw,
            "",
        ]
    )


def build_targets() -> Dict[Path, str]:
    return {
        ROOT / "docs" / "reference" / "mcp-tools.md": _extract_mcp_tools(),
        ROOT / "docs" / "reference" / "configuration.md": _extract_env_config(),
        ROOT / "docs" / "reference" / "bank-sync.md": _extract_bank_sync(),
        ROOT / "docs" / "changelog.md": _extract_changelog(),
    }


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate or verify auto-synced FundTrack documentation.")
    parser.add_argument("--check", action="store_true", help="Exit 1 if any generated doc differs from disk.")
    args = parser.parse_args(argv)

    targets = build_targets()
    stale: List[Path] = []

    for path, content in targets.items():
        current = path.read_text(encoding="utf-8") if path.exists() else None
        if current != content:
            stale.append(path)
            if not args.check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content, encoding="utf-8")
                print(f"updated: {path.relative_to(ROOT)}")

    if args.check:
        if stale:
            print("Stale generated docs detected (run `python3 scripts/generate_docs.py`):", file=sys.stderr)
            for p in stale:
                print(f"  - {p.relative_to(ROOT)}", file=sys.stderr)
            return 1
        print("docs-sync: clean (all generated docs up to date)")
        return 0

    if not stale:
        print("docs-sync: no changes needed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
