#!/usr/bin/env python3
"""Unit tests for Phase 10: DuckDB/SQLite analytical engine, SQL guardrails, audit log, MCP tool, and CLI."""

import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stdout

from backend.audit_log import read_recent_audit_events, record_audit_event
from backend.duckdb_engine import (
    HAS_DUCKDB,
    execute_readonly_sql,
    sync_analytics_to_duckdb,
    validate_readonly_sql,
)
from cli.fundtrack_cli import main as cli_main
from mcp_server import server as mcp_srv


SAMPLE_ANALYTICS = {
    "summary": {
        "totalSpend": 450.0,
        "avgMonthlySpend": 225.0,
        "monthsCount": 2,
    },
    "months": [
        {"month": "2026-10", "totalSpent": 250.0, "fixedTotal": 50.0, "discretionaryTotal": 200.0, "txCount": 2},
        {"month": "2026-09", "totalSpent": 200.0, "fixedTotal": 50.0, "discretionaryTotal": 150.0, "txCount": 1},
    ],
    "allTransactions": [
        {
            "id": "tx-1",
            "date": "2026-10-12",
            "payee": "Blue Bottle 123 Main St",
            "amount": 200.0,
            "category": "Food & Dining",
            "account": "Chase Checking (9999)",
            "type": "discretionary",
        },
        {
            "id": "tx-2",
            "date": "2026-10-01",
            "payee": "Claude Pro",
            "amount": 50.0,
            "category": "Software & Tech",
            "account": "Amex Platinum (8888)",
            "type": "fixed",
        },
        {
            "id": "tx-3",
            "date": "2026-09-01",
            "payee": "Claude Pro",
            "amount": 200.0,
            "category": "Software & Tech",
            "account": "Amex Platinum (8888)",
            "type": "fixed",
        },
    ],
    "recurringSubscriptions": [
        {"payee": "Claude Pro", "category": "Software & Tech", "cadence": "monthly", "avgAmount": 125.0, "annualized": 1500.0, "monthsCount": 2},
    ],
}


