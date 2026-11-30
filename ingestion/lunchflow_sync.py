"""
Lunch Flow Global Bank Sync Adapter (25,000+ institutions across 40+ countries)
Uses the Lunch Flow REST API (`https://lunchflow.app/api/v1`) with `x-api-key`
authentication, normalizes accounts & transactions, and merges into
`parsed_payloads/*.json`.
"""

import datetime
import json
import os
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional

try:
    from .common import merge_into_payload, resolve_payload_filename
except ImportError:
    from common import merge_into_payload, resolve_payload_filename

LUNCHFLOW_API_BASE = "https://lunchflow.app/api/v1"


def _lunchflow_get(url: str, api_key: str, timeout: int = 45) -> Any:
    req = urllib.request.Request(
        url,
        headers={
            "x-api-key": api_key,
            "Accept": "application/json",
            "User-Agent": "FundTrack-Ingestion/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_lunchflow_accounts(
    api_key: str,
    base_url: str = LUNCHFLOW_API_BASE,
) -> List[Dict[str, Any]]:
    clean_base = (base_url or LUNCHFLOW_API_BASE).rstrip("/")
    data = _lunchflow_get(f"{clean_base}/accounts", api_key)
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        accounts = data.get("accounts") or data.get("data") or []
        return accounts if isinstance(accounts, list) else []
    return []


def fetch_lunchflow_transactions(
    api_key: str,
    account_id: str,
    days_back: int = 45,
    include_pending: bool = False,
    base_url: str = LUNCHFLOW_API_BASE,
) -> List[Dict[str, Any]]:
    clean_base = (base_url or LUNCHFLOW_API_BASE).rstrip("/")
    params: Dict[str, str] = {}
    if include_pending:
        params["include_pending"] = "true"
    query = f"?{urllib.parse.urlencode(params)}" if params else ""

    encoded_id = urllib.parse.quote(str(account_id), safe="")
    primary_url = f"{clean_base}/accounts/{encoded_id}/transactions{query}"

    try:
        data = _lunchflow_get(primary_url, api_key)
    except urllib.error.HTTPError as exc:
        if exc.code != 404:
            raise
        # Fallback to top-level /transactions endpoint filtered by accountId
        fallback_url = f"{clean_base}/transactions{query}"
        data = _lunchflow_get(fallback_url, api_key)

    if isinstance(data, list):
        raw_txs = data
    elif isinstance(data, dict):
        raw_txs = data.get("transactions") or data.get("data") or []
    else:
        raw_txs = []

    cutoff_date = (
        datetime.datetime.now(datetime.timezone.utc).date()
        - datetime.timedelta(days=max(1, int(days_back)))
    ).isoformat()

    filtered: List[Dict[str, Any]] = []
    for tx in raw_txs:
        if not isinstance(tx, dict):
            continue
        tx_acc = tx.get("accountId") or tx.get("account_id")
        if tx_acc is not None and str(tx_acc) != str(account_id):
            continue
        raw_date = str(tx.get("date") or tx.get("postedDate") or tx.get("posted_at") or "").strip()
        date_prefix = raw_date[:10]
        if date_prefix and len(date_prefix) == 10 and date_prefix < cutoff_date:
            continue
        filtered.append(tx)

    return filtered


def normalize_lunchflow_tx(tx: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if not isinstance(tx, dict):
        return None

    status = str(tx.get("status") or "").strip().lower()
    if tx.get("isPending") or tx.get("pending") or status == "pending":
        return None

    raw_amount = tx.get("amount")
    if raw_amount is None:
        return None
    try:
        amt_cents = int(round(float(raw_amount) * 100))
    except (TypeError, ValueError):
        return None

    raw_date = str(tx.get("date") or tx.get("postedDate") or tx.get("posted_at") or "").strip()
    date_str = raw_date[:10]
    if len(date_str) != 10:
        return None

    desc = str(tx.get("description") or "").strip()
    merchant = str(tx.get("merchant") or tx.get("merchantName") or "").strip()
    payee = (merchant or desc or "Unknown").strip()
    notes = str(tx.get("notes") or desc or payee).strip()

    tx_id = tx.get("id") or f"{date_str}_{amt_cents}_{payee}"

    return {
        "external_id": f"lf_{tx_id}",
        "date": date_str,
        "amount": amt_cents,
        "payee_name": payee,
        "imported_payee": desc or payee,
        "notes": notes,
        "cleared": True,
        "source": "lunchflow",
    }


def resolve_lunchflow_payload_filename(
    acc: Dict[str, Any],
    overrides: Optional[Dict[str, str]] = None,
) -> str:
    acc_id = str(acc.get("id") or "")
    name = str(acc.get("name") or "")
    institution = str(
        acc.get("institutionName")
        or acc.get("institution_name")
        or acc.get("institution")
        or (acc.get("provider") or "")
    )
    last4 = str(acc.get("last4") or acc.get("mask") or "")
    return resolve_payload_filename(
        "lunchflow",
        overrides,
        account_id=acc_id,
        institution=institution,
        name=name,
        last4=last4,
    )


def sync_lunchflow(
    config: Dict[str, Any],
    payloads_dir: str,
    days_back: int = 45,
    dry_run: bool = False,
) -> Dict[str, Any]:
    lf_cfg = config.get("lunchflow") or {}
    api_key = (lf_cfg.get("api_key") or os.environ.get("LUNCHFLOW_API_KEY") or "").strip()
    base_url = (lf_cfg.get("base_url") or LUNCHFLOW_API_BASE).strip()
    overrides: Dict[str, str] = {
        **(config.get("account_payload_map") or {}),
        **(lf_cfg.get("account_payload_map") or {}),
    }

    if not api_key:
        return {"enabled": False, "reason": "Missing Lunch Flow api_key"}

    try:
        accounts = fetch_lunchflow_accounts(api_key, base_url=base_url)
    except urllib.error.HTTPError as exc:
        return {"enabled": True, "error": f"HTTP {exc.code}: {exc.read().decode('utf-8', errors='ignore')}"}
    except Exception as exc:
        return {"enabled": True, "error": str(exc)}

    results: List[Dict[str, Any]] = []
    total_added = 0
    errors: List[str] = []

    for acc in accounts:
        acc_id = str(acc.get("id") or "")
        if not acc_id:
            continue
        inst = acc.get("institutionName") or acc.get("institution") or "Bank"
        acc_label = f"{inst} - {acc.get('name', 'Account')}"

        try:
            raw_txs = fetch_lunchflow_transactions(
                api_key,
                acc_id,
                days_back=days_back,
                base_url=base_url,
            )
        except urllib.error.HTTPError as exc:
            errors.append(f"{acc_label}: HTTP {exc.code}")
            continue
        except Exception as exc:
            errors.append(f"{acc_label}: {exc}")
            continue

        normalized: List[Dict[str, Any]] = []
        for t in raw_txs:
            nt = normalize_lunchflow_tx(t)
            if nt:
                normalized.append(nt)

        fname = resolve_lunchflow_payload_filename(acc, overrides)
        payload_path = os.path.join(payloads_dir, fname)
        stats = merge_into_payload(payload_path, normalized, dry_run=dry_run)
        total_added += stats["added"]
        results.append({
            "account": acc_label,
            "account_id": acc_id,
            "payload_file": fname,
            **stats,
        })

    return {
        "enabled": True,
        "total_added": total_added,
        "errors": errors,
        "accounts": results,
    }
