#!/usr/bin/env python3
"""
FundTrack Analytical Data Engine (`fundtrack.duckdb` with stdlib `sqlite3` fallback).

Provides:
  - `sync_analytics_to_duckdb(analytics_data, db_path)`: Dual-writes normalized
    `transactions`, `accounts`, `subscriptions`, `monthly_summary` tables and
    privacy-redacted SQL views (`v_transactions_redacted`, `v_monthly_category_summary`).
  - `validate_readonly_sql(sql, privacy_mode)`: Strict single-statement SELECT/WITH
    validator blocking DDL/DML, external file access, and raw table access in
    `privacy_first` mode.
  - `execute_readonly_sql(...)`: Executes validated read-only SQL with row caps
    and external-access disabled.
"""

from __future__ import annotations

import os
import re
import sqlite3
from typing import Any, Dict, List, Optional, Tuple

try:
    import duckdb  # type: ignore
    HAS_DUCKDB = True
except ImportError:
    duckdb = None  # type: ignore
    HAS_DUCKDB = False

try:
    from backend.insights import (
        is_life_moment,
        mask_account_type,
        redact_payee_addresses,
    )
except ImportError:
    from insights import (
        is_life_moment,
        mask_account_type,
        redact_payee_addresses,
    )

PRIVACY_FIRST_RELATIONS = frozenset({
    "v_transactions_redacted",
    "v_monthly_category_summary",
    "subscriptions",
    "monthly_summary",
})

FORENSIC_RELATIONS = PRIVACY_FIRST_RELATIONS | frozenset({
    "transactions",
    "accounts",
})

_FORBIDDEN_SQL_RE = re.compile(
    r"\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|TRUNCATE|COPY|ATTACH|DETACH|"
    r"PRAGMA|CALL|LOAD|INSTALL|EXPORT|IMPORT|VACUUM|SET|USE|GRANT|REVOKE|"
    r"READ_CSV|READ_CSV_AUTO|READ_PARQUET|READ_JSON|READ_JSON_AUTO|READ_TEXT|READ_BLOB|"
    r"HTTPFS|GLOB|GETENV|CURRENT_SETTING|INFORMATION_SCHEMA|PG_CATALOG|SYSTEM|SHELL|"
    r"DUCKDB_[A-Z0-9_]*|SQLITE_[A-Z0-9_]*)\b",
    re.IGNORECASE,
)

_FROM_JOIN_RE = re.compile(
    r"\b(?:FROM|JOIN)\s+([a-zA-Z_][a-zA-Z0-9_\.]*)",
    re.IGNORECASE,
)


def get_duckdb_path(sorter_dir: str) -> str:
    env_path = os.environ.get("FUNDTRACK_DUCKDB_PATH", "").strip()
    if env_path:
        return env_path
    filename = "fundtrack.duckdb" if HAS_DUCKDB else "fundtrack.sqlite"
    return os.path.join(sorter_dir, filename)


def _strip_sql_comments_and_strings(sql: str) -> str:
    no_block = re.sub(r"/\*.*?\*/", " ", sql, flags=re.DOTALL)
    no_line = re.sub(r"--[^\n]*", " ", no_block)
    no_single = re.sub(r"'(?:''|[^'])*'", "''", no_line)
    return no_single


def _extract_cte_names(sql_clean: str) -> set[str]:
    ctes = set()
    for m in re.finditer(r"(?:\bWITH\b|,)\s*([a-zA-Z_][a-zA-Z0-9_]*)\s+AS\s*\(", sql_clean, re.IGNORECASE):
        ctes.add(m.group(1).lower())
    return ctes


