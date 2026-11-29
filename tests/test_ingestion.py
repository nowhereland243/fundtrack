import json
import os
import subprocess
import sys
import tempfile
import unittest

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
INGESTION_DIR = os.path.join(REPO_ROOT, "ingestion")
if INGESTION_DIR not in sys.path:
    sys.path.insert(0, INGESTION_DIR)

import common  # noqa: E402
import csv_import  # noqa: E402
import plaid_sync  # noqa: E402
import simplefin_sync  # noqa: E402
import sync_pipeline  # noqa: E402
import teller_sync  # noqa: E402


class TestPayloadFilenameResolution(unittest.TestCase):
    def test_plaid_generic_slug_and_omits_empty_parts(self):
        acc_full = {
            "account_id": "plaid_acc_1",
            "institution_name": "Example Bank",
            "name": "Rewards Visa!",
            "mask": "4242",
        }
        self.assertEqual(
            plaid_sync.resolve_plaid_payload_filename(acc_full, {}),
            "plaid_example_bank_rewards_visa_4242_payload.json",
        )

        acc_no_inst_no_mask = {
            "account_id": "plaid_acc_2",
            "name": "Primary Checking",
            "mask": "",
        }
        fname = plaid_sync.resolve_plaid_payload_filename(acc_no_inst_no_mask, {})
        self.assertEqual(fname, "plaid_primary_checking_payload.json")
        self.assertNotIn("__", fname)

    def test_no_hardcoded_personal_last4_assumptions(self):
        # Verify arbitrary 4-digit card masks resolve via the generic slug.
        for last4 in ("9901", "8842", "4242", "1337"):
            acc = {"account_id": f"id_{last4}", "name": "Test Card", "mask": last4}
            self.assertEqual(
                plaid_sync.resolve_plaid_payload_filename(acc, {}),
                f"plaid_test_card_{last4}_payload.json",
            )
            sfin_acc = {
                "id": f"sfin_{last4}",
                "org": {"name": "Test Bank"},
                "name": f"Card {last4}",
            }
            self.assertEqual(
                simplefin_sync.resolve_simplefin_payload_filename(sfin_acc, {}),
                f"simplefin_test_bank_card_{last4}_payload.json",
            )
            teller_acc = {
                "id": f"tel_{last4}",
                "institution": {"name": "Test Bank"},
                "name": "Checking",
                "last_four": last4,
            }
            self.assertEqual(
                teller_sync.resolve_payload_filename(teller_acc, {}),
                f"teller_test_bank_checking_{last4}_payload.json",
            )
            self.assertEqual(
                csv_import.resolve_csv_payload_filename(f"export_{last4}.csv", {}),
                f"csv_export_{last4}_payload.json",
            )

    def test_account_payload_map_overrides(self):
        overrides = {
            "acc_exact_id": "custom_by_id.json",
            "9876": "custom_by_last4.json",
            "emerald": "custom_by_substring.json",
        }
        # Match by account_id
        self.assertEqual(
            plaid_sync.resolve_plaid_payload_filename(
                {"account_id": "acc_exact_id", "name": "Emerald", "mask": "9876"},
                overrides,
            ),
            "custom_by_id.json",
        )
        # Match by last4 / mask
        self.assertEqual(
            teller_sync.resolve_payload_filename(
                {"id": "other_id", "institution": {"name": "Bank"}, "name": "Card", "last_four": "9876"},
                overrides,
            ),
            "custom_by_last4.json",
        )
        # Match by case-insensitive substring
        self.assertEqual(
            simplefin_sync.resolve_simplefin_payload_filename(
                {"id": "sfin_other", "org": {"name": "Bank"}, "name": "Emerald Checking"},
                overrides,
            ),
            "custom_by_substring.json",
        )
        # CSV substring override
        self.assertEqual(
            csv_import.resolve_csv_payload_filename("2026_Emerald_Export.csv", overrides),
            "custom_by_substring.json",
        )


