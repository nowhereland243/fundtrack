#!/usr/bin/env python3
"""
FundTrack Backend ETL: Build Monthly Spending Ledger
Auto-discovers `*_payload.json` bank payloads, filters internal transfers,
classifies transactions via config-driven rules + optional Gemini AI fallback,
and writes `monthly_spending.json` sorted latest-month-first (YYYY-MM descending).
"""

import glob
import json
import os
import re
import urllib.error
import urllib.request
from collections import defaultdict
from typing import Any, Dict, List, Optional, Tuple


BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_RULES_EXAMPLE = os.path.join(BACKEND_DIR, "rules.example.json")

ACRONYM_MAP = {
    "boa": "BoA",
    "amex": "Amex",
    "hsbc": "HSBC",
    "td": "TD",
    "pnc": "PNC",
    "usaa": "USAA",
    "rbc": "RBC",
    "usd": "USD",
    "ach": "ACH",
}


def get_config_paths() -> Tuple[str, str, str]:
    """Resolve data, sorter, and rules paths from environment variables."""
    data_dir = os.environ.get("FUNDTRACK_DATA_DIR", "./data/parsed_payloads")
    sorter_dir = os.environ.get("FUNDTRACK_SORTER_DIR", "./data/sorter")
    env_rules = os.environ.get("FUNDTRACK_RULES_FILE", "").strip()
    if env_rules:
        rules_file = env_rules
    else:
        sorter_rules = os.path.join(sorter_dir, "confirmed_rules.json")
        rules_file = sorter_rules if os.path.exists(sorter_rules) else DEFAULT_RULES_EXAMPLE
    return data_dir, sorter_dir, rules_file


def load_json_safe(path: str, default: Any) -> Any:
    """Load JSON file if it exists, otherwise return default."""
    if not path or not os.path.exists(path):
        return default
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path: str, data: Any) -> None:
    """Write JSON atomically-friendly with UTF-8 encoding."""
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def load_rules_config(rules_file: str) -> Dict[str, Any]:
    """
    Load rules configuration, supporting both structured config dicts
    (like `rules.example.json`) and legacy confirmed-rules arrays.
    """
    base_cfg = load_json_safe(DEFAULT_RULES_EXAMPLE, {})
    loaded = load_json_safe(rules_file, None)

    if loaded is None:
        return base_cfg

    if isinstance(loaded, list):
        # Legacy confirmed_rules.json list merged on top of example defaults
        merged = dict(base_cfg)
        merged["confirmed_rules"] = loaded
        return merged

    if isinstance(loaded, dict):
        merged = dict(base_cfg)
        for key in (
            "account_map",
            "transfer_exclusions",
            "non_consumer_categories",
            "default_category",
            "category_rules",
            "category_metadata",
            "confirmed_rules",
        ):
            if key in loaded and loaded[key] is not None:
                merged[key] = loaded[key]
        return merged

    return base_cfg


def humanize_account_slug(filename: str, account_map: Dict[str, str]) -> str:
    """Resolve account display name from `account_map` or humanize filename slug."""
    basename = os.path.basename(filename)
    slug = basename[:-len("_payload.json")] if basename.endswith("_payload.json") else os.path.splitext(basename)[0]

    if basename in account_map:
        return account_map[basename]
    if slug in account_map:
        return account_map[slug]

    parts = [p for p in re.split(r"[_\-]+", slug) if p]
    if not parts:
        return "Primary Account"
    formatted = []
    for part in parts:
        low = part.lower()
        if low in ACRONYM_MAP:
            formatted.append(ACRONYM_MAP[low])
        elif part.isdigit():
            formatted.append(f"({part})")
        else:
            formatted.append(part.capitalize())
    return " ".join(formatted)


def normalize_payee_key(payee: str) -> str:
    """Normalize payee string for override and AI cache lookup."""
    return re.sub(r"\s+", " ", (payee or "").strip().lower())


