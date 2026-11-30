import json
import os
import sys
import tempfile
import unittest
from unittest import mock

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

from backend import insights  # noqa: E402
from mcp_server import server as mcp_server  # noqa: E402


def _sample_analytics_data():
    return {
        "months": [
            {
                "month": "2026-10",
                "categories": [
                    {"name": "AI + Tech", "amount": 15.49, "count": 1},
                    {"name": "Dining out", "amount": 40.00, "count": 2},
                ],
            },
            {
                "month": "2026-11",
                "categories": [
                    {"name": "AI + Tech", "amount": 17.99, "count": 1},
                    {"name": "Shopping", "amount": 420.00, "count": 2},
                ],
            },
        ],
        "recurringSubscriptions": [
            {
                "payee": "STREAMFLIX 123 Main St",
                "category": "AI + Tech",
                "cadence": "monthly",
                "avgAmount": 16.74,
                "totalSpent": 33.48,
                "monthsCount": 2,
                "txCount": 2,
                "maslowLevel": 5,
            }
        ],
        "allTransactions": [
            {
                "id": "t1",
                "date": "2026-10-05",
                "month": "2026-10",
                "payee": "STREAMFLIX 123 Main St",
                "account": "Chase Sapphire 9999",
                "amount": 15.49,
                "category": "AI + Tech",
                "isDiscretionary": True,
                "maslowLevel": 5,
            },
            {
                "id": "t2",
                "date": "2026-11-05",
                "month": "2026-11",
                "payee": "STREAMFLIX 123 Main St",
                "account": "Chase Sapphire 9999",
                "amount": 17.99,
                "category": "AI + Tech",
                "isDiscretionary": True,
                "maslowLevel": 5,
            },
            {
                "id": "t3",
                "date": "2026-11-10",
                "month": "2026-11",
                "payee": "COFFEE ROASTERS",
                "account": "Chase Sapphire 9999",
                "amount": 18.50,
                "category": "Dining out",
                "isDiscretionary": True,
                "maslowLevel": 3,
            },
            {
                "id": "t4",
                "date": "2026-11-11",
                "month": "2026-11",
                "payee": "COFFEE ROASTERS",
                "account": "Chase Sapphire 9999",
                "amount": 18.50,
                "category": "Dining out",
                "isDiscretionary": True,
                "maslowLevel": 3,
            },
            {
                "id": "t5",
                "date": "2026-11-12",
                "month": "2026-11",
                "payee": "NEW LUXURY BOUTIQUE",
                "account": "Chase Sapphire 9999",
                "amount": 320.00,
                "category": "Shopping",
                "isDiscretionary": True,
                "maslowLevel": 4,
            },
            {
                "id": "t6",
                "date": "2026-10-01",
                "month": "2026-10",
                "payee": "METRO TRANSIT",
                "account": "Amex Gold 8888",
                "amount": 33.00,
                "category": "Public Transit",
                "isDiscretionary": False,
                "maslowLevel": 2,
            },
        ],
    }


class TestV12DeterministicInsights(unittest.TestCase):
    def test_coverage_gaps_detects_stale_account_and_partial_month(self):
        data = _sample_analytics_data()
        cov = insights.compute_coverage_gaps(data)
        self.assertEqual(cov["asOf"], "2026-11-12")
        self.assertEqual(cov["latestMonth"], "2026-11")
        self.assertTrue(cov["partialLatestMonth"])
        self.assertEqual(cov["latestMonthDaysCovered"], 12)
        self.assertTrue(cov["hasGaps"])
        stale_names = [a["account"] for a in cov["staleAccounts"]]
        self.assertEqual(stale_names, ["Amex Gold 8888"])
        self.assertGreaterEqual(cov["staleAccounts"][0]["lagDays"], 40)

    def test_detect_open_alerts_types_stability_and_privacy(self):
        data = _sample_analytics_data()
        alerts_1 = insights.detect_open_alerts(data, privacy_mode="privacy_first")
        alerts_2 = insights.detect_open_alerts(data, privacy_mode="privacy_first")
        self.assertEqual([a["alertId"] for a in alerts_1], [a["alertId"] for a in alerts_2])

        by_type = {a["type"]: a for a in alerts_1}
        self.assertIn("price_hike", by_type)
        self.assertIn("duplicate_charge", by_type)
        self.assertIn("unfamiliar_high_value", by_type)
        self.assertIn("coverage_gap", by_type)

        hike = by_type["price_hike"]
        self.assertAlmostEqual(hike["deltaAmount"], 2.50, places=2)
        self.assertNotIn("123 Main St", hike["payee"])
        self.assertEqual(hike["account"], "Credit Card")

        dup = by_type["duplicate_charge"]
        self.assertEqual(dup["severity"], "high")
        self.assertEqual(dup["currentAmount"], 18.50)

    def test_render_truth_snapshot_markdown(self):
        data = _sample_analytics_data()
        md = insights.render_truth_snapshot_markdown(data, privacy_mode="privacy_first")
        self.assertNotRegex(md, r"[\u4e00-\u9fff]")
        self.assertIn("as_of: 2026-11-12", md)
        self.assertIn("coverage_status: incomplete", md)
        self.assertIn("## Statement Coverage Gaps", md)
        self.assertIn("## Open Alerts", md)
        self.assertIn("fundtrack-patch", md)
        self.assertIn("fundtrack-claims", md)
        self.assertNotIn("123 Main St", md)

    def test_mcp_get_open_alerts_delegation(self):
        data = _sample_analytics_data()
        with tempfile.TemporaryDirectory() as td:
            ana_path = os.path.join(td, "analytics_data.json")
            with open(ana_path, "w", encoding="utf-8") as f:
                json.dump(data, f)
            with mock.patch.dict(
                os.environ,
                {"FUNDTRACK_SORTER_DIR": td, "FUNDTRACK_MCP_PRIVACY_MODE": "privacy_first"},
                clear=False,
            ):
                res = mcp_server.get_open_alerts()
        self.assertEqual(res["asOf"], "2026-11-12")
        self.assertEqual(res["coverageStatus"], "incomplete")
        self.assertGreaterEqual(res["alertCount"], 4)


if __name__ == "__main__":
    unittest.main()