def validate_readonly_sql(sql: str, privacy_mode: str = "privacy_first") -> Tuple[str, List[str]]:
    """
    Validate that `sql` is a single read-only SELECT/WITH query respecting privacy_mode.
    Returns `(cleaned_sql, referenced_relations)` or raises `ValueError`.
    """
    if not isinstance(sql, str) or not sql.strip():
        raise ValueError("SQL query must be a non-empty string")
    if len(sql) > 8192:
        raise ValueError("SQL query exceeds 8192 character limit")

    stripped = sql.strip()
    if stripped.endswith(";"):
        stripped = stripped[:-1].strip()
    if not stripped:
        raise ValueError("SQL query is empty")

    no_strings = re.sub(r"'(?:''|[^'])*'", "''", stripped)
    if "--" in no_strings or "/*" in no_strings or "*/" in no_strings:
        raise ValueError("SQL comments are not allowed in read-only AI queries")

    clean = _strip_sql_comments_and_strings(stripped)
    if ";" in clean:
        raise ValueError("Multiple SQL statements are not allowed")

    head_match = re.match(r"^\s*(SELECT|WITH)\b", clean, re.IGNORECASE)
    if not head_match:
        raise ValueError("Only SELECT or WITH read-only queries are permitted")

    forbidden = _FORBIDDEN_SQL_RE.search(clean)
    if forbidden:
        raise ValueError(f"Forbidden SQL keyword detected: {forbidden.group(1).upper()}")

    ctes = _extract_cte_names(clean)
    allowed = PRIVACY_FIRST_RELATIONS if privacy_mode == "privacy_first" else FORENSIC_RELATIONS
    refs: List[str] = []
    for m in _FROM_JOIN_RE.finditer(clean):
        rel = m.group(1).split(".")[-1].lower()
        if rel in ctes:
            continue
        refs.append(rel)
        if rel not in allowed:
            raise ValueError(
                f"Relation '{rel}' is not accessible in {privacy_mode} mode. "
                f"Allowed: {', '.join(sorted(allowed))}"
            )

    return stripped, refs


def _build_rows_from_analytics(analytics_data: Dict[str, Any]) -> Dict[str, List[Tuple[Any, ...]]]:
    all_txs = analytics_data.get("allTransactions") or []
    months = analytics_data.get("months") or []
    subs = analytics_data.get("recurringSubscriptions") or []

    tx_rows: List[Tuple[Any, ...]] = []
    redacted_tx_rows: List[Tuple[Any, ...]] = []
    account_stats: Dict[str, Dict[str, Any]] = {}

    for tx in all_txs:
        tx_id = str(tx.get("id") or "")
        date = str(tx.get("date") or "")
        month = date[:7] if len(date) >= 7 else ""
        payee = str(tx.get("payee") or tx.get("merchantName") or "Unknown")
        payee_redacted = redact_payee_addresses(payee)
        amount = round(float(tx.get("amount", 0.0)), 2)
        category = str(tx.get("category") or "Uncategorized")
        account = str(tx.get("account") or "Primary Account")
        account_masked = mask_account_type(account)
        tx_type = str(tx.get("type") or "discretionary")
        life_moment = 1 if is_life_moment(tx) else 0

        tx_rows.append((tx_id, date, month, payee, amount, category, account, tx_type, life_moment))
        redacted_tx_rows.append(
            (tx_id, date, month, payee_redacted, amount, category, account_masked, tx_type, life_moment)
        )

        st = account_stats.setdefault(account, {"masked": account_masked, "count": 0, "total": 0.0})
        st["count"] += 1
        st["total"] = round(st["total"] + amount, 2)

    acc_rows = [
        (acc, st["masked"], st["count"], st["total"])
        for acc, st in sorted(account_stats.items())
    ]

    sub_rows = [
        (
            str(s.get("payee") or "Unknown"),
            redact_payee_addresses(str(s.get("payee") or "Unknown")),
            str(s.get("category") or "Subscriptions"),
            str(s.get("cadence") or "monthly"),
            round(float(s.get("avgAmount", 0.0)), 2),
            round(float(s.get("annualized") or float(s.get("avgAmount", 0.0)) * 12.0), 2),
            int(s.get("monthsCount") or 1),
        )
        for s in subs
    ]

    month_rows = [
        (
            str(m.get("month") or ""),
            round(float(m.get("totalSpent", 0.0)), 2),
            round(float(m.get("fixedTotal", 0.0)), 2),
            round(float(m.get("discretionaryTotal", 0.0)), 2),
            int(m.get("txCount") or 0),
        )
        for m in months
    ]

    return {
        "transactions": tx_rows,
        "transactions_redacted": redacted_tx_rows,
        "accounts": acc_rows,
        "subscriptions": sub_rows,
        "monthly_summary": month_rows,
    }


