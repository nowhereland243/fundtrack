#!/usr/bin/env python3
"""
FundTrack AI Inbox & Deterministic Patch Protocol (`fundtrack-patch` + `fundtrack-claims`).

Allows Claude / ChatGPT / Gemini responses to emit structured fenced blocks:
  - ```fundtrack-patch ... ```: safe, validated state mutations (reclassify,
    tag_life_moment, watch_next_bill, dismiss_alert).
  - ```fundtrack-claims ... ```: numeric claims verified deterministically against
    `analytics_data.json` so LLMs never hallucinate totals or deltas.
"""

from __future__ import annotations

import datetime
import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple

try:
    from backend.build_spending_data import (
        build_spending_data,
        get_config_paths,
        load_json_safe,
        normalize_payee_key,
        save_json,
    )
    from backend.generate_analytics_data import generate_analytics_data
    from backend.insights import (
        compute_spending_baseline,
        compute_subscriptions_and_leaks,
    )
    from backend.security import (
        sanitize_untrusted_text,
        validate_category,
        validate_payee,
        validate_tx_id,
    )
except ImportError:
    from build_spending_data import (
        build_spending_data,
        get_config_paths,
        load_json_safe,
        normalize_payee_key,
        save_json,
    )
    from generate_analytics_data import generate_analytics_data
    from insights import (
        compute_spending_baseline,
        compute_subscriptions_and_leaks,
    )
    from security import (
        sanitize_untrusted_text,
        validate_category,
        validate_payee,
        validate_tx_id,
    )

MAX_INPUT_TEXT_BYTES = 128 * 1024  # 128 KiB
MAX_PATCH_OPS = 50
MAX_CLAIMS = 30
VALID_PATCH_OPS = frozenset({
    "reclassify",
    "tag_life_moment",
    "watch_next_bill",
    "dismiss_alert",
})
VALID_WATCH_ACTIONS = frozenset({"cancel", "downgrade", "monitor", "dispute"})

_FENCED_BLOCK_RE = re.compile(
    r"```(fundtrack-patch|fundtrack-claims)\s*\n(.*?)```",
    re.DOTALL | re.IGNORECASE,
)


def _utc_now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()


def _alert_state_path(sorter_dir: str) -> str:
    return os.path.join(sorter_dir, "alert_state.json")


def load_alert_state(sorter_dir: str) -> Dict[str, Any]:
    """Load persisted alert state (`dismissed`, `watchedBills`, `lifeMoments`)."""
    raw = load_json_safe(_alert_state_path(sorter_dir), {})
    if not isinstance(raw, dict):
        raw = {}
    return {
        "dismissed": list(raw.get("dismissed") or []),
        "watchedBills": dict(raw.get("watchedBills") or {}),
        "lifeMoments": dict(raw.get("lifeMoments") or {}),
    }


def save_alert_state(sorter_dir: str, state: Dict[str, Any]) -> None:
    os.makedirs(sorter_dir, exist_ok=True)
    save_json(_alert_state_path(sorter_dir), state)


def parse_fenced_blocks(text: str) -> Dict[str, Any]:
    """Extract and parse ```fundtrack-patch and ```fundtrack-claims JSON blocks."""
    if not isinstance(text, str):
        raise ValueError("Input text must be a string")
    if len(text.encode("utf-8")) > MAX_INPUT_TEXT_BYTES:
        raise ValueError("Input text exceeds 128 KiB limit")

    patches: List[Dict[str, Any]] = []
    claims: List[Dict[str, Any]] = []
    errors: List[str] = []

    for match in _FENCED_BLOCK_RE.finditer(text):
        block_type = match.group(1).lower()
        body = match.group(2).strip()
        if not body:
            continue
        try:
            parsed = json.loads(body)
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in {block_type} block: {exc.msg}")
            continue

        items = parsed if isinstance(parsed, list) else (
            parsed.get("operations") if block_type == "fundtrack-patch" and isinstance(parsed, dict) and isinstance(parsed.get("operations"), list)
            else parsed.get("claims") if block_type == "fundtrack-claims" and isinstance(parsed, dict) and isinstance(parsed.get("claims"), list)
            else [parsed]
        )

        for item in items:
            if not isinstance(item, dict):
                errors.append(f"Ignored non-object item inside {block_type}")
                continue
            if block_type == "fundtrack-patch":
                if len(patches) < MAX_PATCH_OPS:
                    patches.append(item)
            else:
                if len(claims) < MAX_CLAIMS:
                    claims.append(item)

    return {
        "patches": patches,
        "claims": claims,
        "errors": errors,
    }


