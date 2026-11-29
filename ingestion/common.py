"""
Shared normalization, deduplication, and payload persistence helpers
for FundTrack's pluggable bank ingestion adapters.
"""

import hashlib
import json
import os
import re
from typing import Any, Dict, List, Optional


def _slugify_part(value: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "_", str(value or "").strip().lower()).strip("_")


def sanitize_filename(name: str) -> str:
    return _slugify_part(name) or "account"


def _safe_override_filename(mapped: Any) -> Optional[str]:
    """Extract a safe basename ending in .json from a config override value."""
    raw = str(mapped or "").strip()
    if not raw:
        return None
    base = os.path.basename(raw)
    if not base or base in (".", "..") or not base.endswith(".json"):
        return None
    return base


def resolve_payload_filename(
    adapter: str,
    overrides: Optional[Dict[str, str]] = None,
    *,
    account_id: str = "",
    institution: str = "",
    name: str = "",
    last4: str = "",
    raw_filename: str = "",
) -> str:
    """
    Resolve target payload JSON filename using:
      1. User-supplied `account_payload_map` overrides (matching account_id,
         mask/last4, or case-insensitive substring of account metadata).
      2. Deterministic generic slug:
         `{adapter}_{institution_or_name}_{last4}_payload.json`
         (sanitized lowercase alnum + underscore, omitting empty parts cleanly).
    """
    overrides = overrides or {}
    acc_id = str(account_id or "").strip()
    l4 = str(last4 or "").strip()
    inst = str(institution or "").strip()
    acc_name = str(name or "").strip()
    raw_fn = str(raw_filename or "").strip()

    # 1a. Exact match on account_id, mask/last4, or filename
    for candidate in (acc_id, l4, raw_fn):
        if candidate and candidate in overrides:
            safe = _safe_override_filename(overrides[candidate])
            if safe:
                return safe

    # 1b. Case-insensitive exact match
    exact_candidates = {
        v.lower() for v in (acc_id, l4, raw_fn, acc_name, inst) if v
    }
    for key, mapped in overrides.items():
        k_low = str(key).strip().lower()
        if k_low and k_low in exact_candidates:
            safe = _safe_override_filename(mapped)
            if safe:
                return safe

    # 1c. Case-insensitive substring match
    searchable = [v.lower() for v in (acc_id, l4, raw_fn, inst, acc_name) if v]
    for key, mapped in overrides.items():
        k_low = str(key).strip().lower()
        if k_low and any(k_low in field for field in searchable):
            safe = _safe_override_filename(mapped)
            if safe:
                return safe

    # 2. Deterministic generic slug
    adapter_slug = sanitize_filename(adapter)
    body_parts: List[str] = []
    for raw in (inst, acc_name):
        part = _slugify_part(raw)
        if part and part not in body_parts:
            body_parts.append(part)

    last4_slug = _slugify_part(l4)
    if last4_slug:
        body_parts.append(last4_slug)

    if not body_parts:
        fallback = _slugify_part(acc_id) or "account"
        body_parts.append(fallback)

    return f"{adapter_slug}_{'_'.join(body_parts)}_payload.json"


def make_tx_fingerprint(tx: Dict[str, Any]) -> str:
    """
    Deterministic fingerprint for deduplicating transactions across sync runs
    and across historical PDF/CSV imports vs live API syncs.
    If an explicit external_id (e.g. Teller txn_id or SimpleFIN id) is present,
    we store it as `external_id`, and also compute a content key `(date, amount, payee_prefix)`
    so overlapping date ranges from CSV -> API don't double-count.
    """
    date = str(tx.get("date", ""))[:10]
    amount = int(tx.get("amount", 0))
    payee = re.sub(r"\s+", " ", str(tx.get("imported_payee") or tx.get("payee_name") or "")).strip().lower()
    raw = f"{date}|{amount}|{payee[:24]}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def _write_private_json(path: str, data: Any) -> None:
    """Write JSON to disk with restrictive 0o600 permissions."""
    parent_dir = os.path.dirname(os.path.abspath(path))
    if parent_dir:
        os.makedirs(parent_dir, exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
    finally:
        try:
            os.chmod(path, 0o600)
        except OSError:
            pass


def merge_into_payload(
    payload_path: str,
    new_transactions: List[Dict[str, Any]],
    dry_run: bool = False,
) -> Dict[str, int]:
    """
    Safely merge newly fetched transactions into a `parsed_payloads/*.json` file.
    Preserves all existing historical transactions and avoids duplicates by both
    `external_id` and deterministic content fingerprint.
    When `dry_run=True`, computes stats in memory without writing to disk.
    """
    existing: List[Dict[str, Any]] = []
    if os.path.exists(payload_path):
        with open(payload_path, "r", encoding="utf-8") as f:
            existing = json.load(f)

    seen_ext_ids = {t["external_id"] for t in existing if t.get("external_id")}
    seen_fps = {make_tx_fingerprint(t) for t in existing}

    added = 0
    skipped = 0
    for tx in new_transactions:
        ext_id = tx.get("external_id")
        fp = make_tx_fingerprint(tx)
        if (ext_id and ext_id in seen_ext_ids) or (fp in seen_fps):
            skipped += 1
            continue
        if ext_id:
            seen_ext_ids.add(ext_id)
        seen_fps.add(fp)
        existing.append(tx)
        added += 1

    if not dry_run:
        # Keep chronological descending order
        existing.sort(key=lambda x: str(x.get("date", "")), reverse=True)
        _write_private_json(payload_path, existing)

    return {"added": added, "skipped": skipped, "total": len(existing)}


def load_config(config_path: str) -> Dict[str, Any]:
    if not os.path.exists(config_path):
        return {}
    with open(config_path, "r", encoding="utf-8") as f:
        return json.load(f)


def save_config(config_path: str, data: Dict[str, Any]) -> None:
    _write_private_json(config_path, data)
