#!/usr/bin/env python3
"""
FundTrack Lightweight HTTP API Server (Python stdlib)
Serves live spending analytics and handles transaction reclassification overrides.

Endpoints:
  GET  /api/health
  GET  /api/analytics-data
  GET  /api/alerts
  POST /api/reclassify
  POST /api/patch
  POST /api/verify-claims
"""

import json
import os
import sys
import threading
import traceback
import urllib.parse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, Optional

try:
    from backend.build_spending_data import (
        build_spending_data,
        get_config_paths,
        load_json_safe,
        normalize_payee_key,
        save_json,
    )
    from backend.generate_analytics_data import generate_analytics_data
    from backend.insights import compute_coverage_gaps, detect_open_alerts
    from backend.patch_protocol import (
        apply_patch_operations,
        load_alert_state,
        parse_fenced_blocks,
        verify_claims,
    )
    from backend.security import (
        bearer_matches,
        is_allowed_loopback_http_host,
        is_loopback_host,
        parse_cors_allowlist,
        validate_category,
        validate_payee,
        validate_tx_id,
    )
except ImportError:
    from build_spending_data import (
        build_spending_data,
        get_config_paths,
        load_json_safe,
        normalize_payee_key,
        save_json,
    )
    from generate_analytics_data import generate_analytics_data
    from insights import compute_coverage_gaps, detect_open_alerts
    from patch_protocol import (
        apply_patch_operations,
        load_alert_state,
        parse_fenced_blocks,
        verify_claims,
    )
    from security import (
        bearer_matches,
        is_allowed_loopback_http_host,
        is_loopback_host,
        parse_cors_allowlist,
        validate_category,
        validate_payee,
        validate_tx_id,
    )


REBUILD_LOCK = threading.Lock()
MAX_REQUEST_BYTES = 64 * 1024  # 64 KiB
MAX_OVERRIDE_ENTRIES = 10_000


def _get_cors_allowlist() -> list[str]:
    return parse_cors_allowlist(os.environ.get("FUNDTRACK_CORS_ORIGIN", ""))


def _get_api_token() -> str:
    return os.environ.get("FUNDTRACK_API_TOKEN", "").strip()


def _allow_anonymous() -> bool:
    return os.environ.get("FUNDTRACK_ALLOW_ANONYMOUS", "").strip().lower() == "true"