class TestNormalizationAndDeduplication(unittest.TestCase):
    def test_adapter_normalizers(self):
        self.assertIsNone(plaid_sync.normalize_plaid_tx({"pending": True, "amount": 10}))
        plaid_tx = plaid_sync.normalize_plaid_tx(
            {
                "transaction_id": "ptx_1",
                "pending": False,
                "amount": 42.50,
                "date": "2026-10-15",
                "merchant_name": "Blue Bottle Coffee",
                "name": "BLUE BOTTLE #12",
            }
        )
        self.assertEqual(plaid_tx["amount"], -4250)
        self.assertEqual(plaid_tx["external_id"], "plaid_ptx_1")
        self.assertEqual(plaid_tx["payee_name"], "Blue Bottle Coffee")

        sfin_tx = simplefin_sync.normalize_simplefin_tx(
            {
                "id": "stx_1",
                "pending": False,
                "amount": "-19.99",
                "posted": 1760486400,
                "payee": "Cloud Hosting",
                "description": "CLOUD HOSTING NYC",
            }
        )
        self.assertEqual(sfin_tx["amount"], -1999)
        self.assertEqual(sfin_tx["external_id"], "sfin_stx_1")
        self.assertEqual(sfin_tx["source"], "simplefin")

    def test_merge_into_payload_dedup_by_external_id_and_fingerprint(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            payload_path = os.path.join(tmpdir, "parsed_payloads", "checking_payload.json")
            tx_csv = {
                "date": "2026-10-01",
                "amount": -2500,
                "payee_name": "Corner Bakery",
                "imported_payee": "CORNER   BAKERY",
                "notes": "CSV import",
                "cleared": True,
                "source": "csv",
            }
            tx_second = {
                "external_id": "ext_2",
                "date": "2026-10-03",
                "amount": -1200,
                "payee_name": "Transit",
                "imported_payee": "Transit",
                "notes": "Metro",
                "cleared": True,
                "source": "plaid",
            }
            stats1 = common.merge_into_payload(payload_path, [tx_csv, tx_second])
            self.assertEqual(stats1, {"added": 2, "skipped": 0, "total": 2})

            # Overlapping API tx with different external_id / spacing should be skipped via fingerprint,
            # and same external_id should also be skipped.
            tx_overlap_fp = {
                "external_id": "plaid_999",
                "date": "2026-10-01",
                "amount": -2500,
                "payee_name": "Corner Bakery",
                "imported_payee": "corner bakery",
                "notes": "API sync",
                "cleared": True,
                "source": "plaid",
            }
            tx_dup_ext = {
                "external_id": "ext_2",
                "date": "2026-10-04",
                "amount": -1200,
                "payee_name": "Transit Changed",
                "imported_payee": "Transit Changed",
            }
            stats2 = common.merge_into_payload(payload_path, [tx_overlap_fp, tx_dup_ext])
            self.assertEqual(stats2, {"added": 0, "skipped": 2, "total": 2})

            with open(payload_path, "r", encoding="utf-8") as f:
                saved = json.load(f)
            # Sorted descending by date
            self.assertEqual([t["date"] for t in saved], ["2026-10-03", "2026-10-01"])


class TestCsvParsingAndSync(unittest.TestCase):
    def test_sync_csv_imports_generic_and_debit_credit(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            imports_dir = os.path.join(tmpdir, "imports")
            payloads_dir = os.path.join(tmpdir, "parsed_payloads")
            os.makedirs(imports_dir, exist_ok=True)

            generic_csv = os.path.join(imports_dir, "demo_checking_2026.csv")
            with open(generic_csv, "w", encoding="utf-8") as f:
                f.write("Account Summary,,\n")
                f.write("Beginning Balance,$1000.00,\n")
                f.write("Date,Description,Debit,Credit\n")
                f.write("10/05/2026,Grocery Market,$45.67,\n")
                f.write("10/06/2026,Payroll Deposit,,$2500.00\n")

            res = csv_import.sync_csv_imports(imports_dir, payloads_dir)
            self.assertTrue(res["enabled"])
            self.assertEqual(res["total_added"], 2)
            self.assertEqual(len(res["files"]), 1)
            self.assertEqual(res["files"][0]["payload_file"], "csv_demo_checking_2026_payload.json")

            out_path = os.path.join(payloads_dir, "csv_demo_checking_2026_payload.json")
            self.assertTrue(os.path.exists(out_path))
            with open(out_path, "r", encoding="utf-8") as f:
                txs = json.load(f)
            self.assertEqual(len(txs), 2)
            self.assertEqual(txs[0]["date"], "2026-10-06")
            self.assertEqual(txs[0]["amount"], 250000)
            self.assertEqual(txs[1]["date"], "2026-10-05")
            self.assertEqual(txs[1]["amount"], -4567)

            # Re-running deduplicates cleanly
            res2 = csv_import.sync_csv_imports(imports_dir, payloads_dir)
            self.assertEqual(res2["total_added"], 0)
            self.assertEqual(res2["files"][0]["skipped"], 2)


class TestSyncPipelineDryRun(unittest.TestCase):
    def test_dry_run_skips_writes_and_build_scripts(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            base_dir = os.path.join(tmpdir, "data")
            imports_dir = os.path.join(base_dir, "imports")
            payloads_dir = os.path.join(base_dir, "parsed_payloads")
            scripts_dir = os.path.join(tmpdir, "backend")
            os.makedirs(imports_dir, exist_ok=True)
            os.makedirs(scripts_dir, exist_ok=True)

            with open(os.path.join(imports_dir, "test_card.csv"), "w", encoding="utf-8") as f:
                f.write("Date,Description,Amount\n2026-10-10,Bookstore,-18.50\n")

            # Marker script that would fail if executed during dry-run
            marker_path = os.path.join(tmpdir, "should_not_exist.txt")
            with open(os.path.join(scripts_dir, "build_spending_data.py"), "w", encoding="utf-8") as f:
                f.write(f"open({marker_path!r}, 'w').write('ran')\n")

            cfg_path = os.path.join(tmpdir, "config.json")
            with open(cfg_path, "w", encoding="utf-8") as f:
                json.dump(
                    {
                        "enabled_adapters": ["csv"],
                        "payloads_dir": payloads_dir,
                        "imports_dir": imports_dir,
                        "scripts_dir": scripts_dir,
                    },
                    f,
                )

            summary = sync_pipeline.run_pipeline(
                base_dir=base_dir,
                only_adapter="all",
                dry_run=True,
                config_path=cfg_path,
            )
            self.assertTrue(summary["dry_run"])
            self.assertEqual(summary["adapters"]["csv"]["total_added"], 1)
            self.assertFalse(os.path.exists(payloads_dir))
            self.assertFalse(os.path.exists(marker_path))

    def test_cli_dry_run_exits_cleanly_without_creating_dir(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            base_dir = os.path.join(tmpdir, "isolated_data")
            proc = subprocess.run(
                [
                    sys.executable,
                    os.path.join(INGESTION_DIR, "sync_pipeline.py"),
                    "--base-dir",
                    base_dir,
                    "--dry-run",
                ],
                cwd=REPO_ROOT,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            self.assertIn("[Dry-Run]", proc.stdout)
            self.assertFalse(os.path.exists(base_dir))


if __name__ == "__main__":
    unittest.main()
