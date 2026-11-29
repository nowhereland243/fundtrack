#!/usr/bin/env python3
"""
FundTrack Cloud Sync Publisher
Pushes compiled `analytics_data.json` to a free private cloud store:
  - Cloudflare KV (for Cloudflare Pages + Pages Functions)
  - Turso / LibSQL HTTP Pipeline API (for Vercel Serverless Functions)
"""

from __future__ import annotations

import argparse
import datetime
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, Optional

try:
    from backend.build_spending_data import get_config_paths
except ImportError:
    from build_spending_data import get_config_paths


DEFAULT_KV_KEY = "analytics_data"
CLOUDFLARE_API_BASE = "https://api.cloudflare.com/client/v4"


def resolve_input_path(input_path: Optional[str] = None) -> str:
    """Resolve `analytics_data.json` path from `--input` or `FUNDTRACK_SORTER_DIR`."""
    if input_path:
        return os.path.abspath(input_path)
    _, sorter_dir, _ = get_config_paths()
    return os.path.abspath(os.path.join(sorter_dir, "analytics_data.json"))


def detect_provider(provider: str = "auto") -> str:
    """Resolve cloud provider from explicit flag or configured environment variables."""
    normalized = (provider or "auto").strip().lower()
    if normalized in ("cloudflare", "turso"):
        return normalized
    if normalized != "auto":
        raise ValueError(f"Unsupported provider '{provider}'. Choose cloudflare, turso, or auto.")

    has_cf = all(
        os.environ.get(k, "").strip()
        for k in ("CF_ACCOUNT_ID", "CF_KV_NAMESPACE_ID", "CF_API_TOKEN")
    )
    if has_cf:
        return "cloudflare"

    has_turso = all(
        os.environ.get(k, "").strip()
        for k in ("TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN")
    )
    if has_turso:
        return "turso"

    raise ValueError(
        "Could not auto-detect cloud provider. Set CF_ACCOUNT_ID, CF_KV_NAMESPACE_ID, "
        "and CF_API_TOKEN for Cloudflare KV, or TURSO_DATABASE_URL and TURSO_AUTH_TOKEN "
        "for Turso, or specify --provider."
    )


def build_cloudflare_endpoint(account_id: str, namespace_id: str, kv_key: str = DEFAULT_KV_KEY) -> str:
    """Build Cloudflare Workers KV value PUT endpoint URL."""
    acct = urllib.parse.quote(account_id, safe="")
    ns = urllib.parse.quote(namespace_id, safe="")
    key = urllib.parse.quote(kv_key, safe="")
    return f"{CLOUDFLARE_API_BASE}/accounts/{acct}/storage/kv/namespaces/{ns}/values/{key}"


def build_turso_endpoint(database_url: str) -> str:
    """Normalize Turso `libsql://` or `https://` URL into the `/v2/pipeline` endpoint."""
    url = database_url.strip().rstrip("/")
    if url.startswith("libsql://"):
        url = "https://" + url[len("libsql://"):]
    elif url.startswith("wss://"):
        url = "https://" + url[len("wss://"):]
    elif url.startswith("ws://"):
        url = "http://" + url[len("ws://"):]
    elif not url.startswith(("https://", "http://")):
        url = "https://" + url
    if url.endswith("/v2/pipeline"):
        return url
    return f"{url}/v2/pipeline"


