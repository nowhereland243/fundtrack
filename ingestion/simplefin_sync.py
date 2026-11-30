"""
SimpleFIN Protocol Sync Adapter (SimpleFIN Bridge US/CA $15/yr & Synci EU/NZ Compatible)
Supports claiming a one-time SimpleFIN Setup Token into an Access URL,
fetching accounts & transactions, and merging into `parsed_payloads/*.json`.
"""

import base64
import datetime
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional

try:
    from .common import merge_into_payload, resolve_payload_filename
except ImportError:
    from common import merge_into_payload, resolve_payload_filename


def claim_simplefin_token(setup_token: str) -> str:
    """
    Exchange a one-time Base64 SimpleFIN Setup Token for a permanent Access URL.
    """
    claim_url = base64.b64decode(setup_token.strip()).decode("utf-8").strip()
    req = urllib.request.Request(
        claim_url,
        method="POST",
        data=b"",
        headers={"User-Agent": "FundTrack-Ingestion/1.0"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        access_url = resp.read().decode("utf-8").strip()
    if not access_url.startswith("http"):
        raise ValueError(f"Unexpected SimpleFIN claim response: {access_url}")
    return access_url


def fetch_simplefin_accounts(access_url: str, days_back: int = 60) -> Dict[str, Any]:
    parsed = urllib.parse.urlparse(access_url)
    username = urllib.parse.unquote(parsed.username or "")
    password = urllib.parse.unquote(parsed.password or "")

    # Rebuild URL without embedded credentials for urllib
    netloc_clean = parsed.hostname or ""
    if parsed.port:
        netloc_clean += f":{parsed.port}"
    base_path = parsed.path.rstrip("/")
    start_ts = int(time.time()) - (days_back * 86400)
    target_url = f"{parsed.scheme}://{netloc_clean}{base_path}/accounts?start-date={start_ts}"

    auth_str = base64.b64encode(f"{username}:{password}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        target_url,
        headers={
            "Authorization": f"Basic {auth_str}",
            "Accept": "application/json",
            "User-Agent": "FundTrack-Ingestion/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_simplefin_tx(tx: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if tx.get("pending"):
        return None
    raw_amount = tx.get("amount")
    if raw_amount is None:
        return None
    amt_cents = int(round(float(raw_amount) * 100))

    posted_ts = tx.get("posted") or tx.get("transacted_at")
    if not posted_ts:
        return None
    date_str = datetime.datetime.fromtimestamp(int(posted_ts), datetime.timezone.utc).strftime("%Y-%m-%d")

    desc = (tx.get("description") or "").strip()
    payee = (tx.get("payee") or desc or "Unknown").strip()
    memo = (tx.get("memo") or desc).strip()

    return {
        "external_id": f"sfin_{tx.get('id')}",
        "date": date_str,
        "amount": amt_cents,
        "payee_name": payee,
        "imported_payee": desc or payee,
        "notes": memo,
        "cleared": True,
        "source": "simplefin",
    }


def resolve_simplefin_payload_filename(
    acc: Dict[str, Any],
    overrides: Optional[Dict[str, str]] = None,
) -> str:
    acc_id = acc.get("id") or ""
    name = acc.get("name") or ""
    org = (acc.get("org") or {}).get("name") or ""
    last4 = acc.get("last4") or acc.get("mask") or ""
    return resolve_payload_filename(
        "simplefin",
        overrides,
        account_id=acc_id,
        institution=org,
        name=name,
        last4=last4,
    )


def sync_simplefin(
    config: Dict[str, Any],
    payloads_dir: str,
    days_back: int = 45,
    dry_run: bool = False,
) -> Dict[str, Any]:
    sfin_cfg = config.get("simplefin") or {}
    access_url = sfin_cfg.get("access_url")
    overrides: Dict[str, str] = {
        **(config.get("account_payload_map") or {}),
        **(sfin_cfg.get("account_payload_map") or {}),
    }

    if not access_url:
        return {"enabled": False, "reason": "Missing SimpleFIN access_url"}

    try:
        data = fetch_simplefin_accounts(access_url, days_back=days_back)
    except urllib.error.HTTPError as e:
        return {"enabled": True, "error": f"HTTP {e.code}: {e.read().decode('utf-8', errors='ignore')}"}
    except Exception as e:
        return {"enabled": True, "error": str(e)}

    results = []
    total_added = 0
    for acc in data.get("accounts") or []:
        org_name = (acc.get("org") or {}).get("name", "Bank")
        acc_label = f"{org_name} - {acc.get('name', 'Account')}"
        normalized = []
        for t in acc.get("transactions") or []:
            nt = normalize_simplefin_tx(t)
            if nt:
                normalized.append(nt)

        fname = resolve_simplefin_payload_filename(acc, overrides)
        payload_path = os.path.join(payloads_dir, fname)
        stats = merge_into_payload(payload_path, normalized, dry_run=dry_run)
        total_added += stats["added"]
        results.append({
            "account": acc_label,
            "account_id": acc.get("id"),
            "payload_file": fname,
            **stats,
        })

    return {
        "enabled": True,
        "total_added": total_added,
        "errors": data.get("errors") or [],
        "accounts": results,
    }