def match_confirmed_rule(comb: str, confirmed_rules: List[Dict[str, Any]]) -> Optional[str]:
    """Check explicit user-confirmed rule entries."""
    for rule in confirmed_rules:
        if not isinstance(rule, dict):
            continue
        cat = rule.get("category")
        if not cat:
            continue
        kw = str(rule.get("keyword", "")).lower().strip()
        rk = str(rule.get("raw_key", "")).lower().strip()
        notes_list = [str(n).lower().strip() for n in (rule.get("notes") or []) if n]

        if kw and len(kw) >= 3 and kw in comb:
            return cat
        if rk and len(rk) >= 3 and rk in comb:
            return cat
        for note in notes_list:
            if len(note) >= 3 and note in comb:
                return cat
    return None


def match_category_rules(comb: str, category_rules: Dict[str, Any]) -> Optional[str]:
    """
    Match transaction text against config-driven category_rules.
    Supports `exclude_keywords` (e.g. excluding museum gift shops/cafes from Philanthropy)
    and prefers the longest matching keyword to resolve overlaps cleanly
    (e.g. 'uber eats' -> Takeouts over 'uber' -> Local Travel - Private).
    """
    best_cat: Optional[str] = None
    best_len = 0

    for cat, spec in category_rules.items():
        if isinstance(spec, list):
            keywords = spec
            excludes = []
        elif isinstance(spec, dict):
            keywords = spec.get("keywords") or []
            excludes = spec.get("exclude_keywords") or []
        else:
            continue

        if any(ex.lower() in comb for ex in excludes if ex):
            continue

        for kw in keywords:
            kw_low = str(kw).lower().strip()
            if kw_low and kw_low in comb and len(kw_low) > best_len:
                best_cat = cat
                best_len = len(kw_low)

    return best_cat


_AI_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_AI_PHONE_RE = re.compile(r"(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}")
_AI_ADDR_RE = re.compile(
    r"\b\d{1,6}\s+[A-Za-z0-9.\- ]{2,40}\b(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane|Dr|Drive|Ct|Court|Way|Pl|Place)\b\.?",
    re.IGNORECASE,
)
_AI_CARD_SUFFIX_RE = re.compile(r"(?:\(|\*|#|POS_)\d{4,}\)?", re.IGNORECASE)


def _redact_for_ai(text: str) -> str:
    """Strip emails, phone numbers, street addresses, and card/account suffixes before BYO-API calls."""
    cleaned = _AI_EMAIL_RE.sub("[REDACTED_EMAIL]", str(text or ""))
    cleaned = _AI_PHONE_RE.sub("[REDACTED_PHONE]", cleaned)
    cleaned = _AI_ADDR_RE.sub("[REDACTED_ADDR]", cleaned)
    cleaned = _AI_CARD_SUFFIX_RE.sub("[REDACTED]", cleaned)
    return re.sub(r"\s{2,}", " ", cleaned).strip() or "Unknown"


def _build_classify_prompt(
    unknown_payees: List[Tuple[str, str]],
    valid_categories: List[str],
) -> Tuple[str, Dict[str, str]]:
    batch = unknown_payees[:40]
    if len(unknown_payees) > 40:
        print(
            f"[AI] Classifying first 40 of {len(unknown_payees)} unknown merchants; "
            f"remaining {len(unknown_payees) - 40} will use default category until next run."
        )
    key_map: Dict[str, str] = {}
    items_payload = []
    for idx, (norm_key, desc) in enumerate(batch, start=1):
        temp_key = f"m_{idx}"
        key_map[temp_key] = norm_key
        items_payload.append({"key": temp_key, "description": _redact_for_ai(desc)[:140]})
    prompt = (
        "Classify each merchant description into exactly ONE category from this list:\n"
        f"{json.dumps(valid_categories)}\n\n"
        "Rules:\n"
        "- Use 'Philanthropy' ONLY for tax-deductible museums, art foundations, cultural non-profits, "
        "and charitable donations (NEVER museum gift shops, bookstores, or cafes).\n"
        "- Use 'Transfer / Payment' for internal bank transfers, credit card payments, or autopays.\n"
        "- Respond ONLY with a valid JSON object mapping each `key` to its category string.\n\n"
        f"Items:\n{json.dumps(items_payload, ensure_ascii=False)}"
    )
    return prompt, key_map