class DuckDbAndCliTests(unittest.TestCase):
    def test_sql_validation_blocks_mutations_and_raw_tables_in_privacy_first(self):
        for bad_sql in [
            "DROP TABLE transactions",
            "DELETE FROM v_transactions_redacted",
            "SELECT * FROM v_transactions_redacted; DROP TABLE transactions",
            "SELECT * FROM read_csv('/etc/passwd')",
            "PRAGMA table_info('transactions')",
            "SELECT * FROM transactions",
            "SELECT * FROM accounts",
        ]:
            with self.subTest(bad_sql=bad_sql):
                with self.assertRaises(ValueError):
                    validate_readonly_sql(bad_sql, privacy_mode="privacy_first")

        # Allowed in privacy_first
        cleaned, refs = validate_readonly_sql(
            "WITH x AS (SELECT category, SUM(amount) AS total FROM v_transactions_redacted GROUP BY category) SELECT * FROM x",
            privacy_mode="privacy_first",
        )
        self.assertIn("v_transactions_redacted", refs)
        self.assertTrue(cleaned.upper().startswith("WITH"))

        # Raw tables allowed in forensic
        _, forensic_refs = validate_readonly_sql("SELECT * FROM transactions", privacy_mode="forensic")
        self.assertIn("transactions", forensic_refs)

    def test_sync_and_execute_readonly_sql(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            db_path = os.path.join(tmpdir, "fundtrack.sqlite")
            sync_res = sync_analytics_to_duckdb(SAMPLE_ANALYTICS, db_path)
            self.assertEqual(sync_res["txCount"], 3)

            res = execute_readonly_sql(
                db_path,
                "SELECT category, ROUND(SUM(amount), 2) AS total FROM v_transactions_redacted GROUP BY category ORDER BY total DESC",
                privacy_mode="privacy_first",
                limit=10,
            )
            self.assertEqual(res["rowCount"], 2)
            self.assertEqual(res["rows"][0]["category"], "Software & Tech")
            self.assertEqual(res["rows"][0]["total"], 250.0)

    def test_native_duckdb_engine_when_available(self):
        if not HAS_DUCKDB:
            self.skipTest("duckdb package not installed in this Python interpreter")
        with tempfile.TemporaryDirectory() as tmpdir:
            db_path = os.path.join(tmpdir, "fundtrack.duckdb")
            sync_res = sync_analytics_to_duckdb(SAMPLE_ANALYTICS, db_path)
            self.assertEqual(sync_res["engine"], "duckdb")
            self.assertTrue(os.path.exists(db_path))

            res = execute_readonly_sql(
                db_path,
                "SELECT month, category, total_amount FROM v_monthly_category_summary ORDER BY month DESC, total_amount DESC",
                privacy_mode="privacy_first",
                limit=10,
            )
            self.assertEqual(res["engine"], "duckdb")
            self.assertGreaterEqual(res["rowCount"], 2)

    def test_audit_log_and_mcp_run_readonly_sql(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            analytics_path = os.path.join(tmpdir, "analytics_data.json")
            with open(analytics_path, "w", encoding="utf-8") as f:
                json.dump(SAMPLE_ANALYTICS, f)

            prev_sorter = os.environ.get("FUNDTRACK_SORTER_DIR")
            prev_mode = os.environ.get("FUNDTRACK_MCP_PRIVACY_MODE")
            os.environ["FUNDTRACK_SORTER_DIR"] = tmpdir
            os.environ["FUNDTRACK_MCP_PRIVACY_MODE"] = "privacy_first"
            try:
                out = mcp_srv.run_readonly_sql("SELECT month, total_spent FROM monthly_summary ORDER BY month DESC", limit=5)
                self.assertEqual(out["rowCount"], 2)
                events = read_recent_audit_events(tmpdir, limit=10)
                self.assertEqual(len(events), 1)
                self.assertEqual(events[0]["tool"], "run_readonly_sql")
                self.assertEqual(events[0]["status"], "ok")

                with self.assertRaises(ValueError):
                    mcp_srv.run_readonly_sql("SELECT * FROM transactions")
                events = read_recent_audit_events(tmpdir, limit=10)
                self.assertEqual(events[0]["status"], "blocked")
            finally:
                if prev_sorter is None:
                    os.environ.pop("FUNDTRACK_SORTER_DIR", None)
                else:
                    os.environ["FUNDTRACK_SORTER_DIR"] = prev_sorter
                if prev_mode is None:
                    os.environ.pop("FUNDTRACK_MCP_PRIVACY_MODE", None)
                else:
                    os.environ["FUNDTRACK_MCP_PRIVACY_MODE"] = prev_mode

    def test_cli_commands(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            analytics_path = os.path.join(tmpdir, "analytics_data.json")
            with open(analytics_path, "w", encoding="utf-8") as f:
                json.dump(SAMPLE_ANALYTICS, f)

            prev_sorter = os.environ.get("FUNDTRACK_SORTER_DIR")
            os.environ["FUNDTRACK_SORTER_DIR"] = tmpdir
            try:
                buf = io.StringIO()
                with redirect_stdout(buf):
                    rc = cli_main(["status"])
                self.assertEqual(rc, 0)
                status_json = json.loads(buf.getvalue())
                self.assertTrue(status_json["analyticsReady"])

                buf2 = io.StringIO()
                with redirect_stdout(buf2):
                    rc2 = cli_main(["query", "SELECT COUNT(*) AS cnt FROM v_transactions_redacted"])
                self.assertEqual(rc2, 0)
                q_json = json.loads(buf2.getvalue())
                self.assertEqual(q_json["rows"][0]["cnt"], 3)

                buf3 = io.StringIO()
                with redirect_stdout(buf3):
                    rc3 = cli_main(["audit", "--limit", "5"])
                self.assertEqual(rc3, 0)
                a_json = json.loads(buf3.getvalue())
                self.assertGreaterEqual(a_json["count"], 1)
            finally:
                if prev_sorter is None:
                    os.environ.pop("FUNDTRACK_SORTER_DIR", None)
                else:
                    os.environ["FUNDTRACK_SORTER_DIR"] = prev_sorter


if __name__ == "__main__":
    unittest.main()
