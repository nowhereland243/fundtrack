#!/usr/bin/env python3
"""
FundTrack Built-In Single-User OAuth 2.1 + PKCE (S256) + DCR Middleware.

Implements:
- RFC 9728 Protected Resource Metadata (`/.well-known/oauth-protected-resource`)
- RFC 8414 Authorization Server Metadata (`/.well-known/oauth-authorization-server`)
- RFC 7591 Dynamic Client Registration (`POST /oauth/register`)
- OAuth 2.1 Authorization Code Flow with mandatory PKCE S256 (`/oauth/authorize`, `/oauth/token`)
- Refresh token rotation & optional static Bearer token fallback for local CLI/Desktop clients.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import html
import json
import os
import secrets
import time
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from backend.security import bearer_matches

MAX_OAUTH_BODY_BYTES = 64 * 1024  # 64 KiB
AUTH_CODE_TTL_SEC = 120
CSRF_TTL_SEC = 600
ACCESS_TOKEN_TTL_SEC = 3600
REFRESH_TOKEN_TTL_SEC = 30 * 24 * 3600
RATE_LIMIT_WINDOW_SEC = 900
RATE_LIMIT_MAX_FAILURES = 5
SUPPORTED_SCOPES = ["fundtrack:read", "fundtrack:write"]


def validate_scopes(raw_scope: str) -> str:
    """Validate space-separated scopes against SUPPORTED_SCOPES allowlist."""
    parts = [s.strip() for s in (raw_scope or "").split() if s.strip()]
    if not parts:
        return "fundtrack:read"
    invalid = [s for s in parts if s not in SUPPORTED_SCOPES]
    if invalid:
        raise ValueError(f"Unsupported scope(s): {', '.join(invalid)}")
    return " ".join(dict.fromkeys(parts))


def _is_valid_redirect_uri(uri: str) -> bool:
    if not isinstance(uri, str) or not uri.strip() or len(uri) > 512:
        return False
    parsed = urlparse(uri.strip())
    if parsed.scheme == "https" and bool(parsed.netloc):
        return True
    if parsed.scheme == "http" and parsed.hostname in ("localhost", "127.0.0.1", "::1"):
        return True
    return False


def _pkce_s256_challenge(code_verifier: str) -> str:
    digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")


def _append_query_params(uri: str, params: Dict[str, str]) -> str:
    parsed = urlparse(uri)
    existing = parse_qs(parsed.query, keep_blank_values=True)
    for k, v in params.items():
        existing[k] = [v]
    new_query = urlencode(existing, doseq=True)
    return urlunparse(parsed._replace(query=new_query))


class OAuth21Store:
    """Single-user OAuth 2.1 state store with optional atomic 0o600 JSON persistence."""

    def __init__(self, passphrase: str, state_file: Optional[str] = None) -> None:
        if not (passphrase or "").strip():
            raise ValueError("OAuth21Store requires a non-empty passphrase.")
        self._passphrase = passphrase
        self.state_file = (state_file or "").strip() or None
        self.clients: Dict[str, Dict[str, Any]] = {}
        self.csrf_tokens: Dict[str, float] = {}
        self.auth_codes: Dict[str, Dict[str, Any]] = {}
        self.access_tokens: Dict[str, Dict[str, Any]] = {}
        self.refresh_tokens: Dict[str, Dict[str, Any]] = {}
        self._failed_attempts: List[float] = []
        self._load_state()

    def _load_state(self) -> None:
        if not self.state_file or not os.path.exists(self.state_file):
            return
        try:
            with open(self.state_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                self.clients = dict(data.get("clients") or {})
                self.access_tokens = dict(data.get("access_tokens") or {})
                self.refresh_tokens = dict(data.get("refresh_tokens") or {})
                self._prune_expired()
        except (OSError, ValueError):
            pass

    def _save_state(self) -> None:
        if not self.state_file:
            return
        self._prune_expired()
        parent = os.path.dirname(os.path.abspath(self.state_file))
        os.makedirs(parent, exist_ok=True)
        tmp_path = f"{self.state_file}.tmp.{os.getpid()}"
        payload = {
            "clients": self.clients,
            "access_tokens": self.access_tokens,
            "refresh_tokens": self.refresh_tokens,
        }
        fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(payload, f, indent=2)
            os.replace(tmp_path, self.state_file)
            os.chmod(self.state_file, 0o600)
        except Exception:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
            raise

    def is_rate_limited(self) -> bool:
        cutoff = time.time() - RATE_LIMIT_WINDOW_SEC
        self._failed_attempts = [t for t in self._failed_attempts if t >= cutoff]
        return len(self._failed_attempts) >= RATE_LIMIT_MAX_FAILURES

    def record_auth_failure(self) -> None:
        cutoff = time.time() - RATE_LIMIT_WINDOW_SEC
        self._failed_attempts = [t for t in self._failed_attempts if t >= cutoff]
        self._failed_attempts.append(time.time())

    def reset_auth_failures(self) -> None:
        self._failed_attempts.clear()

    def verify_passphrase(self, candidate: str) -> bool:
        if not isinstance(candidate, str) or not candidate:
            return False
        return hmac.compare_digest(candidate.encode("utf-8"), self._passphrase.encode("utf-8"))

    def register_client(
        self,
        redirect_uris: List[str],
        client_name: str = "MCP Client",
    ) -> Dict[str, Any]:
        if not isinstance(redirect_uris, list) or not redirect_uris:
            raise ValueError("redirect_uris must be a non-empty list.")
        cleaned_uris: List[str] = []
        for uri in redirect_uris:
            if not _is_valid_redirect_uri(uri):
                raise ValueError(f"Invalid redirect_uri: {uri}")
            cleaned_uris.append(uri.strip())

        client_id = f"ft_client_{secrets.token_urlsafe(16)}"
        record = {
            "client_id": client_id,
            "client_name": (client_name or "MCP Client")[:120],
            "redirect_uris": cleaned_uris,
            "token_endpoint_auth_method": "none",
            "grant_types": ["authorization_code", "refresh_token"],
            "response_types": ["code"],
            "created_at": int(time.time()),
        }
        self.clients[client_id] = record
        self._save_state()
        return record

    def validate_authorize_request(
        self,
        client_id: str,
        redirect_uri: str,
        response_type: str,
        code_challenge: str,
        code_challenge_method: str,
    ) -> Dict[str, Any]:
        if response_type != "code":
            raise ValueError("Unsupported response_type; expected 'code'.")
        client = self.clients.get(client_id)
        if not client:
            raise ValueError("Unknown client_id.")
        if redirect_uri not in client["redirect_uris"]:
            raise ValueError("redirect_uri is not registered for this client_id.")
        if code_challenge_method != "S256" or not code_challenge or len(code_challenge) < 32:
            raise ValueError("PKCE S256 code_challenge is required.")
        return client

    def issue_csrf_token(self) -> str:
        self._prune_expired()
        token = secrets.token_urlsafe(24)
        self.csrf_tokens[token] = time.time() + CSRF_TTL_SEC
        return token

    def consume_csrf_token(self, token: str) -> bool:
        exp = self.csrf_tokens.pop(token, None)
        return exp is not None and exp >= time.time()

    def issue_auth_code(
        self,
        client_id: str,
        redirect_uri: str,
        code_challenge: str,
        scope: str = "fundtrack:read",
    ) -> str:
        self._prune_expired()
        code = secrets.token_urlsafe(32)
        self.auth_codes[code] = {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "code_challenge": code_challenge,
            "scope": scope or "fundtrack:read",
            "expires_at": time.time() + AUTH_CODE_TTL_SEC,
        }
        return code

    def exchange_auth_code(
        self,
        code: str,
        client_id: str,
        redirect_uri: str,
        code_verifier: str,
    ) -> Dict[str, Any]:
        record = self.auth_codes.pop(code, None)
        if not record or record["expires_at"] < time.time():
            raise ValueError("Invalid or expired authorization code.")
        if record["client_id"] != client_id:
            raise ValueError("client_id mismatch.")
        if record["redirect_uri"] != redirect_uri:
            raise ValueError("redirect_uri mismatch.")
        if not code_verifier or len(code_verifier) < 43:
            raise ValueError("Invalid PKCE code_verifier.")
        expected = record["code_challenge"]
        actual = _pkce_s256_challenge(code_verifier)
        if not hmac.compare_digest(actual.encode("ascii"), expected.encode("ascii")):
            raise ValueError("PKCE code_verifier verification failed.")
        return self._mint_token_pair(client_id=client_id, scope=record["scope"])

    def rotate_refresh_token(
        self,
        refresh_token: str,
        client_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        record = self.refresh_tokens.pop(refresh_token, None)
        if not record or record["expires_at"] < time.time():
            raise ValueError("Invalid or expired refresh_token.")
        if client_id and record["client_id"] != client_id:
            raise ValueError("client_id mismatch.")
        return self._mint_token_pair(client_id=record["client_id"], scope=record["scope"])

    def _mint_token_pair(self, client_id: str, scope: str) -> Dict[str, Any]:
        now = time.time()
        access_token = f"ft_at_{secrets.token_urlsafe(32)}"
        refresh_token = f"ft_rt_{secrets.token_urlsafe(32)}"
        self.access_tokens[access_token] = {
            "client_id": client_id,
            "scope": scope,
            "expires_at": now + ACCESS_TOKEN_TTL_SEC,
        }
        self.refresh_tokens[refresh_token] = {
            "client_id": client_id,
            "scope": scope,
            "expires_at": now + REFRESH_TOKEN_TTL_SEC,
        }
        self._save_state()
        return {
            "access_token": access_token,
            "token_type": "Bearer",
            "expires_in": ACCESS_TOKEN_TTL_SEC,
            "refresh_token": refresh_token,
            "scope": scope,
        }

    def is_valid_access_token(self, token: str) -> bool:
        if not token:
            return False
        record = self.access_tokens.get(token)
        if not record:
            return False
        if record["expires_at"] < time.time():
            self.access_tokens.pop(token, None)
            return False
        return True

    def _prune_expired(self) -> None:
        now = time.time()
        for store in (self.auth_codes, self.access_tokens, self.refresh_tokens):
            expired = [k for k, v in store.items() if v["expires_at"] < now]
            for k in expired:
                store.pop(k, None)
        expired_csrf = [k for k, exp in self.csrf_tokens.items() if exp < now]
        for k in expired_csrf:
            self.csrf_tokens.pop(k, None)


def _render_authorize_html(
    *,
    client_name: str,
    client_id: str,
    redirect_uri: str,
    state: str,
    code_challenge: str,
    code_challenge_method: str,
    scope: str,
    csrf_token: str,
    error_message: str = "",
) -> str:
    err_block = (
        f'<div class="error">{html.escape(error_message)}</div>'
        if error_message
        else ""
    )
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Authorize FundTrack MCP</title>
  <style>
    body {{
      margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #0B180E; color: #E2E8F0; display: flex; align-items: center;
      justify-content: center; min-height: 100vh; padding: 20px;
    }}
    .card {{
      width: 100%; max-width: 420px; background: #0E1F13; border: 1px solid rgba(255,255,255,0.12);
      border-radius: 24px; padding: 28px; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
    }}
    .badge {{
      display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.08em;
      text-transform: uppercase; color: #A3E635; background: rgba(163,230,53,0.12);
      border: 1px solid rgba(163,230,53,0.3); padding: 4px 10px; border-radius: 999px;
    }}
    h1 {{ font-size: 20px; margin: 14px 0 8px; color: #FFFFFF; }}
    p {{ font-size: 13px; line-height: 1.5; color: #A7F3D0; opacity: 0.82; margin: 0 0 18px; }}
    .meta {{
      background: #071009; border: 1px solid rgba(255,255,255,0.08); border-radius: 14px;
      padding: 12px 14px; font-size: 12px; margin-bottom: 18px; word-break: break-all;
    }}
    .meta div {{ margin-bottom: 4px; }}
    .meta strong {{ color: #4ADE80; }}
    label {{ display: block; font-size: 12px; font-weight: 600; margin-bottom: 6px; color: #CBD5E1; }}
    input[type="password"] {{
      width: 100%; box-sizing: border-box; padding: 11px 12px; border-radius: 12px;
      border: 1px solid rgba(255,255,255,0.18); background: #071009; color: #FFFFFF;
      font-size: 14px; margin-bottom: 16px;
    }}
    button {{
      width: 100%; padding: 12px; border-radius: 12px; border: 0; cursor: pointer;
      background: #A3E635; color: #090D0A; font-weight: 700; font-size: 14px;
    }}
    .error {{
      background: rgba(248,113,113,0.14); border: 1px solid rgba(248,113,113,0.4);
      color: #FCA5A5; padding: 10px 12px; border-radius: 12px; font-size: 12px; margin-bottom: 14px;
    }}
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">FundTrack OAuth 2.1 + PKCE</span>
    <h1>Authorize {html.escape(client_name)}</h1>
    <p>Enter your FundTrack MCP passphrase to grant deterministic analytics access.</p>
    <div class="meta">
      <div><strong>Client:</strong> {html.escape(client_name)}</div>
      <div><strong>Scopes:</strong> {html.escape(scope or 'fundtrack:read')}</div>
      <div><strong>Redirect:</strong> {html.escape(redirect_uri)}</div>
    </div>
    {err_block}
    <form method="post" action="/oauth/authorize">
      <input type="hidden" name="csrf_token" value="{html.escape(csrf_token)}" />
      <input type="hidden" name="client_id" value="{html.escape(client_id)}" />
      <input type="hidden" name="redirect_uri" value="{html.escape(redirect_uri)}" />
      <input type="hidden" name="state" value="{html.escape(state)}" />
      <input type="hidden" name="code_challenge" value="{html.escape(code_challenge)}" />
      <input type="hidden" name="code_challenge_method" value="{html.escape(code_challenge_method)}" />
      <input type="hidden" name="scope" value="{html.escape(scope)}" />
      <label for="passphrase">MCP Passphrase</label>
      <input id="passphrase" name="passphrase" type="password" autocomplete="current-password" required autofocus />
      <button type="submit">Approve Connector</button>
    </form>
  </div>
</body>
</html>"""