def _parse_classify_json(
    text: str,
    valid_categories: List[str],
    key_map: Optional[Dict[str, str]] = None,
) -> Dict[str, str]:
    cleaned = (text or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", cleaned, flags=re.IGNORECASE | re.DOTALL).strip()
    if not cleaned:
        return {}
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        return {}
    allowed = set(valid_categories) | {"Transfer / Payment"}
    if key_map is None:
        return {k: v for k, v in parsed.items() if isinstance(v, str) and v in allowed}
    return {
        key_map[k]: v
        for k, v in parsed.items()
        if k in key_map and isinstance(v, str) and v in allowed
    }


def call_gemini_classify(
    unknown_payees: List[Tuple[str, str]],
    valid_categories: List[str],
    api_key: str,
) -> Dict[str, str]:
    """
    Optional Gemini AI classification for unmapped merchants.
    Returns mapping of normalized_payee -> category. Gracefully returns {} on any failure.
    """
    if not api_key or not unknown_payees:
        return {}

    model = os.environ.get("FUNDTRACK_GEMINI_MODEL", "gemini-2.5-flash")
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    prompt, key_map = _build_classify_prompt(unknown_payees, valid_categories)

    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.0,
            "responseMimeType": "application/json",
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=body,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        text = (
            raw.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
            .strip()
        )
        return _parse_classify_json(text, valid_categories, key_map=key_map)
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError, IndexError) as exc:
        print(f"[AI Fallback] Gemini classification unavailable ({exc}); using rule-only fallback.")
        return {}


def call_anthropic_classify(
    unknown_payees: List[Tuple[str, str]],
    valid_categories: List[str],
    api_key: str,
) -> Dict[str, str]:
    """Optional Anthropic Claude classification for unmapped merchants."""
    if not api_key or not unknown_payees:
        return {}

    model = os.environ.get("FUNDTRACK_ANTHROPIC_MODEL", "claude-haiku-4-5-20251001")
    endpoint = "https://api.anthropic.com/v1/messages"
    prompt, key_map = _build_classify_prompt(unknown_payees, valid_categories)

    body = json.dumps({
        "model": model,
        "max_tokens": 1024,
        "temperature": 0.0,
        "messages": [{"role": "user", "content": prompt}],
    }).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=body,
        headers={
            "Content-Type": "application/json",
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        blocks = raw.get("content") or []
        text = "".join(str(b.get("text", "")) for b in blocks if isinstance(b, dict)).strip()
        return _parse_classify_json(text, valid_categories, key_map=key_map)
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError, IndexError) as exc:
        print(f"[AI Fallback] Anthropic classification unavailable ({exc}); using rule-only fallback.")
        return {}


def call_openai_classify(
    unknown_payees: List[Tuple[str, str]],
    valid_categories: List[str],
    api_key: str,
) -> Dict[str, str]:
    """Optional OpenAI classification for unmapped merchants."""
    if not api_key or not unknown_payees:
        return {}

    model = os.environ.get("FUNDTRACK_OPENAI_MODEL", "gpt-4o-mini")
    endpoint = "https://api.openai.com/v1/chat/completions"
    prompt, key_map = _build_classify_prompt(unknown_payees, valid_categories)

    body = json.dumps({
        "model": model,
        "temperature": 0.0,
        "response_format": {"type": "json_object"},
        "messages": [{"role": "user", "content": prompt}],
    }).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        text = (
            raw.get("choices", [{}])[0]
            .get("message", {})
            .get("content", "")
            .strip()
        )
        return _parse_classify_json(text, valid_categories, key_map=key_map)
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError, IndexError) as exc:
        print(f"[AI Fallback] OpenAI classification unavailable ({exc}); using rule-only fallback.")
        return {}


