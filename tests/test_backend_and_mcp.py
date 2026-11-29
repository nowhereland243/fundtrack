import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from unittest import mock

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(REPO_ROOT, "backend")
MCP_SERVER_PATH = os.path.join(REPO_ROOT, "mcp_server", "server.py")

if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

from backend import api_server, build_spending_data, generate_analytics_data, push_to_cloud  # noqa: E402


def _http_request(url: str, method: str = "GET", headers=None, body: bytes = None):
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, dict(resp.headers), json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        try:
            raw = exc.read().decode("utf-8")
            return exc.code, dict(exc.headers), json.loads(raw) if raw else {}
        finally:
            exc.close()


def _write_synthetic_payload(data_dir: str) -> None:
    sample_payload = [
        {
            "id": "tx_auth_1",
            "date": "2026-01-15",
            "amount": -4250,
            "payee_name": "Blue Bottle Coffee",
            "notes": "Morning espresso at 123 Market St",
        },
        {
            "id": "tx_auth_2",
            "date": "2026-01-18",
            "amount": -2000,
            "payee_name": "OpenAI ChatGPT Plus",
            "notes": "Monthly subscription",
        },
        {
            "id": "tx_auth_3",
            "date": "2026-02-18",
            "amount": -2000,
            "payee_name": "OpenAI ChatGPT Plus",
            "notes": "Monthly subscription",
        },
        {
            "id": "tx_auth_4",
            "date": "2026-02-20",
            "amount": -18500,
            "payee_name": "Whole Foods Market",
            "notes": "Weekly groceries",
        },
    ]
    with open(os.path.join(data_dir, "csv_checking_4242_payload.json"), "w", encoding="utf-8") as f:
        json.dump(sample_payload, f)


class TestApiServerBearerAuth(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.data_dir = os.path.join(self.tmpdir.name, "parsed_payloads")
        self.sorter_dir = os.path.join(self.tmpdir.name, "sorter")
        os.makedirs(self.data_dir, exist_ok=True)
        os.makedirs(self.sorter_dir, exist_ok=True)
        _write_synthetic_payload(self.data_dir)

        self.env_patch = mock.patch.dict(
            os.environ,
            {
                "FUNDTRACK_DATA_DIR": self.data_dir,
                "FUNDTRACK_SORTER_DIR": self.sorter_dir,
                "FUNDTRACK_API_TOKEN": "test-bearer-secret-123",
            },
            clear=False,
        )
        self.env_patch.start()

        build_spending_data.build_spending_data(data_dir=self.data_dir, sorter_dir=self.sorter_dir)
        generate_analytics_data.generate_analytics_data(sorter_dir=self.sorter_dir)

        self.server = api_server.create_server("127.0.0.1", 0)
        self.port = self.server.server_address[1]
        self.base_url = f"http://127.0.0.1:{self.port}"
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        self.env_patch.stop()
        self.tmpdir.cleanup()

    def test_health_always_public(self):
        status, _, body = _http_request(f"{self.base_url}/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(body.get("status"), "ok")
        self.assertTrue(body.get("analytics_ready"))

    def test_analytics_requires_valid_bearer_token_when_configured(self):
        # Missing token -> 401
        status, _, body = _http_request(f"{self.base_url}/api/analytics-data")
        self.assertEqual(status, 401)
        self.assertFalse(body.get("success", True))

        # Wrong token -> 401
        status, _, body = _http_request(
            f"{self.base_url}/api/analytics-data",
            headers={"Authorization": "Bearer wrong-token"},
        )
        self.assertEqual(status, 401)
        self.assertFalse(body.get("success", True))

        # Non-Bearer scheme -> 401
        status, _, _ = _http_request(
            f"{self.base_url}/api/analytics-data",
            headers={"Authorization": "Basic dXNlcjpwYXNz"},
        )
        self.assertEqual(status, 401)

        # Valid token -> 200
        status, _, body = _http_request(
            f"{self.base_url}/api/analytics-data",
            headers={"Authorization": "Bearer test-bearer-secret-123"},
        )
        self.assertEqual(status, 200)
        self.assertTrue(body.get("success"))
        self.assertEqual(body.get("data", {}).get("summary", {}).get("txCount"), 4)

    def test_reclassify_requires_valid_bearer_token(self):
        payload = json.dumps({"tx_id": "tx_auth_1", "category": "Dining out"}).encode("utf-8")

        # Missing token -> 401
        status, _, _ = _http_request(
            f"{self.base_url}/api/reclassify",
            method="POST",
            headers={"Content-Type": "application/json"},
            body=payload,
        )
        self.assertEqual(status, 401)

        # Wrong token -> 401
        status, _, _ = _http_request(
            f"{self.base_url}/api/reclassify",
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer invalid-token",
            },
            body=payload,
        )
        self.assertEqual(status, 401)

        # Valid token -> 200
        status, _, body = _http_request(
            f"{self.base_url}/api/reclassify",
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer test-bearer-secret-123",
            },
            body=payload,
        )
        self.assertEqual(status, 200)
        self.assertTrue(body.get("success"))
        self.assertEqual(body.get("updated", {}).get("category"), "Dining out")

    def test_reclassify_camelcase_persists_across_reload(self):
        payload = json.dumps({
            "txId": "tx_auth_1",
            "payee": "Blue Bottle Coffee",
            "category": "Philanthropy",
            "applyToPayee": True,
            "persistRule": True,
        }).encode("utf-8")
        status, _, body = _http_request(
            f"{self.base_url}/api/reclassify",
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer test-bearer-secret-123",
            },
            body=payload,
        )
        self.assertEqual(status, 200)
        self.assertTrue(body.get("success"))
        self.assertEqual(body.get("updated", {}).get("tx_id"), "tx_auth_1")
        self.assertEqual(body.get("updated", {}).get("category"), "Philanthropy")

        # Reload analytics and confirm by_tx_id persisted
        status2, _, body2 = _http_request(
            f"{self.base_url}/api/analytics-data",
            headers={"Authorization": "Bearer test-bearer-secret-123"},
        )
        self.assertEqual(status2, 200)
        txs = body2.get("data", {}).get("allTransactions", [])
        tx1 = next((t for t in txs if t.get("id") == "tx_auth_1"), None)
        self.assertIsNotNone(tx1)
        self.assertEqual(tx1.get("category"), "Philanthropy")

    def test_cors_allows_authorization_header(self):
        status, headers, _ = _http_request(f"{self.base_url}/api/analytics-data", method="OPTIONS")
        self.assertEqual(status, 204)
        allow_headers = headers.get("Access-Control-Allow-Headers", "")
        self.assertIn("Authorization", allow_headers)

    def test_open_access_when_token_unset(self):
        with mock.patch.dict(os.environ, {"FUNDTRACK_API_TOKEN": ""}):
            status, _, body = _http_request(f"{self.base_url}/api/analytics-data")
            self.assertEqual(status, 200)
            self.assertTrue(body.get("success"))


