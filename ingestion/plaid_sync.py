"""
Plaid Sync Adapter ($0/yr Plaid Free Trial Plan · up to 10 live bank connections)
Uses Plaid's `/transactions/sync` cursor API and `/accounts/get` to fetch
normalized transactions and merge them into `parsed_payloads/*.json`.
"""

import json
import os
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional

try:
    from .common import merge_into_payload, resolve_payload_filename
except ImportError:
    from common import merge_into_payload, resolve_payload_filename

PLAID_ENV_URLS = {
    "production": "https://production.plaid.com",
    "sandbox": "https://sandbox.plaid.com",
}


def plaid_post(env: str, path: str, body: Dict[str, Any]) -> Dict[str, Any]:
    base = PLAID_ENV_URLS.get(env, "https://production.plaid.com")
    req = urllib.request.Request(
        f"{base}{path}",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def create_link_token(client_id: str, secret: str, env: str = "production") -> str:
    resp = plaid_post(
        env,
        "/link/token/create",
        {
            "client_id": client_id,
            "secret": secret,
            "client_name": "FundTrack Intelligence",
            "user": {"client_user_id": "fundtrack_owner"},
            "products": ["transactions"],
            "country_codes": ["US"],
            "language": "en",
        },
    )
    return resp["link_token"]


def exchange_public_token(client_id: str, secret: str, public_token: str, env: str = "production") -> Dict[str, str]:
    resp = plaid_post(
        env,
        "/item/public_token/exchange",
        {
            "client_id": client_id,
            "secret": secret,
            "public_token": public_token,
        },
    )
    return {"access_token": resp["access_token"], "item_id": resp["item_id"]}


def normalize_plaid_tx(tx: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if tx.get("pending"):
        return None
    raw_amount = tx.get("amount")
    if raw_amount is None:
        return None

    # Plaid convention: positive = money leaving account (expense), negative = inflow/refund.
    # FundTrack convention: negative cents = expense, positive cents = inflow/refund.
    amt_cents = -int(round(float(raw_amount) * 100))

    payee = (tx.get("merchant_name") or tx.get("name") or "Unknown").strip()
    raw_desc = (tx.get("name") or payee).strip()

    return {
        "external_id": f"plaid_{tx.get('transaction_id')}",
        "date": str(tx.get("date") or tx.get("authorized_date") or "")[:10],
        "amount": amt_cents,
        "payee_name": payee,
        "imported_payee": raw_desc,
        "notes": raw_desc,
        "cleared": True,
        "source": "plaid",
    }


def resolve_plaid_payload_filename(
    acc: Dict[str, Any],
    overrides: Optional[Dict[str, str]] = None,
) -> str:
    acc_id = acc.get("account_id") or ""
    mask = acc.get("mask") or ""
    institution = acc.get("institution_name") or (acc.get("institution") or {}).get("name") or ""
    name = acc.get("name") or acc.get("official_name") or ""
    return resolve_payload_filename(
        "plaid",
        overrides,
        account_id=acc_id,
        institution=institution,
        name=name,
        last4=mask,
    )


def sync_plaid(
    config: Dict[str, Any],
    payloads_dir: str,
    dry_run: bool = False,
) -> Dict[str, Any]:
    plaid_cfg = config.get("plaid") or {}
    client_id = plaid_cfg.get("client_id")
    secret = plaid_cfg.get("secret")
    env = plaid_cfg.get("env", "production")
    items: List[Dict[str, Any]] = plaid_cfg.get("items") or []
    overrides: Dict[str, str] = {
        **(config.get("account_payload_map") or {}),
        **(plaid_cfg.get("account_payload_map") or {}),
    }

    if not client_id or not secret or not items:
        return {"enabled": False, "reason": "Missing Plaid client_id, secret, or linked items"}

    results = []
    total_added = 0

    for item in items:
        access_token = item.get("access_token")
        cursor = item.get("cursor")
        if not access_token:
            continue

        try:
            acc_resp = plaid_post(
                env,
                "/accounts/get",
                {"client_id": client_id, "secret": secret, "access_token": access_token},
            )
            acc_by_id = {a["account_id"]: a for a in acc_resp.get("accounts") or []}

            added_txs: List[Dict[str, Any]] = []
            has_more = True
            next_cursor = cursor

            while has_more:
                req_body: Dict[str, Any] = {
                    "client_id": client_id,
                    "secret": secret,
                    "access_token": access_token,
                    "count": 500,
                }
                if next_cursor:
                    req_body["cursor"] = next_cursor
                sync_resp = plaid_post(env, "/transactions/sync", req_body)
                added_txs.extend(sync_resp.get("added") or [])
                has_more = bool(sync_resp.get("has_more"))
                next_cursor = sync_resp.get("next_cursor")

            if not dry_run:
                item["cursor"] = next_cursor

            by_account: Dict[str, List[Dict[str, Any]]] = {}
            for t in added_txs:
                nt = normalize_plaid_tx(t)
                if nt:
                    by_account.setdefault(t["account_id"], []).append(nt)

            for acc_id, txs in by_account.items():
                acc = acc_by_id.get(acc_id, {"account_id": acc_id, "name": "account"})
                fname = resolve_plaid_payload_filename(acc, overrides)
                payload_path = os.path.join(payloads_dir, fname)
                stats = merge_into_payload(payload_path, txs, dry_run=dry_run)
                total_added += stats["added"]
                results.append({
                    "account": f"{acc.get('name', 'Account')} (****{acc.get('mask', '????')})",
                    "account_id": acc_id,
                    "payload_file": fname,
                    **stats,
                })
        except urllib.error.HTTPError as e:
            results.append({"item_id": item.get("item_id"), "error": f"HTTP {e.code}: {e.read().decode('utf-8', errors='ignore')}"})
        except Exception as e:
            results.append({"item_id": item.get("item_id"), "error": str(e)})

    return {"enabled": True, "total_added": total_added, "accounts": results}
