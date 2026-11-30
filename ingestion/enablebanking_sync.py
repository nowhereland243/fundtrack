"""
Enable Banking EU/UK Open Banking (PSD2) Sync Adapter
Replaces deprecated GoCardless/Nordigen free tier for European & UK banks (2,500+ banks).
Authenticates via RS256 JWT (kid = Application ID), exchanges OAuth code via /sessions,
and pulls paginated transactions via /accounts/{uid}/transactions into `parsed_payloads/*.json`.
"""

import base64
import datetime
import json
import os
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional

try:
    from .common import merge_into_payload, resolve_payload_filename
except ImportError:
    from common import merge_into_payload, resolve_payload_filename

ENABLEBANKING_API_BASE = "https://api.enablebanking.com"


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _sign_rs256(signing_input: bytes, key_path: str) -> bytes:
    """
    Sign `signing_input` using RS256 (RSA PKCS#1 v1.5 + SHA-256).
    Uses `cryptography` if installed, otherwise falls back cleanly to `openssl` CLI.
    """
    if not os.path.exists(key_path):
        raise FileNotFoundError(f"Enable Banking private key not found: {key_path}")

    try:
        from cryptography.hazmat.primitives import hashes, serialization
        from cryptography.hazmat.primitives.asymmetric import padding

        with open(key_path, "rb") as f:
            private_key = serialization.load_pem_private_key(f.read(), password=None)
        return private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    except ImportError:
        proc = subprocess.run(
            ["openssl", "dgst", "-sha256", "-sign", key_path],
            input=signing_input,
            capture_output=True,
            check=True,
        )
        return proc.stdout


def build_enablebanking_jwt(
    app_id: str,
    key_path: str,
    ttl_seconds: int = 3600,
) -> str:
    """Mint a short-lived RS256 JWT for Enable Banking API Bearer authentication."""
    now = int(time.time())
    header = {"typ": "JWT", "alg": "RS256", "kid": app_id}
    payload = {
        "iss": "enablebanking.com",
        "aud": "api.enablebanking.com",
        "iat": now,
        "exp": now + ttl_seconds,
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig_b64 = _b64url_encode(_sign_rs256(signing_input, key_path))
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def _eb_request(
    method: str,
    path: str,
    jwt_token: str,
    body: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    url = f"{ENABLEBANKING_API_BASE}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {
        "Authorization": f"Bearer {jwt_token}",
        "Accept": "application/json",
        "User-Agent": "FundTrack-Ingestion/1.0",
    }
    if data is not None:
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=45) as resp:
        return json.loads(resp.read().decode("utf-8"))


def start_enablebanking_auth(
    app_id: str,
    key_path: str,
    aspsp_name: str,
    aspsp_country: str,
    redirect_url: str,
    valid_days: int = 90,
    state: Optional[str] = None,
) -> Dict[str, Any]:
    """Initiate PSD2 bank consent flow via POST /auth and return redirect URL payload."""
    jwt_token = build_enablebanking_jwt(app_id, key_path)
    valid_until = (
        datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=valid_days)
    ).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload: Dict[str, Any] = {
        "access": {"valid_until": valid_until},
        "aspsp": {"name": aspsp_name, "country": aspsp_country},
        "state": state or f"fundtrack_{int(time.time())}",
        "redirect_url": redirect_url,
        "psu_type": "personal",
    }
    return _eb_request("POST", "/auth", jwt_token, body=payload)


def create_enablebanking_session(
    app_id: str,
    key_path: str,
    auth_code: str,
) -> Dict[str, Any]:
    """Exchange bank OAuth authorization code for a persistent session + authorized accounts."""
    jwt_token = build_enablebanking_jwt(app_id, key_path)
    return _eb_request("POST", "/sessions", jwt_token, body={"code": auth_code})


def fetch_enablebanking_transactions(
    jwt_token: str,
    account_uid: str,
    date_from: str,
    max_pages: int = 20,
) -> List[Dict[str, Any]]:
    """Fetch paginated booked/pending transactions for an Enable Banking account UID."""
    all_txs: List[Dict[str, Any]] = []
    continuation_key: Optional[str] = None

    for _ in range(max_pages):
        params: Dict[str, str] = {"date_from": date_from}
        if continuation_key:
            params["continuation_key"] = continuation_key
        qs = urllib.parse.urlencode(params)
        data = _eb_request(
            "GET",
            f"/accounts/{urllib.parse.quote(account_uid, safe='')}/transactions?{qs}",
            jwt_token,
        )
        batch = data.get("transactions") or []
        all_txs.extend(batch)
        continuation_key = data.get("continuation_key")
        if not continuation_key:
            break

    return all_txs