def apply_patch_operations(
    operations: List[Dict[str, Any]],
    sorter_dir: str,
    *,
    data_dir: Optional[str] = None,
    rules_file: Optional[str] = None,
    allow_writes: bool = True,
    rebuild_analytics: bool = True,
) -> Dict[str, Any]:
    """Validate and apply a list of `fundtrack-patch` operations."""
    if not allow_writes:
        raise PermissionError("Write operations are disabled")
    if not isinstance(operations, list) or not operations:
        raise ValueError("Provide a non-empty list of patch operations")
    if len(operations) > MAX_PATCH_OPS:
        raise ValueError(f"Too many operations (max {MAX_PATCH_OPS})")

    resolved_data_dir, resolved_sorter_dir, resolved_rules_file = get_config_paths()
    target_sorter = sorter_dir or resolved_sorter_dir
    target_data = data_dir or resolved_data_dir
    target_rules = rules_file or resolved_rules_file
    os.makedirs(target_sorter, exist_ok=True)

    overrides_path = os.path.join(target_sorter, "manual_overrides.json")
    overrides = load_json_safe(overrides_path, {"by_tx_id": {}, "by_payee": {}})
    by_tx_id = overrides.setdefault("by_tx_id", {})
    by_payee = overrides.setdefault("by_payee", {})

    alert_state = load_alert_state(target_sorter)
    applied: List[Dict[str, Any]] = []
    needs_rebuild = False
    state_changed = False

    for idx, raw_op in enumerate(operations):
        if not isinstance(raw_op, dict):
            raise ValueError(f"Operation at index {idx} must be an object")
        op_type = str(raw_op.get("op") or raw_op.get("type") or "").strip().lower()
        if op_type not in VALID_PATCH_OPS:
            raise ValueError(f"Unsupported patch op '{op_type}'")

        if op_type == "reclassify":
            category = validate_category(raw_op.get("category"))
            tx_id = validate_tx_id(raw_op.get("tx_id") or raw_op.get("txId"))
            payee = validate_payee(raw_op.get("payee"))
            apply_to_payee = bool(raw_op.get("apply_to_payee") or raw_op.get("applyToPayee"))
            if not tx_id and not payee:
                raise ValueError("reclassify requires 'tx_id' or 'payee'")
            if tx_id:
                by_tx_id[tx_id] = category
            if payee and (apply_to_payee or not tx_id):
                norm = normalize_payee_key(payee)
                if norm:
                    by_payee[norm] = category
            needs_rebuild = True
            applied.append({"op": "reclassify", "tx_id": tx_id, "payee": payee, "category": category})

        elif op_type == "tag_life_moment":
            tx_id = validate_tx_id(raw_op.get("tx_id") or raw_op.get("txId"))
            if not tx_id:
                raise ValueError("tag_life_moment requires 'tx_id'")
            enabled = bool(raw_op.get("enabled", True))
            label = sanitize_untrusted_text(str(raw_op.get("label") or "Life Moment"), 80) or "Life Moment"
            if enabled:
                alert_state["lifeMoments"][tx_id] = {"label": label, "updatedAt": _utc_now_iso()}
            else:
                alert_state["lifeMoments"].pop(tx_id, None)
            state_changed = True
            applied.append({"op": "tag_life_moment", "tx_id": tx_id, "enabled": enabled, "label": label})

        elif op_type == "watch_next_bill":
            merchant = validate_payee(raw_op.get("merchant") or raw_op.get("payee"))
            if not merchant:
                raise ValueError("watch_next_bill requires 'merchant'")
            key = normalize_payee_key(merchant)
            action = str(raw_op.get("action") or "cancel").strip().lower()
            if action not in VALID_WATCH_ACTIONS:
                action = "monitor"
            expected_amt = raw_op.get("expected_amount") if "expected_amount" in raw_op else raw_op.get("expectedAmount")
            amt_val = round(float(expected_amt), 2) if expected_amt is not None else None
            enabled = bool(raw_op.get("enabled", True))
            if enabled:
                alert_state["watchedBills"][key] = {
                    "merchant": sanitize_untrusted_text(merchant, 120),
                    "expectedAmount": amt_val,
                    "action": action,
                    "createdAt": _utc_now_iso(),
                }
            else:
                alert_state["watchedBills"].pop(key, None)
            state_changed = True
            applied.append({"op": "watch_next_bill", "merchant": merchant, "action": action, "enabled": enabled})

        elif op_type == "dismiss_alert":
            alert_id = sanitize_untrusted_text(str(raw_op.get("alert_id") or raw_op.get("alertId") or ""), 80)
            if not alert_id:
                raise ValueError("dismiss_alert requires 'alert_id'")
            if alert_id not in alert_state["dismissed"]:
                alert_state["dismissed"].append(alert_id)
            state_changed = True
            applied.append({"op": "dismiss_alert", "alert_id": alert_id})

    if needs_rebuild:
        save_json(overrides_path, overrides)
        if rebuild_analytics and os.path.isdir(target_data):
            build_spending_data(data_dir=target_data, sorter_dir=target_sorter, rules_file=target_rules)
            generate_analytics_data(sorter_dir=target_sorter, rules_file=target_rules)

    if state_changed:
        save_alert_state(target_sorter, alert_state)

    return {
        "appliedCount": len(applied),
        "applied": applied,
        "rebuilt": needs_rebuild and rebuild_analytics,
        "alertState": alert_state,
    }


