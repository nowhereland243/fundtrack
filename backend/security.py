#!/usr/bin/env python3
"""
FundTrack Security Core (Python stdlib only).
Provides input validation, untrusted text sanitization, constant-time Bearer
comparison, loopback/Host checks, and strict CORS allowlist parsing.
"""

from __future__ import annotations

import hmac
import ipaddress
import re
from typing import List, Optional

RESERVED_KEYS = frozenset({"__proto__", "constructor", "prototype"})

CATEGORY_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 &'()+,./:\-]{0,63}$")
MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")

# C0 (0x00-0x1F), DEL + C1 (0x7F-0x9F), zero-width & bidi overrides
_UNTRUSTED_STRIP_RE = re.compile(
    r"[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]"
)
_CONTROL_CHAR_RE = re.compile(r"[\x00-\x1f\x7f-\x9f]")

MAX_TX_ID_LEN = 128
MAX_PAYEE_LEN = 200


def validate_category(value: object) -> str:
    """Validate category name against allowlist regex and reserved prototype keys."""
    if not isinstance(value, str):
        raise ValueError("Category must be a non-empty string")
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Missing required field: 'category'")
    if cleaned.lower() in RESERVED_KEYS or cleaned in RESERVED_KEYS:
        raise ValueError("Invalid category name: reserved key")
    if not CATEGORY_RE.match(cleaned):
        raise ValueError(
            "Invalid category name: must be 1-64 characters of letters, digits, spaces, or &'()+,./:-"
        )
    return cleaned


def validate_tx_id(value: object) -> str:
    """Validate transaction ID (<= 128 chars, no control chars, not reserved)."""
    if value is None or value == "":
        return ""
    if not isinstance(value, str):
        raise ValueError("Transaction ID must be a string")
    cleaned = value.strip()
    if not cleaned:
        return ""
    if len(cleaned) > MAX_TX_ID_LEN:
        raise ValueError(f"Transaction ID exceeds {MAX_TX_ID_LEN} characters")
    if _CONTROL_CHAR_RE.search(cleaned):
        raise ValueError("Transaction ID contains invalid control characters")
    if cleaned.lower() in RESERVED_KEYS or cleaned in RESERVED_KEYS:
        raise ValueError("Invalid transaction ID: reserved key")
    return cleaned


def validate_payee(value: object) -> str:
    """Validate and clean payee string (<= 200 chars, control chars stripped)."""
    if value is None or value == "":
        return ""
    if not isinstance(value, str):
        raise ValueError("Payee must be a string")
    cleaned = _UNTRUSTED_STRIP_RE.sub("", value).strip()
    if not cleaned:
        return ""
    if len(cleaned) > MAX_PAYEE_LEN:
        raise ValueError(f"Payee exceeds {MAX_PAYEE_LEN} characters")
    if cleaned.lower() in RESERVED_KEYS or cleaned in RESERVED_KEYS:
        raise ValueError("Invalid payee: reserved key")
    return cleaned


def sanitize_untrusted_text(value: object, max_len: int = 160) -> str:
    """Strip control, zero-width, and bidi characters; collapse whitespace and truncate."""
    if value is None:
        return ""
    text = str(value)
    cleaned = _UNTRUSTED_STRIP_RE.sub(" ", text)
    collapsed = re.sub(r"\s+", " ", cleaned).strip()
    if max_len > 0 and len(collapsed) > max_len:
        if max_len == 1:
            return "…"
        return collapsed[: max_len - 1].rstrip() + "…"
    return collapsed


def is_loopback_host(host: str) -> bool:
    """Return True if host refers to localhost, 127.0.0.0/8, or ::1."""
    raw = (host or "").strip().lower()
    if raw.startswith("[") and raw.endswith("]"):
        raw = raw[1:-1]
    if not raw:
        return False
    if raw == "localhost":
        return True
    try:
        ip = ipaddress.ip_address(raw)
        return ip.is_loopback
    except ValueError:
        return False


def is_allowed_loopback_http_host(host_header: str) -> bool:
    """Validate HTTP Host header for anonymous loopback access (DNS-rebinding guard)."""
    raw = (host_header or "").strip().lower()
    if not raw:
        return False
    if raw.startswith("["):
        end = raw.find("]")
        if end == -1:
            return False
        hostname = raw[1:end]
        rest = raw[end + 1 :]
        if rest and not rest.startswith(":"):
            return False
    else:
        if raw.count(":") > 1:
            return False
        hostname = raw.split(":", 1)[0]
    return hostname in ("localhost", "127.0.0.1", "::1")


def bearer_matches(header_value: Optional[str], expected: str) -> bool:
    """Constant-time Bearer token comparison using hmac.compare_digest."""
    if not expected:
        return False
    auth_header = (header_value or "").strip()
    parts = auth_header.split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return False
    return hmac.compare_digest(parts[1].strip().encode("utf-8"), expected.encode("utf-8"))


def parse_cors_allowlist(env_value: Optional[str]) -> List[str]:
    """Parse comma-separated CORS origin allowlist."""
    if not env_value:
        return []
    return [part.strip() for part in env_value.split(",") if part.strip()]


def validate_month(month: Optional[str]) -> Optional[str]:
    """Validate optional YYYY-MM month filter."""
    if month is None:
        return None
    if not isinstance(month, str):
        raise ValueError("Month must be a string in YYYY-MM format")
    cleaned = month.strip()
    if not cleaned:
        return None
    if not MONTH_RE.match(cleaned):
        raise ValueError("Invalid month format: expected YYYY-MM (01-12)")
    return cleaned
