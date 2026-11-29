"""
Local CSV Drop-In Adapter ($0/yr, 100% Offline, Zero Bank Credentials)
Auto-detects Chase, Amex, BoA, and generic CSV bank exports placed in `imports/`,
normalizes them into `parsed_payloads/*.json`, and deduplicates cleanly.
"""

import csv
import datetime
import glob
import os
import re
from typing import Any, Dict, List, Optional

try:
    from .common import merge_into_payload, resolve_payload_filename
except ImportError:
    from common import merge_into_payload, resolve_payload_filename


def _parse_date(val: str) -> Optional[str]:
    val = (val or "").strip()
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y", "%Y/%m/%d"):
        try:
            return datetime.datetime.strptime(val, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _parse_amount_cents(val: str, invert: bool = False) -> Optional[int]:
    if val is None:
        return None
    cleaned = re.sub(r"[,$\s]", "", str(val))
    if not cleaned:
        return None
    try:
        num = float(cleaned)
        if invert:
            num = -num
        return int(round(num * 100))
    except ValueError:
        return None


def _detect_and_parse_csv(filepath: str) -> List[Dict[str, Any]]:
    rows = []
    with open(filepath, "r", encoding="utf-8-sig", errors="ignore") as f:
        # Skip leading metadata lines (e.g. BoA summary headers) until we hit a header row
        lines = f.readlines()

    header_idx = 0
    for i, line in enumerate(lines[:15]):
        low = line.lower()
        if ("date" in low) and ("amount" in low or "debit" in low) and ("description" in low or "payee" in low):
            header_idx = i
            break

    reader = csv.DictReader(lines[header_idx:])
    if not reader.fieldnames:
        return rows

    fields_lower = {k.strip().lower(): k for k in reader.fieldnames if k}
    fname_lower = os.path.basename(filepath).lower()

    # Amex CSV exports often have positive numbers for charges ("Amount" > 0 = expense)
    is_amex_positive_expense = "amex" in fname_lower or (
        "extended details" in fields_lower and "appears on your statement as" in fields_lower
    )

    date_col = (
        fields_lower.get("transaction date")
        or fields_lower.get("posting date")
        or fields_lower.get("date")
    )
    desc_col = (
        fields_lower.get("description")
        or fields_lower.get("payee")
        or fields_lower.get("appears on your statement as")
    )
    amount_col = fields_lower.get("amount")
    debit_col = fields_lower.get("debit")
    credit_col = fields_lower.get("credit")

    for r in reader:
        if not date_col or not desc_col:
            continue
        date_str = _parse_date(r.get(date_col, ""))
        if not date_str:
            continue

        payee = (r.get(desc_col) or "").strip()
        if not payee:
            continue

        amt_cents = None
        if amount_col and r.get(amount_col):
            amt_cents = _parse_amount_cents(r[amount_col], invert=is_amex_positive_expense)
        elif debit_col or credit_col:
            d_val = _parse_amount_cents(r.get(debit_col, ""), invert=True) if debit_col else None
            c_val = _parse_amount_cents(r.get(credit_col, ""), invert=False) if credit_col else None
            amt_cents = d_val if d_val is not None else c_val

        if amt_cents is None:
            continue

        rows.append({
            "date": date_str,
            "amount": amt_cents,
            "payee_name": payee,
            "imported_payee": payee,
            "notes": f"CSV import ({os.path.basename(filepath)})",
            "cleared": True,
            "source": "csv",
        })

    return rows


def resolve_csv_payload_filename(
    filename: str,
    overrides: Optional[Dict[str, str]] = None,
) -> str:
    base = os.path.basename(filename)
    stem = os.path.splitext(base)[0]
    return resolve_payload_filename(
        "csv",
        overrides,
        name=stem,
        raw_filename=base,
    )


def sync_csv_imports(
    imports_dir: str,
    payloads_dir: str,
    overrides: Optional[Dict[str, str]] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    if not os.path.exists(imports_dir):
        return {"enabled": True, "total_added": 0, "files": []}

    csv_files = sorted(glob.glob(os.path.join(imports_dir, "*.csv")))
    results = []
    total_added = 0

    for fp in csv_files:
        base = os.path.basename(fp)
        target_payload = resolve_csv_payload_filename(base, overrides)

        parsed = _detect_and_parse_csv(fp)
        payload_path = os.path.join(payloads_dir, target_payload)
        stats = merge_into_payload(payload_path, parsed, dry_run=dry_run)
        total_added += stats["added"]
        results.append({
            "csv_file": base,
            "payload_file": target_payload,
            **stats,
        })

    return {"enabled": True, "total_added": total_added, "files": results}