def verify_claims(
    claims: List[Dict[str, Any]],
    analytics_data: Dict[str, Any],
    tolerance_usd: float = 1.0,
) -> Dict[str, Any]:
    """
    Deterministic math referee verifying LLM numeric claims against `analytics_data.json`.

    Supported claim metrics:
      - `total_spend` (optional `period` / `category`)
      - `monthly_average` (optional `period` / `category`)
      - `category_spend` (`category`, optional `period`)
      - `subscription_count` / `subscription_annual`
    """
    if not isinstance(claims, list):
        raise ValueError("claims must be a list")

    baseline = compute_spending_baseline(analytics_data, month=None, exclude_outliers=False)
    subs = compute_subscriptions_and_leaks(analytics_data)

    results: List[Dict[str, Any]] = []
    verified_count = 0
    mismatch_count = 0

    for idx, claim in enumerate(claims[:MAX_CLAIMS]):
        if not isinstance(claim, dict):
            continue
        metric = str(claim.get("metric") or "").strip().lower()
        period = str(claim.get("period") or "all").strip()
        category = str(claim.get("category") or "").strip()
        claimed_raw = claim.get("value") if "value" in claim else claim.get("claimed")
        try:
            claimed_val = round(float(claimed_raw), 2)
        except (TypeError, ValueError):
            results.append({
                "index": idx,
                "metric": metric or "unknown",
                "status": "invalid",
                "reason": "Missing numeric value",
            })
            mismatch_count += 1
            continue

        actual_val: Optional[float] = None
        period_data = (
            baseline
            if period == "all"
            else compute_spending_baseline(analytics_data, month=period, exclude_outliers=False)
        )

        cat_list = period_data.get("categories") or period_data.get("topCategories") or []
        if metric == "total_spend":
            if category:
                cat_row = next((c for c in cat_list if c["name"].lower() == category.lower()), None)
                actual_val = float(cat_row["amount"]) if cat_row else 0.0
            else:
                actual_val = float(period_data.get("totalSpend", 0.0))
        elif metric == "monthly_average":
            if category:
                cat_row = next((c for c in cat_list if c["name"].lower() == category.lower()), None)
                months_cnt = max(1, int((period_data.get("scope") or {}).get("monthsCount") or 1))
                actual_val = round((float(cat_row["amount"]) / months_cnt), 2) if cat_row else 0.0
            else:
                actual_val = float(period_data.get("monthlyAvg", period_data.get("avgMonthlySpend", 0.0)))
        elif metric == "category_spend":
            cat_row = next((c for c in cat_list if c["name"].lower() == category.lower()), None)
            actual_val = float(cat_row["amount"]) if cat_row else 0.0
        elif metric == "subscription_count":
            actual_val = float(subs.get("subscriptionCount", subs.get("activeCount", 0)))
        elif metric == "subscription_annual":
            actual_val = float(subs.get("annualizedTotal", subs.get("totalAnnualRunRate", 0.0)))
        else:
            results.append({
                "index": idx,
                "metric": metric or "unknown",
                "claimed": claimed_val,
                "status": "unsupported",
                "reason": f"Unsupported metric '{metric}'",
            })
            continue

        actual_rounded = round(actual_val, 2)
        diff = round(abs(claimed_val - actual_rounded), 2)
        tol = 0.0 if metric == "subscription_count" else max(0.01, float(tolerance_usd))
        ok = diff <= tol
        if ok:
            verified_count += 1
        else:
            mismatch_count += 1

        results.append({
            "index": idx,
            "metric": metric,
            "period": period,
            "category": category or None,
            "claimed": claimed_val,
            "actual": actual_rounded,
            "diff": diff,
            "status": "verified" if ok else "mismatch",
        })

    return {
        "totalClaims": len(results),
        "verifiedCount": verified_count,
        "mismatchCount": mismatch_count,
        "allVerified": mismatch_count == 0 and verified_count > 0,
        "results": results,
    }