def _update_overrides_and_rebuild(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Persist transaction/payee reclassification override and rebuild analytics."""
    category = validate_category(payload.get("category"))
    tx_id = validate_tx_id(
        payload.get("tx_id") if "tx_id" in payload else (payload.get("txId") if "txId" in payload else payload.get("id"))
    )
    payee = validate_payee(payload.get("payee"))
    keyword = validate_payee(payload.get("keyword"))
    apply_to_payee = bool(
        payload.get("apply_to_payee") if "apply_to_payee" in payload else payload.get("applyToPayee", False)
    )
    persist_rule = bool(
        payload.get("persist_rule") if "persist_rule" in payload else payload.get("persistRule", False)
    )

    if not tx_id and not payee and not keyword:
        raise ValueError("Provide at least one target: 'tx_id', 'payee', or 'keyword'")

    data_dir, sorter_dir, rules_file = get_config_paths()
    os.makedirs(sorter_dir, exist_ok=True)

    with REBUILD_LOCK:
        overrides_path = os.path.join(sorter_dir, "manual_overrides.json")
        overrides = load_json_safe(overrides_path, {"by_tx_id": {}, "by_payee": {}})
        by_tx_id = overrides.setdefault("by_tx_id", {})
        by_payee = overrides.setdefault("by_payee", {})

        updated: Dict[str, Any] = {"category": category}

        if tx_id:
            if tx_id not in by_tx_id and len(by_tx_id) >= MAX_OVERRIDE_ENTRIES:
                raise ValueError("Transaction override capacity limit reached")
            by_tx_id[tx_id] = category
            updated["tx_id"] = tx_id

        if payee and (apply_to_payee or not tx_id):
            norm_payee = normalize_payee_key(payee)
            if norm_payee:
                if norm_payee not in by_payee and len(by_payee) >= MAX_OVERRIDE_ENTRIES:
                    raise ValueError("Payee override capacity limit reached")
                by_payee[norm_payee] = category
                updated["payee"] = norm_payee

        save_json(overrides_path, overrides)

        if keyword or (persist_rule and payee):
            rule_kw = normalize_payee_key(keyword or payee)
            if len(rule_kw) >= 3:
                confirmed_path = os.path.join(sorter_dir, "confirmed_rules.json")
                existing_rules = load_json_safe(confirmed_path, None)
                if isinstance(existing_rules, dict):
                    rules_list = existing_rules.setdefault("confirmed_rules", [])
                    rules_list.append({"keyword": rule_kw, "category": category})
                    save_json(confirmed_path, existing_rules)
                elif isinstance(existing_rules, list):
                    existing_rules.append({"keyword": rule_kw, "category": category})
                    save_json(confirmed_path, existing_rules)
                else:
                    save_json(confirmed_path, [{"keyword": rule_kw, "category": category}])
                updated["keyword"] = rule_kw

        build_spending_data(data_dir=data_dir, sorter_dir=sorter_dir, rules_file=rules_file)
        analytics = generate_analytics_data(sorter_dir=sorter_dir, rules_file=rules_file)

    return {
        "updated": updated,
        "summary": analytics.get("summary", {}),
    }


class FundTrackRequestHandler(BaseHTTPRequestHandler):
    """HTTP handler for FundTrack health, analytics payload, and reclassification."""

    server_version = "FundTrackAPI"
    sys_version = ""

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        print(f"[API] {self.address_string()} - {format % args}")

    def _send_security_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
        self.send_header("Referrer-Policy", "no-referrer")

    def _send_cors_headers(self) -> None:
        allowlist = _get_cors_allowlist()
        req_origin = (self.headers.get("Origin") or "").strip()
        if "*" in allowlist:
            self.send_header("Access-Control-Allow-Origin", "*")
        elif req_origin and req_origin in allowlist:
            self.send_header("Access-Control-Allow-Origin", req_origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization")

    def _check_auth(self) -> tuple[bool, int, str]:
        """Return (allowed, status_code, error_message)."""
        expected = _get_api_token()
        if expected:
            if bearer_matches(self.headers.get("Authorization"), expected):
                return True, 200, ""
            return False, HTTPStatus.UNAUTHORIZED, "Unauthorized: missing or invalid Bearer token"

        if _allow_anonymous():
            return True, 200, ""

        bound_host = str(self.server.server_address[0]) if self.server and self.server.server_address else ""
        if is_loopback_host(bound_host):
            host_hdr = self.headers.get("Host") or ""
            if is_allowed_loopback_http_host(host_hdr):
                return True, 200, ""
            return False, HTTPStatus.FORBIDDEN, "Forbidden: invalid Host header for loopback access"

        return False, HTTPStatus.UNAUTHORIZED, "Unauthorized: FUNDTRACK_API_TOKEN is required"

    def _send_auth_error(self, status: int, message: str) -> None:
        extra = {"WWW-Authenticate": "Bearer"} if status == HTTPStatus.UNAUTHORIZED else None
        self._send_json(status, {"success": False, "error": message}, extra_headers=extra)

    def _send_json(
        self,
        status: int,
        body: Dict[str, Any],
        extra_headers: Optional[Dict[str, str]] = None,
    ) -> None:
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self._send_security_headers()
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_security_headers()
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:
        path = urllib.parse.urlparse(self.path).path.rstrip("/") or "/"
        _, sorter_dir, _ = get_config_paths()
        analytics_path = os.path.join(sorter_dir, "analytics_data.json")

        if path == "/api/health":
            self._send_json(
                HTTPStatus.OK,
                {
                    "status": "ok",
                    "service": "fundtrack-api",
                    "analytics_ready": os.path.exists(analytics_path),
                },
            )
            return

        if path == "/api/analytics-data":
            ok, status, err_msg = self._check_auth()
            if not ok:
                self._send_auth_error(status, err_msg)
                return
            if not os.path.exists(analytics_path):
                self._send_json(
                    HTTPStatus.NOT_FOUND,
                    {"success": False, "error": "analytics_data.json not found"},
                )
                return
            try:
                data = load_json_safe(analytics_path, {})
                self._send_json(HTTPStatus.OK, {"success": True, "data": data})
            except Exception:  # noqa: BLE001
                traceback.print_exc(file=sys.stderr)
                self._send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"success": False, "error": "Internal server error"},
                )
            return

        if path == "/api/alerts":
            ok, status, err_msg = self._check_auth()
            if not ok:
                self._send_auth_error(status, err_msg)
                return
            if not os.path.exists(analytics_path):
                self._send_json(
                    HTTPStatus.NOT_FOUND,
                    {"success": False, "error": "analytics_data.json not found"},
                )
                return
            try:
                data = load_json_safe(analytics_path, {})
                alerts = detect_open_alerts(data, privacy_mode="forensic")
                coverage = compute_coverage_gaps(data)
                alert_state = load_alert_state(sorter_dir)
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "success": True,
                        "alerts": alerts,
                        "coverage": coverage,
                        "alertState": alert_state,
                    },
                )
            except Exception:  # noqa: BLE001
                traceback.print_exc(file=sys.stderr)
                self._send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"success": False, "error": "Internal server error"},
                )
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"success": False, "error": "Not Found"})

    def do_POST(self) -> None:
        path = urllib.parse.urlparse(self.path).path.rstrip("/") or "/"

        if path not in {"/api/reclassify", "/api/patch", "/api/verify-claims"}:
            self._send_json(HTTPStatus.NOT_FOUND, {"success": False, "error": "Not Found"})
            return

        ok, status, err_msg = self._check_auth()
        if not ok:
            self._send_auth_error(status, err_msg)
            return

        content_type = (self.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
        if content_type != "application/json":
            self._send_json(
                HTTPStatus.UNSUPPORTED_MEDIA_TYPE,
                {"success": False, "error": "Content-Type must be application/json"},
            )
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(HTTPStatus.BAD_REQUEST, {"success": False, "error": "Invalid Content-Length"})
            return

        if length <= 0:
            self._send_json(HTTPStatus.BAD_REQUEST, {"success": False, "error": "Empty request body"})
            return
        if length > MAX_REQUEST_BYTES:
            self._send_json(
                HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
                {"success": False, "error": "Request body exceeds 64 KiB limit"},
            )
            return

        raw_body = self.rfile.read(length)
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(HTTPStatus.BAD_REQUEST, {"success": False, "error": "Invalid JSON body"})
            return

        if not isinstance(payload, dict):
            self._send_json(HTTPStatus.BAD_REQUEST, {"success": False, "error": "JSON object required"})
            return

        try:
            if path == "/api/reclassify":
                result = _update_overrides_and_rebuild(payload)
            elif path == "/api/patch":
                data_dir, sorter_dir, rules_file = get_config_paths()
                ops = payload.get("operations")
                if ops is None and isinstance(payload.get("text"), str):
                    parsed_blocks = parse_fenced_blocks(payload["text"])
                    ops = parsed_blocks["patches"]
                with REBUILD_LOCK:
                    result = apply_patch_operations(
                        ops or [],
                        sorter_dir,
                        data_dir=data_dir,
                        rules_file=rules_file,
                        allow_writes=True,
                    )
            else:
                _, sorter_dir, _ = get_config_paths()
                analytics_path = os.path.join(sorter_dir, "analytics_data.json")
                data = load_json_safe(analytics_path, {})
                claims = payload.get("claims")
                if claims is None and isinstance(payload.get("text"), str):
                    claims = parse_fenced_blocks(payload["text"])["claims"]
                result = verify_claims(claims or [], data)
            self._send_json(HTTPStatus.OK, {"success": True, **result})
        except ValueError as exc:
            self._send_json(HTTPStatus.BAD_REQUEST, {"success": False, "error": str(exc)})
        except Exception:  # noqa: BLE001
            traceback.print_exc(file=sys.stderr)
            self._send_json(
                HTTPStatus.INTERNAL_SERVER_ERROR,
                {"success": False, "error": "Internal server error"},
            )


def create_server(host: Optional[str] = None, port: Optional[int] = None) -> ThreadingHTTPServer:
    """Create configured ThreadingHTTPServer instance."""
    resolved_host = host if host is not None else os.environ.get("FUNDTRACK_API_HOST", "127.0.0.1")
    resolved_port = port if port is not None else int(os.environ.get("FUNDTRACK_API_PORT", "8001"))
    return ThreadingHTTPServer((resolved_host, resolved_port), FundTrackRequestHandler)


def main() -> None:
    server = create_server()
    host, port = server.server_address[:2]
    if not is_loopback_host(str(host)) and not _get_api_token() and not _allow_anonymous():
        print(
            "[API][WARNING] Non-loopback bind without FUNDTRACK_API_TOKEN: "
            "data endpoints will fail closed (401) unless FUNDTRACK_ALLOW_ANONYMOUS=true.",
            file=sys.stderr,
        )
    print(f"[API] FundTrack API server listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[API] Shutting down...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