def push_to_cloudflare(raw_payload: bytes, *, dry_run: bool = False) -> Dict[str, Any]:
    """Upload raw JSON payload bytes to Cloudflare KV."""
    account_id = os.environ.get("CF_ACCOUNT_ID", "").strip()
    namespace_id = os.environ.get("CF_KV_NAMESPACE_ID", "").strip()
    api_token = os.environ.get("CF_API_TOKEN", "").strip()
    kv_key = os.environ.get("CF_KV_KEY", DEFAULT_KV_KEY).strip() or DEFAULT_KV_KEY

    missing = [
        name
        for name, val in (
            ("CF_ACCOUNT_ID", account_id),
            ("CF_KV_NAMESPACE_ID", namespace_id),
            ("CF_API_TOKEN", api_token),
        )
        if not val
    ]
    if missing and not dry_run:
        raise ValueError(f"Missing Cloudflare environment variables: {', '.join(missing)}")

    endpoint = build_cloudflare_endpoint(
        account_id or "<CF_ACCOUNT_ID>",
        namespace_id or "<CF_KV_NAMESPACE_ID>",
        kv_key,
    )
    size_bytes = len(raw_payload)

    if dry_run:
        return {
            "provider": "cloudflare",
            "dry_run": True,
            "endpoint": endpoint,
            "key": kv_key,
            "size_bytes": size_bytes,
            "missing_env": missing,
        }

    req = urllib.request.Request(
        endpoint,
        data=raw_payload,
        headers={
            "Authorization": f"Bearer {api_token}",
            "Content-Type": "application/json; charset=utf-8",
        },
        method="PUT",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Cloudflare KV upload failed ({exc.code}): {detail}") from exc

    if not body.get("success", False):
        raise RuntimeError(f"Cloudflare KV API returned failure: {body.get('errors')}")

    return {
        "provider": "cloudflare",
        "dry_run": False,
        "endpoint": endpoint,
        "key": kv_key,
        "size_bytes": size_bytes,
        "success": True,
    }


def push_to_turso(raw_payload: bytes, *, dry_run: bool = False) -> Dict[str, Any]:
    """Upsert `analytics_data` row in Turso via the HTTP v2 pipeline API."""
    database_url = os.environ.get("TURSO_DATABASE_URL", "").strip()
    auth_token = os.environ.get("TURSO_AUTH_TOKEN", "").strip()
    kv_key = os.environ.get("TURSO_KV_KEY", DEFAULT_KV_KEY).strip() or DEFAULT_KV_KEY

    missing = [
        name
        for name, val in (
            ("TURSO_DATABASE_URL", database_url),
            ("TURSO_AUTH_TOKEN", auth_token),
        )
        if not val
    ]
    if missing and not dry_run:
        raise ValueError(f"Missing Turso environment variables: {', '.join(missing)}")

    endpoint = (
        build_turso_endpoint(database_url)
        if database_url
        else "https://<TURSO_DATABASE_URL>/v2/pipeline"
    )
    size_bytes = len(raw_payload)

    if dry_run:
        return {
            "provider": "turso",
            "dry_run": True,
            "endpoint": endpoint,
            "key": kv_key,
            "size_bytes": size_bytes,
            "missing_env": missing,
        }

    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload_text = raw_payload.decode("utf-8")
    pipeline_body = json.dumps({
        "requests": [
            {
                "type": "execute",
                "stmt": {
                    "sql": (
                        "CREATE TABLE IF NOT EXISTS fundtrack_kv ("
                        "key TEXT PRIMARY KEY, "
                        "value TEXT NOT NULL, "
                        "updated_at TEXT NOT NULL)"
                    )
                },
            },
            {
                "type": "execute",
                "stmt": {
                    "sql": (
                        "INSERT INTO fundtrack_kv (key, value, updated_at) "
                        "VALUES (?, ?, ?) "
                        "ON CONFLICT(key) DO UPDATE SET "
                        "value = excluded.value, updated_at = excluded.updated_at"
                    ),
                    "args": [
                        {"type": "text", "value": kv_key},
                        {"type": "text", "value": payload_text},
                        {"type": "text", "value": now_iso},
                    ],
                },
            },
            {"type": "close"},
        ]
    }).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=pipeline_body,
        headers={
            "Authorization": f"Bearer {auth_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Turso pipeline upload failed ({exc.code}): {detail}") from exc

    for item in body.get("results", []):
        if item.get("type") == "error":
            raise RuntimeError(f"Turso SQL error: {item.get('error')}")

    return {
        "provider": "turso",
        "dry_run": False,
        "endpoint": endpoint,
        "key": kv_key,
        "size_bytes": size_bytes,
        "success": True,
    }


def push_analytics(
    provider: str = "auto",
    input_path: Optional[str] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Validate `analytics_data.json` and push (or dry-run preview) to the target cloud provider."""
    resolved_input = resolve_input_path(input_path)
    if not os.path.exists(resolved_input):
        raise FileNotFoundError(f"Analytics payload not found: {resolved_input}")

    with open(resolved_input, "r", encoding="utf-8") as f:
        raw_text = f.read()
    # Validate JSON structure before uploading
    json.loads(raw_text)
    raw_bytes = raw_text.encode("utf-8")

    resolved_provider = detect_provider(provider)
    if resolved_provider == "cloudflare":
        result = push_to_cloudflare(raw_bytes, dry_run=dry_run)
    else:
        result = push_to_turso(raw_bytes, dry_run=dry_run)

    result["input_path"] = resolved_input
    size_kb = result["size_bytes"] / 1024.0
    mode_tag = "DRY-RUN" if dry_run else "PUSHED"
    print(
        f"[CloudPush:{mode_tag}] provider={result['provider']} "
        f"payload_size={result['size_bytes']} bytes ({size_kb:.2f} KiB) "
        f"endpoint={result['endpoint']}"
    )
    if result.get("missing_env"):
        print(f"[CloudPush:DRY-RUN] Note: unset env vars: {', '.join(result['missing_env'])}")
    return result


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Push FundTrack analytics_data.json to Cloudflare KV or Turso")
    parser.add_argument(
        "--provider",
        choices=["cloudflare", "turso", "auto"],
        default="auto",
        help="Target cloud store (default: auto-detect from environment variables)",
    )
    parser.add_argument(
        "--input",
        default=None,
        help="Path to analytics_data.json (defaults to $FUNDTRACK_SORTER_DIR/analytics_data.json)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print payload size and target endpoint without making any network requests",
    )
    args = parser.parse_args(argv)

    try:
        push_analytics(provider=args.provider, input_path=args.input, dry_run=args.dry_run)
        return 0
    except Exception as exc:  # noqa: BLE001
        print(f"[CloudPush:ERROR] {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
