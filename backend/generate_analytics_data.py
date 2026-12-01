#!/usr/bin/env python3
"""
FundTrack Backend Analytics Generator
Transforms `monthly_spending.json` into `analytics_data.json` matching the
exact frontend schema: summary, months, monthlyTrend, categories,
allTransactions, foodBreakdown, recurringSubscriptions, maslowPyramid,
topMerchants, and accounts.
"""

import calendar
import datetime
import json
import math
import os
from collections import defaultdict
from typing import Any, Dict, List, Optional, Tuple

try:
    from backend.build_spending_data import get_config_paths, load_json_safe, load_rules_config, save_json
except ImportError:
    from build_spending_data import get_config_paths, load_json_safe, load_rules_config, save_json


DEFAULT_CATEGORY_META: Dict[str, Tuple[int, str, bool]] = {
    "Groceries": (1, "Physiological", False),
    "Utility": (1, "Physiological", False),
    "House Keeping": (1, "Physiological", False),
    "Takeouts": (1, "Physiological", True),
    "Medical": (2, "Safety & Health", False),
    "Supplement": (2, "Safety & Health", False),
    "Health": (2, "Safety & Health", False),
    "Local Travel - Public": (2, "Safety & Health", False),
    "Daily Travel - Public": (2, "Safety & Health", False),
    "Store Bought Food": (3, "Love & Belonging", True),
    "Dining out": (3, "Love & Belonging", True),
    "Gifting": (3, "Love & Belonging", True),
    "Going Out": (3, "Love & Belonging", True),
    "Local Travel - Private": (4, "Esteem & Prestige", True),
    "On the looks": (4, "Esteem & Prestige", True),
    "Shopping": (4, "Esteem & Prestige", True),
    "Professional Services": (4, "Esteem & Prestige", False),
    "AI + Tech": (5, "Self-Actualization", True),
    "Vacation": (5, "Self-Actualization", True),
    "Philanthropy": (5, "Self-Actualization", True),
}

MASLOW_DEFINITIONS: Dict[int, Dict[str, str]] = {
    1: {
        "name": "Physiological",
        "title": "Level 1: Basic Physiological",
        "sub": "Groceries, residential utilities, household essentials & sustenance",
        "desc": "Groceries, residential utilities, household essentials & sustenance",
    },
    2: {
        "name": "Safety & Health",
        "title": "Level 2: Safety & Health",
        "sub": "Medical care, supplements, preventative wellness & public transit",
        "desc": "Medical care, supplements, preventative wellness & public transit",
    },
    3: {
        "name": "Love & Belonging",
        "title": "Level 3: Love & Belonging",
        "sub": "Social dining, artisan coffee, gatherings & family gifting",
        "desc": "Social dining, artisan coffee, gatherings & family gifting",
    },
    4: {
        "name": "Esteem & Prestige",
        "title": "Level 4: Esteem & Prestige",
        "sub": "Wardrobe, fitness, private rideshare & curated retail",
        "desc": "Wardrobe, fitness, private rideshare & curated retail",
    },
    5: {
        "name": "Self-Actualization",
        "title": "Level 5: Self-Actualization",
        "sub": "AI & developer tools, intentional travel & tax-deductible philanthropy",
        "desc": "AI & developer tools, intentional travel & tax-deductible philanthropy",
    },
}

FOOD_CATEGORIES = ("Groceries", "Takeouts", "Dining out", "Store Bought Food")
RECURRING_BASE_CATEGORIES = {"AI + Tech", "Utility", "Medical", "Health", "Supplement"}


def _pct(part: float, whole: float) -> float:
    return round((part / whole) * 100.0, 1) if whole > 0 else 0.0


def _days_in_month(month_str: str) -> int:
    try:
        year_s, mon_s = month_str.split("-")[:2]
        return calendar.monthrange(int(year_s), int(mon_s))[1]
    except (ValueError, IndexError):
        return 30


def _resolve_category_meta(category: str, custom_meta: Dict[str, Any]) -> Tuple[int, str, bool]:
    if category in custom_meta and isinstance(custom_meta[category], dict):
        entry = custom_meta[category]
        lvl = int(entry.get("maslowLevel", 4))
        name = str(entry.get("maslowName") or MASLOW_DEFINITIONS.get(lvl, {}).get("name", "Esteem & Prestige"))
        is_disc = bool(entry.get("isDiscretionary", True))
        return lvl, name, is_disc
    return DEFAULT_CATEGORY_META.get(category, (4, "Esteem & Prestige", True))