class OAuth21ASGIMiddleware:
    """ASGI middleware providing OAuth 2.1 + PKCE + DCR for remote Claude/ChatGPT MCP."""

    def __init__(
        self,
        app: Any,
        passphrase: str,
        public_url: str = "",
        static_token: str = "",
        state_file: Optional[str] = None,
    ) -> None:
        self.app = app
        self.store = OAuth21Store(passphrase, state_file=state_file)
        self.public_url = (public_url or "").strip().rstrip("/")
        self.static_token = (static_token or "").strip()

    def _resolve_issuer(self, scope: Dict[str, Any]) -> str:
        if self.public_url:
            return self.public_url
        headers = {
            k.decode("latin-1", errors="ignore").lower(): v.decode("latin-1", errors="ignore")
            for k, v in (scope.get("headers") or [])
        }
        proto = headers.get("x-forwarded-proto", scope.get("scheme", "http")).split(",")[0].strip() or "http"
        host = headers.get("x-forwarded-host") or headers.get("host") or "127.0.0.1"
        host = host.split(",")[0].strip()
        return f"{proto}://{host}"

    @staticmethod
    async def _read_body(receive: Any) -> bytes:
        chunks: List[bytes] = []
        total = 0
        while True:
            event = await receive()
            if event.get("type") != "http.request":
                if event.get("type") == "http.disconnect":
                    break
                continue
            chunk = event.get("body", b"")
            total += len(chunk)
            if total > MAX_OAUTH_BODY_BYTES:
                raise ValueError("Request body too large.")
            chunks.append(chunk)
            if not event.get("more_body", False):
                break
        return b"".join(chunks)

    @staticmethod
    async def _send_json(send: Any, status: int, payload: Dict[str, Any], extra_headers: Optional[List[Tuple[bytes, bytes]]] = None) -> None:
        body = json.dumps(payload).encode("utf-8")
        headers: List[Tuple[bytes, bytes]] = [
            (b"content-type", b"application/json; charset=utf-8"),
            (b"content-length", str(len(body)).encode("ascii")),
            (b"cache-control", b"no-store"),
        ]
        if extra_headers:
            headers.extend(extra_headers)
        await send({"type": "http.response.start", "status": status, "headers": headers})
        await send({"type": "http.response.body", "body": body})

    @staticmethod
    async def _send_html(send: Any, status: int, html_body: str) -> None:
        body = html_body.encode("utf-8")
        await send(
            {
                "type": "http.response.start",
                "status": status,
                "headers": [
                    (b"content-type", b"text/html; charset=utf-8"),
                    (b"content-length", str(len(body)).encode("ascii")),
                    (b"cache-control", b"no-store"),
                    (b"x-frame-options", b"DENY"),
                    (b"content-security-policy", b"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'"),
                ],
            }
        )
        await send({"type": "http.response.body", "body": body})

    async def __call__(self, scope: Dict[str, Any], receive: Any, send: Any) -> None:
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        path = scope.get("path", "/")
        method = (scope.get("method") or "GET").upper()
        issuer = self._resolve_issuer(scope)

        if path == "/.well-known/oauth-protected-resource" and method == "GET":
            await self._send_json(
                send,
                200,
                {
                    "resource": f"{issuer}/mcp",
                    "authorization_servers": [issuer],
                    "bearer_methods_supported": ["header"],
                    "scopes_supported": SUPPORTED_SCOPES,
                },
            )
            return

        if path == "/.well-known/oauth-authorization-server" and method == "GET":
            await self._send_json(
                send,
                200,
                {
                    "issuer": issuer,
                    "authorization_endpoint": f"{issuer}/oauth/authorize",
                    "token_endpoint": f"{issuer}/oauth/token",
                    "registration_endpoint": f"{issuer}/oauth/register",
                    "response_types_supported": ["code"],
                    "grant_types_supported": ["authorization_code", "refresh_token"],
                    "code_challenge_methods_supported": ["S256"],
                    "token_endpoint_auth_methods_supported": ["none"],
                    "scopes_supported": SUPPORTED_SCOPES,
                },
            )
            return

        if path == "/oauth/register" and method == "POST":
            try:
                raw = await self._read_body(receive)
                data = json.loads(raw.decode("utf-8")) if raw else {}
                client = self.store.register_client(
                    redirect_uris=data.get("redirect_uris") or [],
                    client_name=str(data.get("client_name") or "MCP Client"),
                )
                await self._send_json(send, 201, client)
            except (ValueError, json.JSONDecodeError) as exc:
                await self._send_json(send, 400, {"error": "invalid_client_metadata", "error_description": str(exc)})
            return

        if path == "/oauth/authorize" and method == "GET":
            qs = parse_qs((scope.get("query_string") or b"").decode("utf-8", errors="ignore"), keep_blank_values=True)
            client_id = (qs.get("client_id") or [""])[0]
            redirect_uri = (qs.get("redirect_uri") or [""])[0]
            response_type = (qs.get("response_type") or [""])[0]
            state = (qs.get("state") or [""])[0]
            code_challenge = (qs.get("code_challenge") or [""])[0]
            code_challenge_method = (qs.get("code_challenge_method") or [""])[0]
            try:
                req_scope = validate_scopes((qs.get("scope") or ["fundtrack:read"])[0])
                client = self.store.validate_authorize_request(
                    client_id=client_id,
                    redirect_uri=redirect_uri,
                    response_type=response_type,
                    code_challenge=code_challenge,
                    code_challenge_method=code_challenge_method,
                )
            except ValueError as exc:
                err_code = "invalid_scope" if "scope" in str(exc).lower() else "invalid_request"
                await self._send_json(send, 400, {"error": err_code, "error_description": str(exc)})
                return

            csrf = self.store.issue_csrf_token()
            page = _render_authorize_html(
                client_name=client["client_name"],
                client_id=client_id,
                redirect_uri=redirect_uri,
                state=state,
                code_challenge=code_challenge,
                code_challenge_method=code_challenge_method,
                scope=req_scope,
                csrf_token=csrf,
            )
            await self._send_html(send, 200, page)
            return

        if path == "/oauth/authorize" and method == "POST":
            try:
                raw = await self._read_body(receive)
                form = parse_qs(raw.decode("utf-8", errors="ignore"), keep_blank_values=True)
            except ValueError as exc:
                await self._send_json(send, 400, {"error": "invalid_request", "error_description": str(exc)})
                return

            csrf_token = (form.get("csrf_token") or [""])[0]
            client_id = (form.get("client_id") or [""])[0]
            redirect_uri = (form.get("redirect_uri") or [""])[0]
            state = (form.get("state") or [""])[0]
            code_challenge = (form.get("code_challenge") or [""])[0]
            code_challenge_method = (form.get("code_challenge_method") or [""])[0]
            req_scope = (form.get("scope") or ["fundtrack:read"])[0]
            passphrase = (form.get("passphrase") or [""])[0]

            try:
                req_scope = validate_scopes(req_scope)
                client = self.store.validate_authorize_request(
                    client_id=client_id,
                    redirect_uri=redirect_uri,
                    response_type="code",
                    code_challenge=code_challenge,
                    code_challenge_method=code_challenge_method,
                )
            except ValueError as exc:
                err_code = "invalid_scope" if "scope" in str(exc).lower() else "invalid_request"
                await self._send_json(send, 400, {"error": err_code, "error_description": str(exc)})
                return

            if not self.store.consume_csrf_token(csrf_token):
                await self._send_json(send, 403, {"error": "access_denied", "error_description": "Invalid or expired CSRF token."})
                return

            if self.store.is_rate_limited():
                await self._send_json(
                    send,
                    429,
                    {"error": "too_many_requests", "error_description": "Too many failed passphrase attempts. Try again later."},
                )
                return

            if not self.store.verify_passphrase(passphrase):
                self.store.record_auth_failure()
                new_csrf = self.store.issue_csrf_token()
                page = _render_authorize_html(
                    client_name=client["client_name"],
                    client_id=client_id,
                    redirect_uri=redirect_uri,
                    state=state,
                    code_challenge=code_challenge,
                    code_challenge_method=code_challenge_method,
                    scope=req_scope,
                    csrf_token=new_csrf,
                    error_message="Incorrect MCP passphrase. Please try again.",
                )
                await self._send_html(send, 401, page)
                return

            self.store.reset_auth_failures()

            code = self.store.issue_auth_code(
                client_id=client_id,
                redirect_uri=redirect_uri,
                code_challenge=code_challenge,
                scope=req_scope,
            )
            redir_params = {"code": code}
            if state:
                redir_params["state"] = state
            location = _append_query_params(redirect_uri, redir_params)
            await send(
                {
                    "type": "http.response.start",
                    "status": 302,
                    "headers": [
                        (b"location", location.encode("utf-8")),
                        (b"cache-control", b"no-store"),
                    ],
                }
            )
            await send({"type": "http.response.body", "body": b""})
            return

        if path == "/oauth/token" and method == "POST":
            try:
                raw = await self._read_body(receive)
                headers = {
                    k.decode("latin-1", errors="ignore").lower(): v.decode("latin-1", errors="ignore")
                    for k, v in (scope.get("headers") or [])
                }
                ctype = headers.get("content-type", "").lower()
                if "application/json" in ctype:
                    parsed_raw = json.loads(raw.decode("utf-8")) if raw else {}
                    params = {str(k): str(v) for k, v in parsed_raw.items()}
                else:
                    qs = parse_qs(raw.decode("utf-8", errors="ignore"), keep_blank_values=True)
                    params = {k: v[0] for k, v in qs.items() if v}

                grant_type = params.get("grant_type", "")
                if grant_type == "authorization_code":
                    tokens = self.store.exchange_auth_code(
                        code=params.get("code", ""),
                        client_id=params.get("client_id", ""),
                        redirect_uri=params.get("redirect_uri", ""),
                        code_verifier=params.get("code_verifier", ""),
                    )
                    await self._send_json(send, 200, tokens)
                    return
                if grant_type == "refresh_token":
                    tokens = self.store.rotate_refresh_token(
                        refresh_token=params.get("refresh_token", ""),
                        client_id=params.get("client_id") or None,
                    )
                    await self._send_json(send, 200, tokens)
                    return
                await self._send_json(send, 400, {"error": "unsupported_grant_type"})
            except (ValueError, json.JSONDecodeError) as exc:
                await self._send_json(send, 400, {"error": "invalid_grant", "error_description": str(exc)})
            return

        # Protected MCP endpoints
        auth_header = ""
        for k, v in scope.get("headers") or []:
            if k.lower() == b"authorization":
                auth_header = v.decode("latin-1", errors="ignore")
                break

        authorized = False
        if auth_header.lower().startswith("bearer "):
            bearer_val = auth_header[7:].strip()
            if self.store.is_valid_access_token(bearer_val):
                authorized = True
        if not authorized and self.static_token and bearer_matches(auth_header, self.static_token):
            authorized = True

        if not authorized:
            www_auth = f'Bearer resource_metadata="{issuer}/.well-known/oauth-protected-resource"'
            await self._send_json(
                send,
                401,
                {"error": "Unauthorized"},
                extra_headers=[(b"www-authenticate", www_auth.encode("utf-8"))],
            )
            return

        await self.app(scope, receive, send)
