import base64
import json
import os
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from ingestion import enablebanking_sync, simplefin_sync


def _b64url_decode(segment: str) -> bytes:
    pad = "=" * ((4 - len(segment) % 4) % 4)
    return base64.urlsafe_b64decode(segment + pad)


class TestEnableBankingAndSynci(unittest.TestCase):
    def test_build_enablebanking_jwt_structure_and_signature(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            priv_path = os.path.join(tmpdir, "eb_priv.pem")
            pub_path = os.path.join(tmpdir, "eb_pub.pem")
            subprocess.run(
                ["openssl", "genrsa", "-out", priv_path, "2048"],
                check=True,
                capture_output=True,
            )
            subprocess.run(
                ["openssl", "rsa", "-in", priv_path, "-pubout", "-out", pub_path],
                check=True,
                capture_output=True,
            )

            token = enablebanking_sync.build_enablebanking_jwt("app-uuid-123", priv_path, ttl_seconds=600)
            parts = token.split(".")
            self.assertEqual(len(parts), 3)

            header = json.loads(_b64url_decode(parts[0]).decode("utf-8"))
            payload = json.loads(_b64url_decode(parts[1]).decode("utf-8"))
            self.assertEqual(header["typ"], "JWT")
            self.assertEqual(header["alg"], "RS256")
            self.assertEqual(header["kid"], "app-uuid-123")
            self.assertEqual(payload["iss"], "enablebanking.com")
            self.assertEqual(payload["aud"], "api.enablebanking.com")
            self.assertEqual(payload["exp"] - payload["iat"], 600)

            sig_path = os.path.join(tmpdir, "sig.bin")
            with open(sig_path, "wb") as f:
                f.write(_b64url_decode(parts[2]))

            signing_input = f"{parts[0]}.{parts[1]}".encode("ascii")
            verify = subprocess.run(
                ["openssl", "dgst", "-sha256", "-verify", pub_path, "-signature", sig_path],
                input=signing_input,
                capture_output=True,
            )
            self.assertEqual(verify.returncode, 0, verify.stderr.decode("utf-8", errors="ignore"))

    def test_normalize_enablebanking_tx_dbit_crdt_and_pending(self):
        pending_tx = {
            "status": "PDNG",
            "booking_date": "2026-11-28",
            "credit_debit_indicator": "DBIT",
            "transaction_amount": {"amount": "14.50", "currency": "EUR"},
        }
        self.assertIsNone(enablebanking_sync.normalize_enablebanking_tx(pending_tx))

        debit_tx = {
            "status": "BOOK",
            "entry_reference": "ref-001",
            "booking_date": "2026-11-27",
            "credit_debit_indicator": "DBIT",
            "transaction_amount": {"amount": "42.75", "currency": "EUR"},
            "creditor": {"name": "Rewe Markt Berlin"},
            "remittance_information": ["REWE SAGT DANKE", "BERLIN"],
        }
        norm_debit = enablebanking_sync.normalize_enablebanking_tx(debit_tx)
        self.assertIsNotNone(norm_debit)
        self.assertEqual(norm_debit["external_id"], "eb_ref-001")
        self.assertEqual(norm_debit["amount"], -4275)
        self.assertEqual(norm_debit["payee_name"], "Rewe Markt Berlin")
        self.assertEqual(norm_debit["date"], "2026-11-27")
        self.assertEqual(norm_debit["source"], "enablebanking")

        credit_tx = {
            "status": "BOOK",
            "transaction_id": "tx-002",
            "value_date": "2026-11-26",
            "credit_debit_indicator": "CRDT",
            "transaction_amount": {"amount": "2500.00", "currency": "EUR"},
            "debtor": {"name": "ACME GmbH Payroll"},
            "remittance_information": ["Salary Nov"],
        }
        norm_credit = enablebanking_sync.normalize_enablebanking_tx(credit_tx)
        self.assertEqual(norm_credit["external_id"], "eb_tx-002")
        self.assertEqual(norm_credit["amount"], 250000)
        self.assertEqual(norm_credit["payee_name"], "ACME GmbH Payroll")

    def test_fetch_enablebanking_transactions_pagination(self):
        pages = [
            {"transactions": [{"entry_reference": "t1"}], "continuation_key": "cursor-2"},
            {"transactions": [{"entry_reference": "t2"}], "continuation_key": None},
        ]
        with patch.object(enablebanking_sync, "_eb_request", side_effect=pages) as mock_req:
            txs = enablebanking_sync.fetch_enablebanking_transactions("jwt-tok", "uid-1", "2026-10-01")
            self.assertEqual(len(txs), 2)
            self.assertEqual([t["entry_reference"] for t in txs], ["t1", "t2"])
            self.assertEqual(mock_req.call_count, 2)
            self.assertIn("continuation_key=cursor-2", mock_req.call_args_list[1][0][1])

    def test_sync_enablebanking_merges_and_deduplicates(self):
        sample_txs = [
            {
                "status": "BOOK",
                "entry_reference": "eb-100",
                "booking_date": "2026-11-25",
                "credit_debit_indicator": "DBIT",
                "transaction_amount": {"amount": "19.99", "currency": "EUR"},
                "creditor": {"name": "Spotify AB"},
                "remittance_information": ["Spotify Premium"],
            }
        ]
        with tempfile.TemporaryDirectory() as tmpdir:
            cfg = {
                "enablebanking": {
                    "app_id": "app-1",
                    "key_path": "/tmp/fake.pem",
                    "accounts": [
                        {
                            "uid": "acc-eu-1",
                            "aspsp_name": "N26",
                            "name": "Main",
                            "iban": "DE89370400440532013000",
                        }
                    ],
                }
            }
            with (
                patch.object(enablebanking_sync, "build_enablebanking_jwt", return_value="fake.jwt.tok"),
                patch.object(enablebanking_sync, "fetch_enablebanking_transactions", return_value=sample_txs),
            ):
                dry = enablebanking_sync.sync_enablebanking(cfg, tmpdir, dry_run=True)
                self.assertTrue(dry["enabled"])
                self.assertEqual(dry["total_added"], 1)
                self.assertEqual(os.listdir(tmpdir), [])

                first = enablebanking_sync.sync_enablebanking(cfg, tmpdir, dry_run=False)
                self.assertEqual(first["total_added"], 1)
                self.assertEqual(len(os.listdir(tmpdir)), 1)

                second = enablebanking_sync.sync_enablebanking(cfg, tmpdir, dry_run=False)
                self.assertEqual(second["total_added"], 0)

    def test_simplefin_accepts_synci_eu_access_url(self):
        class _FakeResp:
            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def read(self):
                return json.dumps({"accounts": [], "errors": []}).encode("utf-8")

        with patch("urllib.request.urlopen", return_value=_FakeResp()) as mock_open:
            data = simplefin_sync.fetch_simplefin_accounts("https://tok1:sec2@api.synci.io/simplefin", days_back=30)
            self.assertEqual(data["accounts"], [])
            req_obj = mock_open.call_args[0][0]
            self.assertTrue(req_obj.full_url.startswith("https://api.synci.io/simplefin/accounts?start-date="))
            self.assertTrue(req_obj.headers["Authorization"].startswith("Basic "))


if __name__ == "__main__":
    unittest.main()