def _sync_sqlite(rows: Dict[str, List[Tuple[Any, ...]]], db_path: str) -> str:
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    tmp_path = db_path + ".tmp"
    if os.path.exists(tmp_path):
        os.remove(tmp_path)
    conn = sqlite3.connect(tmp_path)
    try:
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE transactions (
                id TEXT,
                date TEXT,
                month TEXT,
                payee TEXT,
                amount REAL,
                category TEXT,
                account TEXT,
                type TEXT,
                is_life_moment INTEGER
            );
            CREATE TABLE _transactions_redacted_store (
                id TEXT,
                date TEXT,
                month TEXT,
                payee_redacted TEXT,
                amount REAL,
                category TEXT,
                account_masked TEXT,
                type TEXT,
                is_life_moment INTEGER
            );
            CREATE TABLE accounts (
                account TEXT,
                account_masked TEXT,
                tx_count INTEGER,
                total_spend REAL
            );
            CREATE TABLE subscriptions (
                payee TEXT,
                payee_redacted TEXT,
                category TEXT,
                cadence TEXT,
                avg_amount REAL,
                annualized REAL,
                months_count INTEGER
            );
            CREATE TABLE monthly_summary (
                month TEXT,
                total_spent REAL,
                fixed_total REAL,
                discretionary_total REAL,
                tx_count INTEGER
            );
            """
        )
        cur.executemany("INSERT INTO transactions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", rows["transactions"])
        cur.executemany(
            "INSERT INTO _transactions_redacted_store VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            rows["transactions_redacted"],
        )
        cur.executemany("INSERT INTO accounts VALUES (?, ?, ?, ?)", rows["accounts"])
        cur.executemany("INSERT INTO subscriptions VALUES (?, ?, ?, ?, ?, ?, ?)", rows["subscriptions"])
        cur.executemany("INSERT INTO monthly_summary VALUES (?, ?, ?, ?, ?)", rows["monthly_summary"])
        cur.executescript(
            """
            CREATE VIEW v_transactions_redacted AS
            SELECT id, date, month, payee_redacted AS payee, amount, category, account_masked AS account, type, is_life_moment
            FROM _transactions_redacted_store;

            CREATE VIEW v_monthly_category_summary AS
            SELECT month, category, COUNT(*) AS tx_count, ROUND(SUM(amount), 2) AS total_amount
            FROM _transactions_redacted_store
            GROUP BY month, category;
            """
        )
        conn.commit()
    finally:
        conn.close()
    os.replace(tmp_path, db_path)
    return db_path


def _sync_duckdb(rows: Dict[str, List[Tuple[Any, ...]]], db_path: str) -> str:
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    tmp_path = db_path + ".tmp"
    if os.path.exists(tmp_path):
        os.remove(tmp_path)
    conn = duckdb.connect(tmp_path)
    try:
        conn.execute(
            """
            CREATE TABLE transactions (
                id VARCHAR, date VARCHAR, month VARCHAR, payee VARCHAR,
                amount DOUBLE, category VARCHAR, account VARCHAR, type VARCHAR, is_life_moment INTEGER
            );
            CREATE TABLE _transactions_redacted_store (
                id VARCHAR, date VARCHAR, month VARCHAR, payee_redacted VARCHAR,
                amount DOUBLE, category VARCHAR, account_masked VARCHAR, type VARCHAR, is_life_moment INTEGER
            );
            CREATE TABLE accounts (account VARCHAR, account_masked VARCHAR, tx_count INTEGER, total_spend DOUBLE);
            CREATE TABLE subscriptions (
                payee VARCHAR, payee_redacted VARCHAR, category VARCHAR, cadence VARCHAR,
                avg_amount DOUBLE, annualized DOUBLE, months_count INTEGER
            );
            CREATE TABLE monthly_summary (
                month VARCHAR, total_spent DOUBLE, fixed_total DOUBLE, discretionary_total DOUBLE, tx_count INTEGER
            );
            """
        )
        if rows["transactions"]:
            conn.executemany("INSERT INTO transactions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", rows["transactions"])
        if rows["transactions_redacted"]:
            conn.executemany(
                "INSERT INTO _transactions_redacted_store VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                rows["transactions_redacted"],
            )
        if rows["accounts"]:
            conn.executemany("INSERT INTO accounts VALUES (?, ?, ?, ?)", rows["accounts"])
        if rows["subscriptions"]:
            conn.executemany("INSERT INTO subscriptions VALUES (?, ?, ?, ?, ?, ?, ?)", rows["subscriptions"])
        if rows["monthly_summary"]:
            conn.executemany("INSERT INTO monthly_summary VALUES (?, ?, ?, ?, ?)", rows["monthly_summary"])
        conn.execute(
            """
            CREATE VIEW v_transactions_redacted AS
            SELECT id, date, month, payee_redacted AS payee, amount, category, account_masked AS account, type, is_life_moment
            FROM _transactions_redacted_store;

            CREATE VIEW v_monthly_category_summary AS
            SELECT month, category, COUNT(*) AS tx_count, ROUND(SUM(amount), 2) AS total_amount
            FROM _transactions_redacted_store
            GROUP BY month, category;
            """
        )
    finally:
        conn.close()
    os.replace(tmp_path, db_path)
    return db_path


def sync_analytics_to_duckdb(analytics_data: Dict[str, Any], db_path: str) -> Dict[str, Any]:
    """Dual-write `analytics_data` into DuckDB (or SQLite fallback) with privacy views."""
    rows = _build_rows_from_analytics(analytics_data)
    use_duck = HAS_DUCKDB and not db_path.endswith(".sqlite")
    if use_duck:
        written = _sync_duckdb(rows, db_path)
        engine = "duckdb"
    else:
        written = _sync_sqlite(rows, db_path)
        engine = "sqlite"
    return {
        "engine": engine,
        "dbPath": written,
        "txCount": len(rows["transactions"]),
        "monthsCount": len(rows["monthly_summary"]),
    }


def execute_readonly_sql(
    db_path: str,
    sql: str,
    *,
    privacy_mode: str = "privacy_first",
    limit: int = 50,
    analytics_fallback: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Validate and execute a read-only SQL query against FundTrack's analytical store."""
    cleaned_sql, referenced = validate_readonly_sql(sql, privacy_mode=privacy_mode)
    safe_limit = max(1, min(int(limit or 50), 200))

    if not os.path.exists(db_path) and analytics_fallback is not None:
        sync_analytics_to_duckdb(analytics_fallback, db_path)

    if not os.path.exists(db_path):
        raise FileNotFoundError(f"Analytical database not found at {db_path}")

    wrapped_sql = f"SELECT * FROM ({cleaned_sql}) AS _ft_q LIMIT {safe_limit + 1}"
    use_duck = HAS_DUCKDB and not db_path.endswith(".sqlite")

    if use_duck:
        conn = duckdb.connect(db_path, read_only=True)
        try:
            conn.execute("SET enable_external_access = false")
            cur = conn.execute(wrapped_sql)
            cols = [desc[0] for desc in (cur.description or [])]
            fetched = cur.fetchall()
        finally:
            conn.close()
        engine = "duckdb"
    else:
        uri = f"file:{os.path.abspath(db_path)}?mode=ro"
        conn = sqlite3.connect(uri, uri=True)
        try:
            cur = conn.execute(wrapped_sql)
            cols = [desc[0] for desc in (cur.description or [])]
            fetched = cur.fetchall()
        finally:
            conn.close()
        engine = "sqlite"

    truncated = len(fetched) > safe_limit
    rows_out = [dict(zip(cols, row)) for row in fetched[:safe_limit]]

    return {
        "engine": engine,
        "privacyMode": privacy_mode,
        "allowedRelations": sorted(
            PRIVACY_FIRST_RELATIONS if privacy_mode == "privacy_first" else FORENSIC_RELATIONS
        ),
        "referencedRelations": referenced,
        "rowCount": len(rows_out),
        "truncated": truncated,
        "columns": cols,
        "rows": rows_out,
    }
