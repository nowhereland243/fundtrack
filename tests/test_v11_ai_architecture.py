import asyncio
import base64
import hashlib
import io
import json
import os
import re
import sys
import tempfile
import unittest
from unittest import mock
from urllib.parse import parse_qs, urlencode, urlparse

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

from backend import build_spending_data, generate_analytics_data  # noqa: E402
from mcp_server import oauth as mcp_oauth  # noqa: E402
from mcp_server import server as mcp_server  # noqa: E402
from mcp_server import ui_apps as mcp_ui_apps  # noqa: E402


async def _call_asgi(app, method: str, path: str, query_string: str = "", headers=None, body: bytes = b""):
    req_headers = [(k.lower().encode("latin-1"), v.encode("latin-1")) for k, v in (headers or {}).items()]
    scope = {
        "type": "http",
        "scheme": "https",
        "method": method.upper(),
        "path": path,
        "query_string": query_string.encode("utf-8"),
        "headers": req_headers,
    }
    sent_body = False

    async def receive():
        nonlocal sent_body
        if not sent_body:
            sent_body = True
            return {"type": "http.request", "body": body, "more_body": False}
        return {"type": "http.disconnect"}

    messages = []

    async def send(msg):
        messages.append(msg)

    await app(scope, receive, send)
    start = next(m for m in messages if m["type"] == "http.response.start")
    resp_body = b"".join(m.get("body", b"") for m in messages if m["type"] == "http.response.body")
    resp_headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in start.get("headers", [])}
    return start["status"], resp_headers, resp_body