class TestPushToCloudDryRun(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.analytics_path = os.path.join(self.tmpdir.name, "analytics_data.json")
        self.sample_data = {
            "summary": {"totalSpend": 123.45, "txCount": 2, "monthsCount": 1},
            "months": ["2026-01"],
            "allTransactions": [
                {"id": "tx1", "date": "2026-01-10", "payee": "Sample Market", "amount": 50.0, "category": "Groceries"},
                {"id": "tx2", "date": "2026-01-12", "payee": "Sample Cafe", "amount": 73.45, "category": "Dining out"},
            ],
        }
        with open(self.analytics_path, "w", encoding="utf-8") as f:
            json.dump(self.sample_data, f)

    def tearDown(self):
        self.tmpdir.cleanup()

    def test_dry_run_cloudflare_makes_no_network_calls(self):
        env = {
            **os.environ,
            "CF_ACCOUNT_ID": "acct_demo_123",
            "CF_KV_NAMESPACE_ID": "ns_demo_456",
            "CF_API_TOKEN": "cf_token_dummy",
        }
        with mock.patch.dict(os.environ, env):
            with mock.patch("urllib.request.urlopen", side_effect=AssertionError("Network call not allowed in dry-run")):
                result = push_to_cloud.push_analytics(
                    provider="cloudflare",
                    input_path=self.analytics_path,
                    dry_run=True,
                )
        self.assertEqual(result["provider"], "cloudflare")
        self.assertTrue(result["dry_run"])
        self.assertGreater(result["size_bytes"], 0)
        self.assertEqual(
            result["endpoint"],
            "https://api.cloudflare.com/client/v4/accounts/acct_demo_123/storage/kv/namespaces/ns_demo_456/values/analytics_data",
        )

        # CLI check
        proc = subprocess.run(
            [
                sys.executable,
                os.path.join(BACKEND_DIR, "push_to_cloud.py"),
                "--provider",
                "cloudflare",
                "--input",
                self.analytics_path,
                "--dry-run",
            ],
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, msg=proc.stderr)
        self.assertIn("provider=cloudflare", proc.stdout)
        self.assertIn("payload_size=", proc.stdout)
        self.assertIn("api.cloudflare.com/client/v4/accounts/acct_demo_123", proc.stdout)

    def test_dry_run_turso_normalizes_libsql_url_and_makes_no_network_calls(self):
        env = {
            **os.environ,
            "TURSO_DATABASE_URL": "libsql://fundtrack-demo.turso.io",
            "TURSO_AUTH_TOKEN": "turso_token_dummy",
        }
        with mock.patch.dict(os.environ, env):
            with mock.patch("urllib.request.urlopen", side_effect=AssertionError("Network call not allowed in dry-run")):
                result = push_to_cloud.push_analytics(
                    provider="turso",
                    input_path=self.analytics_path,
                    dry_run=True,
                )
        self.assertEqual(result["provider"], "turso")
        self.assertTrue(result["dry_run"])
        self.assertGreater(result["size_bytes"], 0)
        self.assertEqual(result["endpoint"], "https://fundtrack-demo.turso.io/v2/pipeline")

        # CLI check with FUNDTRACK_SORTER_DIR auto-resolution
        env["FUNDTRACK_SORTER_DIR"] = self.tmpdir.name
        proc = subprocess.run(
            [
                sys.executable,
                os.path.join(BACKEND_DIR, "push_to_cloud.py"),
                "--provider",
                "turso",
                "--dry-run",
            ],
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, msg=proc.stderr)
        self.assertIn("provider=turso", proc.stdout)
        self.assertIn("payload_size=", proc.stdout)
        self.assertIn("https://fundtrack-demo.turso.io/v2/pipeline", proc.stdout)


@unittest.skipUnless(os.path.exists(MCP_SERVER_PATH), "mcp_server/server.py not present yet")
class TestMcpServerTools(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.data_dir = os.path.join(self.tmpdir.name, "parsed_payloads")
        self.sorter_dir = os.path.join(self.tmpdir.name, "sorter")
        os.makedirs(self.data_dir, exist_ok=True)
        os.makedirs(self.sorter_dir, exist_ok=True)
        _write_synthetic_payload(self.data_dir)

        self.env_patch = mock.patch.dict(
            os.environ,
            {
                "FUNDTRACK_DATA_DIR": self.data_dir,
                "FUNDTRACK_SORTER_DIR": self.sorter_dir,
                "FUNDTRACK_MCP_PRIVACY_MODE": "privacy_first",
            },
            clear=False,
        )
        self.env_patch.start()
        build_spending_data.build_spending_data(data_dir=self.data_dir, sorter_dir=self.sorter_dir)
        generate_analytics_data.generate_analytics_data(sorter_dir=self.sorter_dir)

        spec = importlib.util.spec_from_file_location("fundtrack_mcp_server", MCP_SERVER_PATH)
        self.assertIsNotNone(spec)
        self.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.module)  # type: ignore[union-attr]

    def tearDown(self):
        self.env_patch.stop()
        self.tmpdir.cleanup()

    def test_mcp_tools_deterministic_and_privacy_modes(self):
        baseline = self.module.get_spending_baseline()
        self.assertEqual(baseline["txCount"], 4)
        self.assertAlmostEqual(baseline["totalSpend"], 267.50, places=2)

        maslow = self.module.get_maslow_and_persona()
        self.assertEqual(len(maslow["levels"]), 5)

        subs = self.module.get_subscriptions_and_leaks()
        self.assertGreaterEqual(subs["subscriptionCount"], 1)

        spikes = self.module.get_category_spikes(month="2026-02", threshold_pct=25.0)
        self.assertEqual(spikes["targetMonth"], "2026-02")

        # Privacy-first search masks account & strips notes
        pf_search = self.module.search_transactions(query="Blue Bottle")
        self.assertEqual(pf_search["privacyMode"], "privacy_first")
        self.assertEqual(pf_search["returnedCount"], 1)
        self.assertNotIn("notes", pf_search["transactions"][0])
        self.assertEqual(pf_search["transactions"][0]["account"], "Checking Account")

        # Forensic search returns full raw row
        with mock.patch.dict(os.environ, {"FUNDTRACK_MCP_PRIVACY_MODE": "forensic"}):
            forensic_search = self.module.search_transactions(query="Blue Bottle")
            self.assertEqual(forensic_search["privacyMode"], "forensic")
            self.assertIn("notes", forensic_search["transactions"][0])

        # Reclassify via MCP requires explicit FUNDTRACK_MCP_ALLOW_WRITES=true
        with mock.patch.dict(os.environ, {"FUNDTRACK_MCP_ALLOW_WRITES": "true"}):
            reclass = self.module.reclassify_transaction(category="Dining out", tx_id="tx_auth_1")
            self.assertEqual(reclass["updated"]["category"], "Dining out")


if __name__ == "__main__":
    unittest.main()
