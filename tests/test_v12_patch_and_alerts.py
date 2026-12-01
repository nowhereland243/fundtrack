#!/usr/bin/env python3
"""Unit tests for Phase 9.2/9.3: patch protocol, math referee, and alert state."""

import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

from backend.api_server import create_server
from backend.patch_protocol import (
    apply_patch_operations,
    load_alert_state,
    parse_fenced_blocks,
    verify_claims,
)


SAMPLE_ANALYTICS = {
    "summary": {
        "totalSpend": 1200.0,
        "avgMonthlySpend": 600.0,
        "monthsCount": 2,
    },
    "months": [
        {
            "month": "2026-10",
            "totalSpent": 500.0,
            "categories": [
                {"name": "Food & Dining", "amount": 300.0},
                {"name": "Software & Tech", "amount": 200.0},
            ],
        },
        {
            "month": "2026-09",
            "totalSpent": 700.0,
            "categories": [
                {"name": "Food & Dining", "amount": 500.0},
                {"name": "Software & Tech", "amount": 200.0},
            ],
        },
    ],
    "allTransactions": [
        {"id": "tx-1", "date": "2026-10-12", "payee": "Claude Pro", "amount": 25.0, "category": "Software & Tech", "account": "Chase"},
        {"id": "tx-2", "date": "2026-09-12", "payee": "Claude Pro", "amount": 20.0, "category": "Software & Tech", "account": "Chase"},
        {"id": "tx-3", "date": "2026-10-05", "payee": "Blue Bottle", "amount": 800.0, "category": "Food & Dining", "account": "Chase"},
    ],
    "recurringSubscriptions": [
        {"payee": "Claude Pro", "avgAmount": 22.5, "annualized": 270.0, "cadence": "monthly"},
    ],
}


class PatchProtocolTests(unittest.TestCase):
    def test_parse_fenced_blocks(self):
        text = (
            "Here is my analysis:\n"
            "```fundtrack-claims\n"
            '[{"metric":"total_spend","value":1200},{"metric":"subscription_count","value":1}]\n'
            "```\n"
            "```fundtrack-patch\n"
            '[{"op":"watch_next_bill","merchant":"Claude Pro","action":"monitor","expected_amount":25}]\n'
            "```\n"
        )
        parsed = parse_fenced_blocks(text)
        self.assertEqual(len(parsed["claims"]), 2)
        self.assertEqual(len(parsed["patches"]), 1)
        self.assertEqual(parsed["errors"], [])

    def test_verify_claims_referee(self):
        claims = [
            {"metric": "total_spend", "value": 845.0},
            {"metric": "category_spend", "category": "Food & Dining", "value": 800.0},
            {"metric": "subscription_count", "value": 99},
        ]
        res = verify_claims(claims, SAMPLE_ANALYTICS)
        self.assertEqual(res["totalClaims"], 3)
        self.assertEqual(res["verifiedCount"], 2)
        self.assertEqual(res["mismatchCount"], 1)
        self.assertFalse(res["allVerified"])

    def test_apply_patch_operations_writes_overrides_and_alert_state(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            res = apply_patch_operations(
                [
                    {"op": "reclassify", "tx_id": "tx-3", "payee": "Blue Bottle", "category": "Coffee & Cafes"},
                    {"op": "tag_life_moment", "tx_id": "tx-3", "label": "Team Offsite"},
                    {"op": "watch_next_bill", "merchant": "Claude Pro", "action": "cancel", "expected_amount": 25},
                    {"op": "dismiss_alert", "alert_id": "alert-1"},
                ],
                tmpdir,
                rebuild_analytics=False,
            )
            self.assertEqual(res["appliedCount"], 4)
            overrides_path = os.path.join(tmpdir, "manual_overrides.json")
            with open(overrides_path, "r", encoding="utf-8") as f:
                overrides = json.load(f)
            self.assertEqual(overrides["by_tx_id"]["tx-3"], "Coffee & Cafes")

            state = load_alert_state(tmpdir)
            self.assertIn("alert-1", state["dismissed"])
            self.assertIn("tx-3", state["lifeMoments"])
            self.assertIn("claude pro", state["watchedBills"])

    def test_live_http_api_alerts_patch_and_verify_claims(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            analytics_path = os.path.join(tmpdir, "analytics_data.json")
            with open(analytics_path, "w", encoding="utf-8") as f:
                json.dump(SAMPLE_ANALYTICS, f)

            prev_sorter = os.environ.get("FUNDTRACK_SORTER_DIR")
            prev_token = os.environ.get("FUNDTRACK_API_TOKEN")
            os.environ["FUNDTRACK_SORTER_DIR"] = tmpdir
            os.environ["FUNDTRACK_API_TOKEN"] = "test-secret-token"

            server = create_server("127.0.0.1", 0)
            port = server.server_address[1]
            t = threading.Thread(target=server.serve_forever, daemon=True)
            t.start()
            try:
                base = f"http://127.0.0.1:{port}"
                # Unauthorized without token
                with self.assertRaises(urllib.error.HTTPError) as ctx:
                    urllib.request.urlopen(f"{base}/api/alerts")
                self.assertEqual(ctx.exception.code, 401)

                # GET /api/alerts with Bearer token
                req = urllib.request.Request(
                    f"{base}/api/alerts",
                    headers={"Authorization": "Bearer test-secret-token"},
                )
                with urllib.request.urlopen(req) as resp:
                    self.assertEqual(resp.status, 200)
                    alerts_body = json.loads(resp.read().decode("utf-8"))
                self.assertTrue(alerts_body["success"])
                self.assertGreaterEqual(len(alerts_body["alerts"]), 1)

                # POST /api/verify-claims
                req_verify = urllib.request.Request(
                    f"{base}/api/verify-claims",
                    data=json.dumps({"claims": [{"metric": "total_spend", "value": 845.0}]}).encode("utf-8"),
                    headers={
                        "Authorization": "Bearer test-secret-token",
                        "Content-Type": "application/json",
                    },
                    method="POST",
                )
                with urllib.request.urlopen(req_verify) as resp:
                    verify_body = json.loads(resp.read().decode("utf-8"))
                self.assertTrue(verify_body["allVerified"])

                # POST /api/patch
                req_patch = urllib.request.Request(
                    f"{base}/api/patch",
                    data=json.dumps({
                        "operations": [
                            {"op": "watch_next_bill", "merchant": "Claude Pro", "action": "monitor", "expected_amount": 25}
                        ]
                    }).encode("utf-8"),
                    headers={
                        "Authorization": "Bearer test-secret-token",
                        "Content-Type": "application/json",
                    },
                    method="POST",
                )
                with urllib.request.urlopen(req_patch) as resp:
                    patch_body = json.loads(resp.read().decode("utf-8"))
                self.assertEqual(patch_body["appliedCount"], 1)
                self.assertIn("claude pro", patch_body["alertState"]["watchedBills"])
            finally:
                server.shutdown()
                server.server_close()
                t.join(timeout=2)
                if prev_sorter is None:
                    os.environ.pop("FUNDTRACK_SORTER_DIR", None)
                else:
                    os.environ["FUNDTRACK_SORTER_DIR"] = prev_sorter
                if prev_token is None:
                    os.environ.pop("FUNDTRACK_API_TOKEN", None)
                else:
                    os.environ["FUNDTRACK_API_TOKEN"] = prev_token


if __name__ == "__main__":
    unittest.main()