class TestOAuth21Middleware(unittest.TestCase):
    def setUp(self):
        async def ok_app(scope, receive, send):
            payload = b'{"ok":true}'
            await send({"type": "http.response.start", "status": 200, "headers": [(b"content-type", b"application/json")]})
            await send({"type": "http.response.body", "body": payload})

        self.mw = mcp_oauth.OAuth21ASGIMiddleware(
            ok_app,
            passphrase="correct-horse-battery",
            public_url="https://mcp.example.com",
            static_token="static-cli-token-999",
        )

    def test_discovery_dcr_pkce_and_refresh_rotation(self):
        async def run():
            # 1. RFC 9728 Protected Resource Metadata
            st, _, body = await _call_asgi(self.mw, "GET", "/.well-known/oauth-protected-resource")
            self.assertEqual(st, 200)
            prm = json.loads(body.decode("utf-8"))
            self.assertEqual(prm["resource"], "https://mcp.example.com/mcp")
            self.assertEqual(prm["authorization_servers"], ["https://mcp.example.com"])

            # 2. RFC 8414 Authorization Server Metadata
            st, _, body = await _call_asgi(self.mw, "GET", "/.well-known/oauth-authorization-server")
            self.assertEqual(st, 200)
            asm = json.loads(body.decode("utf-8"))
            self.assertEqual(asm["code_challenge_methods_supported"], ["S256"])

            # 3. DCR rejects invalid redirect_uri and accepts https
            st_bad, _, _ = await _call_asgi(
                self.mw,
                "POST",
                "/oauth/register",
                headers={"Content-Type": "application/json"},
                body=json.dumps({"redirect_uris": ["http://evil.example.com/cb"]}).encode("utf-8"),
            )
            self.assertEqual(st_bad, 400)

            redirect_uri = "https://claude.ai/api/mcp/auth_callback"
            st_reg, _, reg_body = await _call_asgi(
                self.mw,
                "POST",
                "/oauth/register",
                headers={"Content-Type": "application/json"},
                body=json.dumps({"redirect_uris": [redirect_uri], "client_name": "Claude Web"}).encode("utf-8"),
            )
            self.assertEqual(st_reg, 201)
            client_id = json.loads(reg_body.decode("utf-8"))["client_id"]

            # 4. Unauthenticated /mcp returns 401 with WWW-Authenticate resource_metadata
            st_401, hdrs_401, _ = await _call_asgi(self.mw, "POST", "/mcp", body=b"{}")
            self.assertEqual(st_401, 401)
            self.assertIn("resource_metadata=", hdrs_401.get("www-authenticate", ""))

            # 5. GET /oauth/authorize renders CSRF form
            verifier = "v" * 64
            challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("ascii")).digest()).decode("ascii").rstrip("=")
            qs = urlencode({
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "state": "xyz123",
                "code_challenge": challenge,
                "code_challenge_method": "S256",
                "scope": "fundtrack:read",
            })
            st_auth, _, html_bytes = await _call_asgi(self.mw, "GET", "/oauth/authorize", query_string=qs)
            self.assertEqual(st_auth, 200)
            m = re.search(r'name="csrf_token" value="([^"]+)"', html_bytes.decode("utf-8"))
            self.assertIsNotNone(m)
            csrf = m.group(1)

            # 6. Wrong passphrase -> 401
            bad_form = urlencode({
                "csrf_token": csrf,
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "state": "xyz123",
                "code_challenge": challenge,
                "code_challenge_method": "S256",
                "scope": "fundtrack:read",
                "passphrase": "wrong-password",
            }).encode("utf-8")
            st_wrong, _, html_wrong = await _call_asgi(self.mw, "POST", "/oauth/authorize", body=bad_form)
            self.assertEqual(st_wrong, 401)
            m2 = re.search(r'name="csrf_token" value="([^"]+)"', html_wrong.decode("utf-8"))
            self.assertIsNotNone(m2)
            csrf2 = m2.group(1)

            # 7. Correct passphrase -> 302 with code
            ok_form = urlencode({
                "csrf_token": csrf2,
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "state": "xyz123",
                "code_challenge": challenge,
                "code_challenge_method": "S256",
                "scope": "fundtrack:read",
                "passphrase": "correct-horse-battery",
            }).encode("utf-8")
            st_ok, hdrs_ok, _ = await _call_asgi(self.mw, "POST", "/oauth/authorize", body=ok_form)
            self.assertEqual(st_ok, 302)
            loc = hdrs_ok["location"]
            parsed_loc = urlparse(loc)
            code = parse_qs(parsed_loc.query)["code"][0]
            self.assertEqual(parse_qs(parsed_loc.query)["state"][0], "xyz123")

            # 8. Invalid PKCE verifier fails (and consumes code)
            bad_tok = urlencode({
                "grant_type": "authorization_code",
                "code": code,
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "code_verifier": "z" * 64,
            }).encode("utf-8")
            st_bad_tok, _, _ = await _call_asgi(self.mw, "POST", "/oauth/token", body=bad_tok)
            self.assertEqual(st_bad_tok, 400)

            # Re-issue code for valid PKCE exchange
            csrf3 = self.mw.store.issue_csrf_token()
            ok_form3 = urlencode({
                "csrf_token": csrf3,
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "state": "s2",
                "code_challenge": challenge,
                "code_challenge_method": "S256",
                "scope": "fundtrack:read",
                "passphrase": "correct-horse-battery",
            }).encode("utf-8")
            _, hdrs_ok3, _ = await _call_asgi(self.mw, "POST", "/oauth/authorize", body=ok_form3)
            code2 = parse_qs(urlparse(hdrs_ok3["location"]).query)["code"][0]

            tok_form = urlencode({
                "grant_type": "authorization_code",
                "code": code2,
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "code_verifier": verifier,
            }).encode("utf-8")
            st_tok, _, tok_body = await _call_asgi(self.mw, "POST", "/oauth/token", body=tok_form)
            self.assertEqual(st_tok, 200)
            toks = json.loads(tok_body.decode("utf-8"))
            access_token = toks["access_token"]
            refresh_token = toks["refresh_token"]

            # 9. Access /mcp with OAuth access token
            st_mcp, _, _ = await _call_asgi(
                self.mw, "POST", "/mcp", headers={"Authorization": f"Bearer {access_token}"}, body=b"{}"
            )
            self.assertEqual(st_mcp, 200)

            # 10. Rotate refresh token via JSON Content-Type (tests bytes header fix) & verify old token invalidation
            new_rt_payload = json.dumps({"grant_type": "refresh_token", "refresh_token": refresh_token}).encode("utf-8")
            st_rot, _, rot_body = await _call_asgi(
                self.mw,
                "POST",
                "/oauth/token",
                headers={"Content-Type": "application/json"},
                body=new_rt_payload,
            )
            self.assertEqual(st_rot, 200)
            self.assertNotEqual(json.loads(rot_body.decode("utf-8"))["refresh_token"], refresh_token)

            st_reuse, _, _ = await _call_asgi(
                self.mw,
                "POST",
                "/oauth/token",
                headers={"Content-Type": "application/json"},
                body=new_rt_payload,
            )
            self.assertEqual(st_reuse, 400)

            # 11. Invalid scope rejected with 400 invalid_scope
            bad_scope_qs = urlencode({
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "code_challenge": challenge,
                "code_challenge_method": "S256",
                "scope": "admin:all",
            })
            st_scope, _, scope_body = await _call_asgi(self.mw, "GET", "/oauth/authorize", query_string=bad_scope_qs)
            self.assertEqual(st_scope, 400)
            self.assertEqual(json.loads(scope_body.decode("utf-8"))["error"], "invalid_scope")

            # 12. Rate limiting triggers 429 after 5 failed passphrase attempts
            for _ in range(5):
                c_tok = self.mw.store.issue_csrf_token()
                f_bad = urlencode({
                    "csrf_token": c_tok,
                    "client_id": client_id,
                    "redirect_uri": redirect_uri,
                    "code_challenge": challenge,
                    "code_challenge_method": "S256",
                    "scope": "fundtrack:read",
                    "passphrase": "bad",
                }).encode("utf-8")
                await _call_asgi(self.mw, "POST", "/oauth/authorize", body=f_bad)
            c_tok_6 = self.mw.store.issue_csrf_token()
            f_6 = urlencode({
                "csrf_token": c_tok_6,
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "code_challenge": challenge,
                "code_challenge_method": "S256",
                "scope": "fundtrack:read",
                "passphrase": "correct-horse-battery",
            }).encode("utf-8")
            st_429, _, _ = await _call_asgi(self.mw, "POST", "/oauth/authorize", body=f_6)
            self.assertEqual(st_429, 429)

            # 11. Static Bearer token fallback works
            st_static, _, _ = await _call_asgi(
                self.mw, "POST", "/mcp", headers={"Authorization": "Bearer static-cli-token-999"}, body=b"{}"
            )
            self.assertEqual(st_static, 200)

        asyncio.run(run())

    def test_oauth_state_persistence_across_restart(self):
        with tempfile.TemporaryDirectory() as td:
            state_path = os.path.join(td, "oauth_state.json")
            s1 = mcp_oauth.OAuth21Store("pw-123", state_file=state_path)
            client = s1.register_client(["https://claude.ai/api/mcp/auth_callback"], "Claude")
            toks = s1._mint_token_pair(client["client_id"], "fundtrack:read")

            # Simulate restart by loading a fresh store from the same file
            s2 = mcp_oauth.OAuth21Store("pw-123", state_file=state_path)
            self.assertIn(client["client_id"], s2.clients)
            self.assertTrue(s2.is_valid_access_token(toks["access_token"]))


