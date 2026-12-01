#!/usr/bin/env python3
"""
FundTrack Agent Audit Logger (`agent_audit.jsonl`).
Records every MCP / CLI AI tool invocation with zero secrets or raw tokens.
"""

from __future__ import annotations

import datetime
import json
import os
from typing import Any, Dict, List


DEFAULT_AUDIT_FILENAME = "agent_audit.jsonl"


def get_audit_log_path(sorter_dir: str) -> str:
    env_path = os.environ.get("FUNDTRACK_AUDIT_LOG", "").strip()
    if env_path:
        return env_path
    return os.path.join(sorter_dir, DEFAULT_AUDIT_FILENAME)


def record_audit_event(
    sorter_dir: str,
    *,
    tool: str,
    privacy_mode: str = "privacy_first",
    transport: str = "unknown",
    status: str = "ok",
    row_count: int = 0,
    summary: str = "",
) -> Dict[str, Any]:
    """Append a single audit event to `agent_audit.jsonl` with 0o600 permissions."""
    path = get_audit_log_path(sorter_dir)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    event = {
        "timestamp": datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat(),
        "tool": str(tool)[:80],
        "privacyMode": str(privacy_mode)[:32],
        "transport": str(transport)[:32],
        "status": str(status)[:32],
        "rowCount": int(row_count or 0),
        "summary": str(summary or "")[:240],
    }
    line = json.dumps(event, ensure_ascii=False) + "\n"
    flags = os.O_WRONLY | os.O_CREAT | os.O_APPEND
    fd = os.open(path, flags, 0o600)
    try:
        os.write(fd, line.encode("utf-8"))
    finally:
        os.close(fd)
    return event


def read_recent_audit_events(sorter_dir: str, limit: int = 50) -> List[Dict[str, Any]]:
    """Read the most recent audit events (newest first)."""
    path = get_audit_log_path(sorter_dir)
    if not os.path.exists(path):
        return []
    safe_limit = max(1, min(int(limit or 50), 500))
    events: List[Dict[str, Any]] = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                events.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    events.reverse()
    return events[:safe_limit]
