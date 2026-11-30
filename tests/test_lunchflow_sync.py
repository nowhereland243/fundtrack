import datetime
import json
import os
import tempfile
import unittest
from unittest import mock

from ingestion.lunchflow_sync import (
    normalize_lunchflow_tx,
    resolve_lunchflow_payload_filename,
    sync_lunchflow,
)
from ingestion.sync_pipeline import run_pipeline


class TestLunchFlowSync(unittest.TestCase):
    def test_normalize_lunchflow_tx_posted_and_pending(self):
        posted = {
            "id": "tx_101",
            "accountId": "acc_1",
            "amount": -14.75,
            "currency": "USD",
            "date": "2026-11-28T10:15:00Z",
            "description": "SQ *BLUE BOTTLE NYC",
            "merchant": "Blue Bottle Coffee",
            "status": "posted",
        }
        norm = normalize_lunchflow_tx(posted)
        self.assertIsNotNone(norm)
        self.assertEqual(norm["external_id"], "lf_tx_101")
        self.assertEqual(norm["date"], "2026-11-28")
        self.assertEqual(norm["amount"], -1475)
        self.assertEqual(norm["payee_name"], "Blue Bottle Coffee")
        self.assertEqual(norm["source"], "lunchflow")

        pending = {**posted, "id": "tx_102", "status": "pending"}
        self.assertIsNone(normalize_lunchflow_tx(pending))

        pending_flag = {**posted, "id": "tx_103", "isPending": True}
        self.assertIsNone(normalize_lunchflow_tx(pending_flag))

    def test_resolve_payload_filename_default_and_override(self):
        acc = {
            "id": "acc_99",
            "name": "Everyday Checking",
            "institutionName": "Monzo UK",
            "last4": "4321",
        }
        default_name = resolve_lunchflow_payload_filename(acc)
        self.assertTrue(default_name.startswith("lunchflow_"))
        self.assertTrue(default_name.endswith(".json"))
        self.assertIn("4321", default_name)

        overridden = resolve_lunchflow_payload_filename(acc, {"acc_99": "monzo_main.json"})
        self.assertEqual(overridden, "monzo_main.json")

    def test_sync_lunchflow_missing_key_skips_gracefully(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            with mock.patch.dict(os.environ, {}, clear=False):
                os.environ.pop("LUNCHFLOW_API_KEY", None)
                res = sync_lunchflow({"lunchflow": {}}, tmpdir)
                self.assertFalse(res["enabled"])
                self.assertIn("Missing", res["reason"])

    def test_sync_lunchflow_dry_run_and_dedup_merge(self):
        today_str = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
        fake_accounts = [
            {
                "id": "lf_acc_1",
                "name": "Global Checking",
                "institutionName": "Revolut",
                "last4": "8899",
            }
        ]
        fake_txs = [
            {
                "id": "lf_tx_1",
                "accountId": "lf_acc_1",
                "amount": -22.50,
                "date": today_str,
                "description": "PRET A MANGER LONDON",
                "merchant": "Pret A Manger",
                "status": "posted",
            },
            {
                "id": "lf_tx_2",
                "accountId": "lf_acc_1",
                "amount": -9.99,
                "date": today_str,
                "description": "PENDING HOLD",
                "status": "pending",
            },
        ]

        with tempfile.TemporaryDirectory() as tmpdir:
            cfg = {"lunchflow": {"api_key": "lf_test_key_123"}}
            with (
                mock.patch("ingestion.lunchflow_sync.fetch_lunchflow_accounts", return_value=fake_accounts),
                mock.patch("ingestion.lunchflow_sync.fetch_lunchflow_transactions", return_value=fake_txs),
            ):
                dry = sync_lunchflow(cfg, tmpdir, dry_run=True)
                self.assertTrue(dry["enabled"])
                self.assertEqual(dry["total_added"], 1)
                self.assertEqual(os.listdir(tmpdir), [])

                live1 = sync_lunchflow(cfg, tmpdir, dry_run=False)
                self.assertEqual(live1["total_added"], 1)
                files = os.listdir(tmpdir)
                self.assertEqual(len(files), 1)

                # Second run deduplicates existing transaction
                live2 = sync_lunchflow(cfg, tmpdir, dry_run=False)
                self.assertEqual(live2["total_added"], 0)

    def test_pipeline_dry_run_lunchflow_only(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            cfg_path = os.path.join(tmpdir, "config.json")
            with open(cfg_path, "w", encoding="utf-8") as f:
                json.dump({"enabled_adapters": ["lunchflow"], "lunchflow": {"api_key": ""}}, f)

            summary = run_pipeline(tmpdir, only_adapter="lunchflow", dry_run=True, config_path=cfg_path)
            self.assertIn("lunchflow", summary["adapters"])
            self.assertFalse(summary["adapters"]["lunchflow"]["enabled"])


if __name__ == "__main__":
    unittest.main()