class TestV11McpToolsAndUiApps(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.data_dir = os.path.join(self.tmpdir.name, "parsed_payloads")
        self.sorter_dir = os.path.join(self.tmpdir.name, "sorter")
        os.makedirs(self.data_dir, exist_ok=True)
        os.makedirs(self.sorter_dir, exist_ok=True)

        payload = [
            {"id": "tx_1", "date": "2026-01-05", "amount": -1500, "imported_payee": "NETFLIX.COM", "account": "Chase Sapphire 9999", "notes": ""},
            {"id": "tx_2", "date": "2026-02-05", "amount": -2000, "imported_payee": "NETFLIX.COM", "account": "Chase Sapphire 9999", "notes": ""},
            {"id": "tx_3", "date": "2026-01-12", "amount": -2000, "imported_payee": "OPENAI *CHATGPT", "account": "Chase Sapphire 9999", "notes": ""},
            {"id": "tx_4", "date": "2026-02-12", "amount": -2000, "imported_payee": "OPENAI *CHATGPT", "account": "Chase Sapphire 9999", "notes": ""},
            {"id": "tx_5", "date": "2026-02-14", "amount": -2000, "imported_payee": "ANTHROPIC CLAUDE", "account": "Chase Sapphire 9999", "notes": ""},
            {"id": "tx_6", "date": "2026-02-15", "amount": -650, "imported_payee": "BLUE BOTTLE COFFEE", "account": "Chase Sapphire 9999", "notes": ""},
            {"id": "tx_7", "date": "2026-02-20", "amount": -15000, "imported_payee": "MOMA MEMBERSHIP", "account": "Chase Sapphire 9999", "notes": ""},
            {"id": "tx_8", "date": "2026-02-22", "amount": -8500, "imported_payee": "TRADER JOES", "account": "Chase Sapphire 9999", "notes": ""},
        ]
        with open(os.path.join(self.data_dir, "chase_sapphire_payload.json"), "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)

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

        # Tag tx_8 as a Life Moment in analytics_data.json to test exclude_life_moments
        ana_path = os.path.join(self.sorter_dir, "analytics_data.json")
        with open(ana_path, "r", encoding="utf-8") as f:
            ana = json.load(f)
        for tx in ana.get("allTransactions", []):
            if tx.get("id") == "tx_8":
                tx["isLifeMoment"] = True
        with open(ana_path, "w", encoding="utf-8") as f:
            json.dump(ana, f, indent=2)

    def tearDown(self):
        self.env_patch.stop()
        self.tmpdir.cleanup()

    def test_baseline_range_and_life_moments(self):
        res_all = mcp_server.get_spending_baseline(start_month="2026-01", end_month="2026-02")
        self.assertEqual(res_all["scope"]["monthsCount"], 2)
        res_excl = mcp_server.get_spending_baseline(
            start_month="2026-01", end_month="2026-02", exclude_life_moments=True
        )
        self.assertAlmostEqual(res_all["totalSpend"] - res_excl["totalSpend"], 85.0, places=2)

    def test_compare_periods_and_pace_and_hikes_and_tax_and_stress(self):
        cmp_res = mcp_server.compare_periods("2026-01", "2026-02")
        self.assertEqual(cmp_res["periodA"]["totalSpend"], 35.0)
        self.assertGreater(cmp_res["totalDeltaAmount"], 0)

        pace = mcp_server.get_month_pace_and_rhythm(month="2026-02", flex_budget_target=200.0)
        self.assertEqual(pace["targetMonth"], "2026-02")
        self.assertIn("weekendToWeekdayRatio", pace["rhythm"])

        hikes = mcp_server.detect_price_hikes_and_overlaps(lookback_months=12, min_hike_pct=5.0)
        self.assertGreaterEqual(hikes["priceHikesCount"], 1)
        self.assertEqual(hikes["priceHikes"][0]["payee"], "NETFLIX.COM")
        self.assertGreaterEqual(hikes["littleTaps"]["txCount"], 5)

        tax = mcp_server.get_tax_and_deductible_summary(tax_year="2026")
        self.assertEqual(tax["taxYear"], "2026")
        self.assertGreater(tax["totalPotentiallyDeductible"], 0)

        stress = mcp_server.simulate_cashflow_stress_test(
            monthly_income=8000.0,
            liquid_cash=24000.0,
            income_drop_pct=25.0,
            category_cuts={"AI + Tech": 50.0},
            annual_return_pct=7.0,
        )
        self.assertEqual(stress["stressedScenario"]["stressedMonthlyIncome"], 6000.0)
        self.assertGreater(stress["stressedScenario"]["recoveredMonthlySavings"], 0)
        self.assertGreater(stress["compoundedSavingsProjection"]["10Y"], 0)

    def test_ui_apps_concept_a_colors_and_pure_english(self):
        pulse_html = mcp_ui_apps.render_pulse_card_html()
        confirm_html = mcp_ui_apps.render_reclassify_confirm_html()
        for html_doc in (pulse_html, confirm_html):
            self.assertNotRegex(html_doc, r"[\u4e00-\u9fff]")
            self.assertNotIn("#F59E0B", html_doc)
            self.assertNotIn("#E07A5F", html_doc)
        self.assertIn("#A3E635", pulse_html)
        self.assertIn("#2DD4BF", pulse_html)


class _FakeHttpResp:
    def __init__(self, payload: dict):
        self._data = json.dumps(payload).encode("utf-8")

    def read(self):
        return self._data

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


class TestMultiProviderByoApi(unittest.TestCase):
    def test_redact_for_ai_strips_pii(self):
        raw = "CAFE 123 Main St john@example.com 555-123-4567 (4321)"
        redacted = build_spending_data._redact_for_ai(raw)
        self.assertNotIn("123 Main St", redacted)
        self.assertNotIn("john@example.com", redacted)
        self.assertNotIn("555-123-4567", redacted)
        self.assertNotIn("4321", redacted)

    def test_gemini_anthropic_openai_and_auto_routing(self):
        norm_key = "mystery cafe john@example.com 4321"
        unknown = [(norm_key, "MYSTERY CAFE john@example.com (4321)")]
        cats = ["Dining out", "Shopping"]
        captured_bodies = []

        def _make_urlopen(resp_payload):
            def _fake_urlopen(req, timeout=20):
                captured_bodies.append(req.data.decode("utf-8"))
                return _FakeHttpResp(resp_payload)
            return _fake_urlopen

        # Gemini (remaps m_1 -> norm_key, drops out-of-batch m_99, and never sends raw norm_key PII)
        with mock.patch.dict(os.environ, {"FUNDTRACK_AI_PROVIDER": "gemini", "GEMINI_API_KEY": "g-key"}, clear=False):
            with mock.patch("urllib.request.urlopen", side_effect=_make_urlopen({
                "candidates": [{"content": {"parts": [{"text": '{"m_1": "Dining out", "m_99": "Shopping"}'}]}}]
            })):
                self.assertEqual(build_spending_data.classify_unknown_payees(unknown, cats), {norm_key: "Dining out"})

        self.assertIn("m_1", captured_bodies[-1])
        self.assertNotIn("john@example.com", captured_bodies[-1])
        self.assertNotIn("4321", captured_bodies[-1])

        # Anthropic (handles markdown code fences)
        with mock.patch.dict(os.environ, {"FUNDTRACK_AI_PROVIDER": "anthropic", "ANTHROPIC_API_KEY": "a-key"}, clear=False):
            with mock.patch("urllib.request.urlopen", side_effect=_make_urlopen({
                "content": [{"type": "text", "text": '```json\n{"m_1": "Dining out"}\n```'}]
            })):
                self.assertEqual(build_spending_data.classify_unknown_payees(unknown, cats), {norm_key: "Dining out"})

        # OpenAI
        with mock.patch.dict(os.environ, {"FUNDTRACK_AI_PROVIDER": "openai", "OPENAI_API_KEY": "o-key"}, clear=False):
            with mock.patch("urllib.request.urlopen", side_effect=_make_urlopen({
                "choices": [{"message": {"content": '{"m_1": "Shopping"}'}}]
            })):
                self.assertEqual(build_spending_data.classify_unknown_payees(unknown, cats), {norm_key: "Shopping"})

        # Auto selects Anthropic when Gemini is unset
        with mock.patch.dict(os.environ, {
            "FUNDTRACK_AI_PROVIDER": "auto",
            "GEMINI_API_KEY": "",
            "ANTHROPIC_API_KEY": "a-key",
            "OPENAI_API_KEY": "",
        }, clear=False):
            with mock.patch("urllib.request.urlopen", side_effect=_make_urlopen({
                "content": [{"type": "text", "text": '{"m_1": "Dining out"}'}]
            })):
                self.assertEqual(build_spending_data.classify_unknown_payees(unknown, cats), {norm_key: "Dining out"})


if __name__ == "__main__":
    unittest.main()