def generate_analytics_data(
    sorter_dir: Optional[str] = None,
    rules_file: Optional[str] = None,
) -> Dict[str, Any]:
    """Read `monthly_spending.json` and build `analytics_data.json`."""
    _, default_sorter_dir, default_rules_file = get_config_paths()
    sorter_dir = sorter_dir or default_sorter_dir
    rules_file = rules_file or default_rules_file

    monthly_path = os.path.join(sorter_dir, "monthly_spending.json")
    monthly_raw = load_json_safe(monthly_path, {})
    rules_cfg = load_rules_config(rules_file)
    custom_meta = rules_cfg.get("category_metadata") or {}

    all_transactions: List[Dict[str, Any]] = []
    months_list: List[Dict[str, Any]] = []
    monthly_trend: List[Dict[str, Any]] = []

    overall_cat_totals: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"amount": 0.0, "count": 0})
    maslow_totals: Dict[int, Dict[str, Any]] = {
        lvl: {"amount": 0.0, "count": 0, "categories": set()} for lvl in range(1, 6)
    }
    account_totals: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"totalSpent": 0.0, "txCount": 0, "months": set()}
    )
    merchant_totals: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"totalSpent": 0.0, "txCount": 0, "months": set(), "category": ""}
    )
    payee_month_amounts: Dict[str, Dict[str, List[float]]] = defaultdict(lambda: defaultdict(list))
    payee_sample_tx: Dict[str, Dict[str, Any]] = {}

    # Chronological ascending order for chart series (`months` & `monthlyTrend`)
    sorted_months = sorted(monthly_raw.keys())

    for month in sorted_months:
        m_info = monthly_raw[month] or {}
        m_total = 0.0
        m_tx_count = 0
        m_disc = 0.0
        m_fixed = 0.0
        m_maslow = {str(i): 0.0 for i in range(1, 6)}
        m_food = {cat: 0.0 for cat in FOOD_CATEGORIES}
        m_cats_summary: List[Dict[str, Any]] = []

        for cat_entry in m_info.get("categories") or []:
            cat_name = cat_entry.get("name") or "Shopping"
            maslow_lvl, maslow_name, is_disc = _resolve_category_meta(cat_name, custom_meta)
            cat_amount = 0.0
            cat_count = 0

            for tx in cat_entry.get("transactions") or []:
                amt = round(float(tx.get("amount", 0.0)), 2)
                payee = (tx.get("payee") or "Unknown").strip()
                account = (tx.get("account") or "Primary Account").strip()
                date = str(tx.get("date") or f"{month}-01")

                tx_record: Dict[str, Any] = {
                    "id": str(tx.get("id") or f"tx_{len(all_transactions) + 1}"),
                    "date": date,
                    "month": month,
                    "payee": payee,
                    "category": cat_name,
                    "maslowLevel": maslow_lvl,
                    "maslowName": maslow_name,
                    "account": account,
                    "amount": amt,
                    "isDiscretionary": is_disc,
                }
                if tx.get("notes"):
                    tx_record["notes"] = tx["notes"]

                all_transactions.append(tx_record)

                cat_amount += amt
                cat_count += 1
                m_total += amt
                m_tx_count += 1
                if is_disc:
                    m_disc += amt
                else:
                    m_fixed += amt

                m_maslow[str(maslow_lvl)] = round(m_maslow[str(maslow_lvl)] + amt, 2)
                if cat_name in m_food:
                    m_food[cat_name] = round(m_food[cat_name] + amt, 2)

                overall_cat_totals[cat_name]["amount"] += amt
                overall_cat_totals[cat_name]["count"] += 1

                maslow_totals[maslow_lvl]["amount"] += amt
                maslow_totals[maslow_lvl]["count"] += 1
                maslow_totals[maslow_lvl]["categories"].add(cat_name)

                account_totals[account]["totalSpent"] += amt
                account_totals[account]["txCount"] += 1
                account_totals[account]["months"].add(month)

                merchant_totals[payee]["totalSpent"] += amt
                merchant_totals[payee]["txCount"] += 1
                merchant_totals[payee]["months"].add(month)
                merchant_totals[payee]["category"] = cat_name

                payee_month_amounts[payee][month].append(amt)
                payee_sample_tx.setdefault(payee, tx_record)

            if cat_count > 0:
                m_cats_summary.append({
                    "name": cat_name,
                    "amount": round(cat_amount, 2),
                    "count": cat_count,
                })

        m_cats_summary.sort(key=lambda c: -c["amount"])
        top_cat = m_cats_summary[0] if m_cats_summary else {"name": "None", "amount": 0.0, "count": 0}
        days_in_mo = _days_in_month(month)
        food_total_m = round(sum(m_food.values()), 2)

        month_obj = {
            "month": month,
            "total": round(m_total, 2),
            "txCount": m_tx_count,
            "dailyAvg": round(m_total / days_in_mo, 2) if days_in_mo > 0 else 0.0,
            "discretionary": round(m_disc, 2),
            "fixed": round(m_fixed, 2),
            "discretionaryPct": _pct(m_disc, m_total),
            "topCategory": top_cat,
            "categories": m_cats_summary,
            "maslow": m_maslow,
            "food": m_food,
            "foodTotal": food_total_m,
        }
        months_list.append(month_obj)

        monthly_trend.append({
            "month": month,
            "total": month_obj["total"],
            "txCount": month_obj["txCount"],
            "dailyAvg": month_obj["dailyAvg"],
            "discretionary": month_obj["discretionary"],
            "fixed": month_obj["fixed"],
            "discretionaryPct": month_obj["discretionaryPct"],
            "foodTotal": food_total_m,
        })

    # Sort allTransactions newest-first, highest amount first on same day
    all_transactions.sort(key=lambda t: (t["date"], t["amount"]), reverse=True)

    total_spend = round(sum(t["amount"] for t in all_transactions), 2)
    tx_count = len(all_transactions)
    months_count = len(months_list)
    discretionary_total = round(sum(t["amount"] for t in all_transactions if t["isDiscretionary"]), 2)
    fixed_total = round(total_spend - discretionary_total, 2)
    avg_monthly = round(total_spend / months_count, 2) if months_count > 0 else 0.0

    if all_transactions:
        min_date = min(t["date"] for t in all_transactions)
        max_date = max(t["date"] for t in all_transactions)
        try:
            d1 = datetime.date.fromisoformat(min_date[:10])
            d2 = datetime.date.fromisoformat(max_date[:10])
            span_days = max((d2 - d1).days + 1, 1)
        except ValueError:
            span_days = max(months_count * 30, 1)
    else:
        min_date = ""
        max_date = ""
        span_days = 1

    summary = {
        "totalSpend": total_spend,
        "txCount": tx_count,
        "monthsCount": months_count,
        "avgMonthlySpend": avg_monthly,
        "dailyAvg": round(total_spend / span_days, 2) if span_days > 0 else 0.0,
        "discretionaryTotal": discretionary_total,
        "discretionaryPct": _pct(discretionary_total, total_spend),
        "fixedTotal": fixed_total,
        "fixedPct": _pct(fixed_total, total_spend),
        "dateSpanDays": span_days,
        "minDate": min_date,
        "maxDate": max_date,
        "lastUpdated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
    }

    # Top-level categories summary
    categories_summary = [
        {
            "name": cat_name,
            "amount": round(info["amount"], 2),
            "count": info["count"],
            "pct": _pct(info["amount"], total_spend),
        }
        for cat_name, info in sorted(overall_cat_totals.items(), key=lambda item: -item[1]["amount"])
    ]

    # Food Breakdown
    f_groc = round(overall_cat_totals.get("Groceries", {}).get("amount", 0.0), 2)
    f_take = round(overall_cat_totals.get("Takeouts", {}).get("amount", 0.0), 2)
    f_dine = round(overall_cat_totals.get("Dining out", {}).get("amount", 0.0), 2)
    f_store = round(overall_cat_totals.get("Store Bought Food", {}).get("amount", 0.0), 2)
    food_total = round(f_groc + f_take + f_dine + f_store, 2)

    food_breakdown = {
        "total": food_total,
        "pctOfLifetimeSpend": _pct(food_total, total_spend),
        "groceries": f_groc,
        "takeouts": f_take,
        "diningOut": f_dine,
        "storeBought": f_store,
        "groceriesPct": _pct(f_groc, food_total),
        "takeoutsPct": _pct(f_take, food_total),
        "diningOutPct": _pct(f_dine, food_total),
        "storeBoughtPct": _pct(f_store, food_total),
        "monthlyAvg": round(food_total / months_count, 2) if months_count > 0 else 0.0,
        "dailyAvg": round(food_total / span_days, 2) if span_days > 0 else 0.0,
        "items": [
            {
                "name": "Groceries (Supermarkets)",
                "amount": f_groc,
                "pct": _pct(f_groc, food_total),
                "desc": "Supermarkets, organic produce & pantry staples",
            },
            {
                "name": "Takeouts & Delivery",
                "amount": f_take,
                "pct": _pct(f_take, food_total),
                "desc": "App delivery, quick-service & takeout meals",
            },
            {
                "name": "Dining Out (Bistros & Restaurants)",
                "amount": f_dine,
                "pct": _pct(f_dine, food_total),
                "desc": "Sit-down restaurants, bistros & dining reservations",
            },
            {
                "name": "Store-Bought & Coffee",
                "amount": f_store,
                "pct": _pct(f_store, food_total),
                "desc": "Specialty coffee, bakeries & grab-and-go snacks",
            },
        ],
    }

    # Maslow Pyramid
    maslow_pyramid = []
    for lvl in range(1, 6):
        defn = MASLOW_DEFINITIONS[lvl]
        m_data = maslow_totals[lvl]
        amt = round(m_data["amount"], 2)
        maslow_pyramid.append({
            "level": lvl,
            "name": defn["name"],
            "title": defn["title"],
            "sub": defn["sub"],
            "desc": defn["desc"],
            "amount": amt,
            "pct": _pct(amt, total_spend),
            "count": m_data["count"],
            "categories": sorted(m_data["categories"]),
        })

    # Recurring Subscriptions detection
    recurring_subscriptions: List[Dict[str, Any]] = []
    for payee, mmap in payee_month_amounts.items():
        sample = payee_sample_tx[payee]
        cat = sample["category"]
        months_active = len(mmap)
        all_amts = [a for sublist in mmap.values() for a in sublist]
        tot_spent = round(sum(all_amts), 2)
        tx_cnt = len(all_amts)

        is_base_recurring = cat in RECURRING_BASE_CATEGORIES
        mean_amt = tot_spent / tx_cnt if tx_cnt > 0 else 0.0
        variance = sum((a - mean_amt) ** 2 for a in all_amts) / tx_cnt if tx_cnt > 0 else 0.0
        cv = (math.sqrt(variance) / mean_amt) if mean_amt > 0 else 1.0
        is_consistent_multi_month = months_active >= 2 and cv <= 0.25 and tx_cnt <= months_active * 2

        if is_base_recurring or is_consistent_multi_month:
            is_annual = (
                "annual" in payee.lower()
                or (months_active == 1 and months_count >= 6 and tot_spent >= 150)
            )
            avg_mo = (tot_spent / months_count) if (is_annual and months_count > 0) else (tot_spent / months_active)
            recurring_subscriptions.append({
                "payee": payee,
                "category": cat,
                "account": sample["account"],
                "monthsCount": months_active,
                "txCount": tx_cnt,
                "avgAmount": round(avg_mo, 2),
                "totalSpent": tot_spent,
                "maslowLevel": sample["maslowLevel"],
                "cadence": "annual" if is_annual else "monthly",
            })

    recurring_subscriptions.sort(key=lambda r: (0 if r["cadence"] == "monthly" else 1, -r["avgAmount"]))

    # Top Merchants
    top_merchants = [
        {
            "payee": payee,
            "name": payee,
            "category": info["category"],
            "totalSpent": round(info["totalSpent"], 2),
            "amount": round(info["totalSpent"], 2),
            "txCount": info["txCount"],
            "count": info["txCount"],
            "monthsCount": len(info["months"]),
        }
        for payee, info in sorted(merchant_totals.items(), key=lambda item: -item[1]["totalSpent"])[:20]
    ]

    # Accounts breakdown
    accounts = [
        {
            "name": acc_name,
            "totalSpent": round(info["totalSpent"], 2),
            "txCount": info["txCount"],
            "monthsCount": len(info["months"]),
            "pct": _pct(info["totalSpent"], total_spend),
        }
        for acc_name, info in sorted(account_totals.items(), key=lambda item: -item[1]["totalSpent"])
    ]

    analytics_data = {
        "summary": summary,
        "months": months_list,
        "monthlyTrend": monthly_trend,
        "categories": categories_summary,
        "allTransactions": all_transactions,
        "foodBreakdown": food_breakdown,
        "recurringSubscriptions": recurring_subscriptions,
        "maslowPyramid": maslow_pyramid,
        "topMerchants": top_merchants,
        "accounts": accounts,
    }

    output_path = os.path.join(sorter_dir, "analytics_data.json")
    save_json(output_path, analytics_data)
    print(
        f"[Analytics] Generated {tx_count} txs across {months_count} months "
        f"({len(categories_summary)} categories, {len(accounts)} accounts) -> {output_path}"
    )

    try:
        try:
            from backend.duckdb_engine import get_duckdb_path, sync_analytics_to_duckdb
        except ImportError:
            from duckdb_engine import get_duckdb_path, sync_analytics_to_duckdb
        db_path = get_duckdb_path(sorter_dir)
        sync_analytics_to_duckdb(analytics_data, db_path)
    except Exception as exc:  # noqa: BLE001
        print(f"[Analytics][WARN] Dual-write to analytical store skipped: {exc}")

    return analytics_data


def main() -> None:
    generate_analytics_data()


if __name__ == "__main__":
    main()