def classify_unknown_payees(
    unknown_payees: List[Tuple[str, str]],
    valid_categories: List[str],
) -> Dict[str, str]:
    """Route unknown-merchant classification across Gemini, Anthropic, or OpenAI BYO-API keys."""
    if not unknown_payees:
        return {}

    provider = os.environ.get("FUNDTRACK_AI_PROVIDER", "auto").strip().lower()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    anthropic_key = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()

    if provider == "gemini":
        return call_gemini_classify(unknown_payees, valid_categories, gemini_key)
    if provider == "anthropic":
        return call_anthropic_classify(unknown_payees, valid_categories, anthropic_key)
    if provider == "openai":
        return call_openai_classify(unknown_payees, valid_categories, openai_key)

    # Auto-select first configured BYO-API key
    if gemini_key:
        return call_gemini_classify(unknown_payees, valid_categories, gemini_key)
    if anthropic_key:
        return call_anthropic_classify(unknown_payees, valid_categories, anthropic_key)
    if openai_key:
        return call_openai_classify(unknown_payees, valid_categories, openai_key)
    return {}


def build_spending_data(
    data_dir: Optional[str] = None,
    sorter_dir: Optional[str] = None,
    rules_file: Optional[str] = None,
) -> Dict[str, Any]:
    """Run full ETL over `*_payload.json` files and persist `monthly_spending.json`."""
    default_data_dir, default_sorter_dir, default_rules_file = get_config_paths()
    data_dir = data_dir or default_data_dir
    sorter_dir = sorter_dir or default_sorter_dir
    rules_file = rules_file or default_rules_file

    os.makedirs(sorter_dir, exist_ok=True)
    cfg = load_rules_config(rules_file)

    transfer_exclusions = [str(k).lower() for k in (cfg.get("transfer_exclusions") or []) if k]
    non_consumer_cats = set(cfg.get("non_consumer_categories") or [
        "Transfer / Payment",
        "Income",
        "Pass-Through",
        "Pass-Through (Not My Bill)",
        "Starting Balances",
    ])
    account_map = cfg.get("account_map") or {}
    category_rules = cfg.get("category_rules") or {}
    confirmed_rules = cfg.get("confirmed_rules") or []
    default_category = cfg.get("default_category", "Shopping")

    overrides_path = os.path.join(sorter_dir, "manual_overrides.json")
    overrides = load_json_safe(overrides_path, {"by_tx_id": {}, "by_payee": {}})
    by_tx_id = overrides.get("by_tx_id") or {}
    by_payee = {normalize_payee_key(k): v for k, v in (overrides.get("by_payee") or {}).items()}

    ai_cache_path = os.path.join(sorter_dir, "ai_learned_rules.json")
    ai_cache = load_json_safe(ai_cache_path, {})

    payload_files = sorted(glob.glob(os.path.join(data_dir, "*_payload.json")))
    if not payload_files:
        print(f"[Build] No *_payload.json files found in {data_dir}.")

    staged_records: List[Dict[str, Any]] = []
    unknown_payees_map: Dict[str, str] = {}
    total_parsed = 0

    for fpath in payload_files:
        acc_name = humanize_account_slug(fpath, account_map)
        items = load_json_safe(fpath, [])
        if not isinstance(items, list):
            continue

        for idx, it in enumerate(items):
            total_parsed += 1
            amt_cents = it.get("amount", 0)
            if amt_cents is None or amt_cents >= 0:
                continue  # Skip inflows / credits / zero rows

            amt_dollars = round(abs(float(amt_cents)) / 100.0, 2)
            p_name = (it.get("payee_name") or it.get("imported_payee") or it.get("payee") or "Unknown").strip()
            notes = (it.get("notes") or "").strip()
            date = str(it.get("date") or "").strip()
            if len(date) < 7:
                continue
            month = date[:7]
            tx_id = str(it.get("id") or it.get("external_id") or f"tx_{len(staged_records) + 1}")
            comb = f"{p_name} {notes}".lower()
            norm_payee = normalize_payee_key(p_name)

            # 1. Explicit transfer / internal payment exclusions
            if any(kw in comb for kw in transfer_exclusions):
                continue

            # 2. Manual overrides (by tx_id first, then by payee)
            category: Optional[str] = None
            if tx_id in by_tx_id:
                category = by_tx_id[tx_id]
            elif norm_payee in by_payee:
                category = by_payee[norm_payee]

            # 3. Confirmed rules
            if not category:
                category = match_confirmed_rule(comb, confirmed_rules)

            # 4. Config-driven category rules
            if not category:
                category = match_category_rules(comb, category_rules)

            # 5. Cached AI-learned rules
            if not category and norm_payee in ai_cache:
                category = ai_cache[norm_payee]

            # 6. Queue for optional BYO-API AI classification (redacted payee only, never raw notes)
            if not category:
                unknown_payees_map.setdefault(norm_payee, _redact_for_ai(p_name))

            staged_records.append({
                "id": tx_id,
                "date": date,
                "month": month,
                "payee": p_name,
                "norm_payee": norm_payee,
                "notes": notes,
                "account": acc_name,
                "amount": amt_dollars,
                "category": category,
            })

    # Optional BYO-API AI classification (Gemini / Anthropic / OpenAI) for remaining uncategorized merchants
    if unknown_payees_map:
        valid_cats = list(category_rules.keys())
        learned = classify_unknown_payees(list(unknown_payees_map.items()), valid_cats)
        if learned:
            ai_cache.update(learned)
            save_json(ai_cache_path, ai_cache)
            print(f"[AI] Learned {len(learned)} new merchant mappings -> {ai_cache_path}")

    # Aggregate into monthly_spending structure
    monthly_spending: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {
            "total": 0.0,
            "txCount": 0,
            "categories": defaultdict(lambda: {"amount": 0.0, "count": 0, "transactions": []}),
        }
    )

    total_consumer = 0
    for rec in staged_records:
        cat = rec["category"] or ai_cache.get(rec["norm_payee"]) or default_category
        if cat in non_consumer_cats:
            continue

        total_consumer += 1
        tx_entry = {
            "id": rec["id"],
            "date": rec["date"],
            "payee": rec["payee"],
            "account": rec["account"],
            "amount": rec["amount"],
        }
        if rec["notes"]:
            tx_entry["notes"] = rec["notes"]

        m_obj = monthly_spending[rec["month"]]
        m_obj["total"] = round(m_obj["total"] + rec["amount"], 2)
        m_obj["txCount"] += 1

        c_obj = m_obj["categories"][cat]
        c_obj["amount"] = round(c_obj["amount"] + rec["amount"], 2)
        c_obj["count"] += 1
        c_obj["transactions"].append(tx_entry)

    # Sort latest-month-first (YYYY-MM descending)
    formatted: Dict[str, Any] = {}
    for month in sorted(monthly_spending.keys(), reverse=True):
        m_data = monthly_spending[month]
        cats_arr = []
        for cat_name, c_info in m_data["categories"].items():
            cats_arr.append({
                "id": re.sub(r"[^a-z0-9]+", "_", cat_name.lower()).strip("_"),
                "name": cat_name,
                "amount": round(c_info["amount"], 2),
                "count": c_info["count"],
                "transactions": sorted(c_info["transactions"], key=lambda x: (x["date"], x["amount"]), reverse=True),
            })
        cats_arr.sort(key=lambda x: -x["amount"])
        formatted[month] = {
            "total": round(m_data["total"], 2),
            "txCount": m_data["txCount"],
            "categories": cats_arr,
        }

    output_path = os.path.join(sorter_dir, "monthly_spending.json")
    save_json(output_path, formatted)

    total_spend = round(sum(m["total"] for m in formatted.values()), 2)
    print(
        f"[Build] Processed {total_parsed} raw records -> {total_consumer} consumer txs "
        f"across {len(formatted)} months (Total: ${total_spend:,.2f}) -> {output_path}"
    )
    return formatted


def main() -> None:
    build_spending_data()


if __name__ == "__main__":
    main()
