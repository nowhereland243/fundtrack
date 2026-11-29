"""
Teller.io Sync Adapter (Legacy — self-serve closed; mTLS + Access Token)
Fetches accounts and transactions from https://api.teller.io and merges them
into normalized `parsed_payloads/*.json` files.
"""

import base64
import json
import os
import ssl
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional

try:
    from .common import merge_into_payload, resolve_payload_filename as _resolve_generic_payload_filename
except ImportError:
    from common import merge_into_payload, resolve_payload_filename as _resolve_generic_payload_filename

TELLER_API_BASE = "https://api.teller.io"


def _teller_request(
    path: str,
    access_token: str,
    cert_path: str,
    key_path: str,
) -> Any:
    url = f"{TELLER_API_BASE}{path}"
    ctx = ssl.create_default_context()
    ctx.load_cert_chain(certfile=cert_path, keyfile=key_path)

    auth_str = base64.b64encode(f"{access_token}:".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Basic {auth_str}",
            "Accept": "application/json",
            "User-Agent": "FundTrack-Ingestion/1.0",
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_teller_tx(tx: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    # Skip pending transactions if desired, or keep posted ones
    if tx.get("status") == "pending":
        return None

    raw_amount = tx.get("amount")
    if raw_amount is None:
        return None
    amt_cents = int(round(float(raw_amount) * 100))

    details = tx.get("details") or {}
    counterparty = (details.get("counterparty") or {}).get("name")
    desc = (tx.get("description") or "").strip()
    payee_name = (counterparty or desc or "Unknown").strip()

    return {
        "external_id": f"teller_{tx.get('id')}",
        "date": str(tx.get("date", ""))[:10],
        "amount": amt_cents,
        "payee_name": payee_name,
        "imported_payee": desc or payee_name,
        "notes": desc,
        "cleared": tx.get("status") == "posted",
        "source": "teller",
    }


def resolve_payload_filename(
    account: Dict[str, Any],
    account_overrides: Optional[Dict[str, str]] = None,
) -> str:
    acc_id = account.get("id") or ""
    last4 = account.get("last_four") or ""
    inst = (account.get("institution") or {}).get("name") or ""
    name = account.get("name") or ""
    return _resolve_generic_payload_filename(
        "teller",
        account_overrides,
        account_id=acc_id,
        institution=inst,
        name=name,
        last4=last4,
    )


def sync_teller(
    config: Dict[str, Any],
    payloads_dir: str,
    count: int = 500,
    dry_run: bool = False,
) -> Dict[str, Any]:
    teller_cfg = config.get("teller") or {}
    cert_path = teller_cfg.get("cert_path")
    key_path = teller_cfg.get("key_path")
    tokens: List[str] = teller_cfg.get("access_tokens") or []
    account_overrides: Dict[str, str] = {
        **(config.get("account_payload_map") or {}),
        **(teller_cfg.get("account_payload_map") or {}),
    }

    if not cert_path or not key_path or not tokens:
        return {"enabled": False, "reason": "Missing Teller cert_path, key_path, or access_tokens"}

    if not os.path.exists(cert_path) or not os.path.exists(key_path):
        return {"enabled": False, "reason": f"Teller cert/key files not found: {cert_path}, {key_path}"}

    results = []
    total_added = 0

    for idx, token in enumerate(tokens):
        try:
            accounts = _teller_request("/accounts", token, cert_path, key_path)
            for acc in accounts:
                acc_id = acc["id"]
                acc_label = f"{(acc.get('institution') or {}).get('name', 'Bank')} {acc.get('name', '')} ({acc.get('last_four', '????')})"
                raw_txs = _teller_request(
                    f"/accounts/{acc_id}/transactions?count={count}",
                    token,
                    cert_path,
                    key_path,
                )
                normalized = []
                for t in raw_txs:
                    nt = normalize_teller_tx(t)
                    if nt:
                        normalized.append(nt)

                fname = resolve_payload_filename(acc, account_overrides)
                payload_path = os.path.join(payloads_dir, fname)
                stats = merge_into_payload(payload_path, normalized, dry_run=dry_run)
                total_added += stats["added"]
                results.append({
                    "account": acc_label,
                    "account_id": acc_id,
                    "payload_file": fname,
                    **stats,
                })
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="ignore")
            results.append({"token_index": idx, "error": f"HTTP {e.code}: {err_body}"})
        except Exception as e:
            results.append({"token_index": idx, "error": str(e)})

    return {"enabled": True, "total_added": total_added, "accounts": results}