def normalize_enablebanking_tx(tx: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Normalize an Enable Banking PSD2 transaction into FundTrack canonical schema."""
    status = (tx.get("status") or "").upper()
    if status == "PDNG":
        return None

    tx_amt = tx.get("transaction_amount") or {}
    raw_amount = tx_amt.get("amount")
    if raw_amount is None:
        return None

    abs_cents = abs(int(round(float(raw_amount) * 100)))
    indicator = (tx.get("credit_debit_indicator") or "").upper()
    if indicator == "DBIT":
        amt_cents = -abs_cents
    elif indicator == "CRDT":
        amt_cents = abs_cents
    else:
        amt_cents = int(round(float(raw_amount) * 100))

    date_str = (
        tx.get("booking_date")
        or tx.get("value_date")
        or tx.get("transaction_date")
        or ""
    ).strip()
    if not date_str:
        return None

    remittance_list = tx.get("remittance_information") or []
    remittance = " ".join(str(x).strip() for x in remittance_list if str(x).strip())

    if indicator == "CRDT":
        party_name = ((tx.get("debtor") or {}).get("name") or "").strip()
    else:
        party_name = ((tx.get("creditor") or {}).get("name") or "").strip()

    payee = party_name or remittance or "Unknown"
    tx_id = tx.get("entry_reference") or tx.get("transaction_id") or f"{date_str}_{amt_cents}_{payee}"

    return {
        "external_id": f"eb_{tx_id}",
        "date": date_str[:10],
        "amount": amt_cents,
        "payee_name": payee,
        "imported_payee": remittance or payee,
        "notes": remittance,
        "cleared": True,
        "source": "enablebanking",
    }


def resolve_enablebanking_payload_filename(
    acc: Dict[str, Any],
    overrides: Optional[Dict[str, str]] = None,
) -> str:
    acc_id = acc.get("uid") or acc.get("account_id") or acc.get("id") or ""
    name = acc.get("name") or acc.get("product") or ""
    institution = acc.get("aspsp_name") or acc.get("institution") or ""
    iban = acc.get("iban") or ""
    last4 = acc.get("last4") or (iban[-4:] if len(iban) >= 4 else "")
    return resolve_payload_filename(
        "enablebanking",
        overrides,
        account_id=acc_id,
        institution=institution,
        name=name,
        last4=last4,
    )


def sync_enablebanking(
    config: Dict[str, Any],
    payloads_dir: str,
    days_back: int = 45,
    dry_run: bool = False,
) -> Dict[str, Any]:
    eb_cfg = config.get("enablebanking") or {}
    app_id = (eb_cfg.get("app_id") or "").strip()
    key_path = (eb_cfg.get("key_path") or "").strip()
    accounts = eb_cfg.get("accounts") or []
    overrides: Dict[str, str] = {
        **(config.get("account_payload_map") or {}),
        **(eb_cfg.get("account_payload_map") or {}),
    }

    if not app_id or not key_path or not accounts:
        return {
            "enabled": False,
            "reason": "Missing enablebanking.app_id, key_path, or authorized accounts",
        }

    try:
        jwt_token = build_enablebanking_jwt(app_id, key_path)
    except Exception as e:
        return {"enabled": True, "error": f"JWT signing failed: {e}"}

    date_from = (
        datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days_back)
    ).strftime("%Y-%m-%d")

    results = []
    total_added = 0
    for acc in accounts:
        uid = acc.get("uid") or acc.get("account_id") or acc.get("id")
        if not uid:
            continue
        acc_label = f"{acc.get('aspsp_name', 'EU Bank')} - {acc.get('name', uid)}"
        try:
            raw_txs = fetch_enablebanking_transactions(jwt_token, uid, date_from=date_from)
            normalized = []
            for t in raw_txs:
                nt = normalize_enablebanking_tx(t)
                if nt:
                    normalized.append(nt)

            fname = resolve_enablebanking_payload_filename(acc, overrides)
            payload_path = os.path.join(payloads_dir, fname)
            stats = merge_into_payload(payload_path, normalized, dry_run=dry_run)
            total_added += stats["added"]
            results.append({
                "account": acc_label,
                "account_uid": uid,
                "payload_file": fname,
                **stats,
            })
        except urllib.error.HTTPError as e:
            results.append({
                "account": acc_label,
                "account_uid": uid,
                "error": f"HTTP {e.code}: {e.read().decode('utf-8', errors='ignore')}",
            })
        except Exception as e:
            results.append({
                "account": acc_label,
                "account_uid": uid,
                "error": str(e),
            })

    return {
        "enabled": True,
        "total_added": total_added,
        "accounts": results,
    }
