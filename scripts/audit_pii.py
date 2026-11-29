#!/usr/bin/env python3
"""Zero-PII and security gate scanner for FundTrack OSS release & CI."""

from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Iterable

REPO_ROOT = Path(__file__).resolve().parent.parent

OSS_DIRS = (
    "backend",
    "cloud",
    "frontend",
    "ingestion",
    "mcp_server",
    "scripts",
    "tests",
    "docs",
    ".github",
)

OSS_ROOT_FILES = (
    "docker-compose.yml",
    ".env.example",
    "README.md",
    "LICENSE",
    "CONTRIBUTING.md",
    "SECURITY.md",
)

GOVERNANCE_DOCS = frozenset({
    "AGENTS.md",
    "STATUS.md",
    "PLAN.md",
    "CHANGELOG.md",
})

SKIP_DIR_NAMES = frozenset({
    "node_modules",
    "dist",
    "__pycache__",
    ".git",
})

SKIP_PREFIXES = (
    "bank_statements/",
    "tremor_src/",
    "scratch/",
)

SKIP_EXACT_PATHS = frozenset({
    "MEMORY.md",
    "MASTER_PRD.md",
    "spade_personal_src/src/data/embeddedData.js",
})

BINARY_EXTENSIONS = frozenset({
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svgz",
    ".woff", ".woff2", ".ttf", ".eot", ".otf",
    ".pdf", ".zip", ".gz", ".tar", ".bz2", ".xz",
    ".pyc", ".pyo", ".so", ".dylib", ".dll", ".exe",
    ".sqlite", ".db", ".DS_Store",
})

# Constructed from fragments so this script does not self-flag under scripts/.
_CARD_CODES = tuple(
    a + b
    for a, b in (
        ("20", "16"),
        ("03", "17"),
        ("50", "51"),
        ("72", "46"),
        ("66", "56"),
        ("11", "55"),
        ("30", "14"),
    )
)
_CARD_ALT = "|".join(_CARD_CODES)

_CARD_QUOTED_RE = re.compile(rf"""(["'])(?:{_CARD_ALT})\1""")
_CARD_IDENT_RE = re.compile(
    rf"(?<![0-9.])(?<!\d[-/])"
    rf"(?:(?<=[A-Za-z_])(?:{_CARD_ALT})|(?:{_CARD_ALT})(?=[A-Za-z_])"
    rf"|(?<=[A-Za-z]-)(?:{_CARD_ALT})|(?:{_CARD_ALT})(?=-[A-Za-z]))"
    rf"(?![0-9.])(?![-/]\d)"
)
_CARD_MAP_KEY_RE = re.compile(
    rf"(?<![0-9.])(?<!\d[-/])(?:{_CARD_ALT})(?=\s*:)(?![-/]\d)"
)
_CARD_CONTEXT_KW_RE = re.compile(
    r"\b(?:card|cards|account|accounts|acct|last4|last_4|payload|"
    r"amex|chase|sapphire|boa|college|business|digits|mask|pan)\b",
    re.IGNORECASE,
)
_CARD_STANDALONE_RE = re.compile(
    rf"(?<![0-9.])(?<!\d[-/])(?:{_CARD_ALT})(?![0-9.])(?![-/]\d)"
)

_HOST_PATH_PATTERNS = (
    "/opt/" + "personal/actual",
    "40.160." + "54.226",
    "100.127." + "65.105",
    "tail" + "1bf07f",
    "fundtrack.lab-" + "nowhereland.com",
)
_HOST_PATH_RE = re.compile("|".join(re.escape(p) for p in _HOST_PATH_PATTERNS))

_HANDLE_PATTERNS = (
    "Nolan" + "Actual",
    "z" + "feng",
)
_HANDLE_RE = re.compile(
    r"(?<![A-Za-z])(?:" + "|".join(re.escape(h) for h in _HANDLE_PATTERNS) + r")(?![A-Za-z])"
)

_SK_PREFIX = "sk" + "-"
_AIZA_PREFIX = "AI" + "za"
_API_KEY_RE = re.compile(
    rf"(?<![A-Za-z0-9_-]){re.escape(_SK_PREFIX)}"
    r"(?:(?:proj|ant|live|test|svcacct)-[A-Za-z0-9_-]{20,}|[A-Za-z0-9]{20,})"
    rf"|(?<![A-Za-z0-9_]){re.escape(_AIZA_PREFIX)}[A-Za-z0-9_-]{{20,}}"
)

_PRIV_KEY_RE = re.compile(
    r"-----" + r"BEGIN [^\r\n]*?PRIVATE KEY" + r"-----"
)

_CHINESE_RE = re.compile(r"[\u4e00-\u9fff]")


def should_skip_path(rel_posix: str, *, allow_dist: bool = False) -> bool:
    """Return True if a repo-relative POSIX path belongs to an ignored/private location."""
    if rel_posix in SKIP_EXACT_PATHS:
        return True
    if any(rel_posix.startswith(prefix) for prefix in SKIP_PREFIXES):
        return True
    parts = Path(rel_posix).parts
    skip_dirs = SKIP_DIR_NAMES - ({"dist"} if allow_dist else set())
    if any(part in skip_dirs for part in parts[:-1]):
        return True
    if parts and parts[-1] in skip_dirs:
        return True
    return False


def is_binary_file(path: Path) -> bool:
    """Return True if path has a binary extension or contains NUL bytes."""
    if path.suffix in BINARY_EXTENSIONS or path.name == ".DS_Store":
        return True
    try:
        with path.open("rb") as fh:
            chunk = fh.read(4096)
    except OSError:
        return True
    return b"\x00" in chunk


def get_staged_files() -> list[Path]:
    """Return existing repo-relative Paths for git-staged files (ACMR)."""
    proc = subprocess.run(
        ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
        cwd=REPO_ROOT,
        capture_output=True,
        check=False,
    )
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"git diff --cached failed: {err}")

    files: list[Path] = []
    for raw in proc.stdout.split(b"\x00"):
        if not raw:
            continue
        rel_str = raw.decode("utf-8", errors="replace")
        rel_posix = Path(rel_str).as_posix()
        if should_skip_path(rel_posix):
            continue
        full_path = REPO_ROOT / rel_posix
        if full_path.is_file():
            files.append(full_path)
    return sorted(files)


def get_default_oss_files() -> list[Path]:
    """Collect all files from OSS-bound directories and root OSS files."""
    candidates: list[Path] = []

    for rel_file in OSS_ROOT_FILES:
        path = REPO_ROOT / rel_file
        if path.is_file():
            candidates.append(path)

    for rel_dir in OSS_DIRS:
        dir_path = REPO_ROOT / rel_dir
        if not dir_path.is_dir():
            continue
        for item in dir_path.rglob("*"):
            if not item.is_file():
                continue
            rel_posix = item.relative_to(REPO_ROOT).as_posix()
            if should_skip_path(rel_posix):
                continue
            candidates.append(item)

    return sorted(set(candidates))


def get_bundle_files() -> list[Path]:
    """Collect compiled OSS frontend bundle JS files."""
    bundles: list[Path] = []
    for bundle_root in ("frontend", "spade_demo_src"):
        for item in (REPO_ROOT / bundle_root).glob("dist/assets/*.js"):
            if not item.is_file():
                continue
            rel_posix = item.relative_to(REPO_ROOT).as_posix()
            if should_skip_path(rel_posix, allow_dist=True):
                continue
            bundles.append(item)
    return sorted(set(bundles))


def _line_has_card_last4(line: str) -> bool:
    if _CARD_QUOTED_RE.search(line):
        return True
    if _CARD_IDENT_RE.search(line):
        return True
    if _CARD_MAP_KEY_RE.search(line):
        return True
    if _CARD_CONTEXT_KW_RE.search(line) and _CARD_STANDALONE_RE.search(line):
        return True
    return False


def scan_source_file(
    path: Path,
    *,
    secrets_only: bool = False,
) -> list[tuple[str, int, str]]:
    """Scan a single text file and return (rel_path, line_no, rule) violations."""
    if is_binary_file(path):
        return []

    rel_posix = path.relative_to(REPO_ROOT).as_posix()
    findings: list[tuple[str, int, str]] = []

    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return findings

    for line_no, line in enumerate(text.splitlines(), start=1):
        if _API_KEY_RE.search(line):
            findings.append((rel_posix, line_no, "secret-api-key"))
        if _PRIV_KEY_RE.search(line):
            findings.append((rel_posix, line_no, "secret-private-key"))

        if secrets_only:
            continue

        if _line_has_card_last4(line):
            findings.append((rel_posix, line_no, "card-last4"))
        if _HOST_PATH_RE.search(line):
            findings.append((rel_posix, line_no, "personal-host-or-path"))
        if _HANDLE_RE.search(line):
            findings.append((rel_posix, line_no, "personal-handle"))

    return findings


def scan_bundle_file(path: Path) -> list[tuple[str, int, str]]:
    """Scan a compiled JS bundle for non-ASCII Chinese characters or leaked secret tokens."""
    rel_posix = path.relative_to(REPO_ROOT).as_posix()
    findings: list[tuple[str, int, str]] = []

    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return findings

    secret_tokens = [
        val.strip()
        for key in ("VITE_API_TOKEN", "FUNDTRACK_API_TOKEN")
        if (val := os.environ.get(key, "")) and len(val.strip()) >= 8
    ]

    for line_no, line in enumerate(text.splitlines(), start=1):
        if _CHINESE_RE.search(line):
            findings.append((rel_posix, line_no, "bundle-chinese-chars"))
        for secret in secret_tokens:
            if secret in line:
                findings.append((rel_posix, line_no, "secret token baked into bundle"))

    return findings


def run_audit(*, staged: bool, check_bundles: bool) -> list[tuple[str, int, str]]:
    """Execute the configured scans and return all findings."""
    findings: list[tuple[str, int, str]] = []

    target_files: Iterable[Path]
    if staged:
        target_files = get_staged_files()
    else:
        target_files = get_default_oss_files()

    for path in target_files:
        rel_posix = path.relative_to(REPO_ROOT).as_posix()
        secrets_only = staged and (rel_posix in GOVERNANCE_DOCS)
        findings.extend(scan_source_file(path, secrets_only=secrets_only))

    if check_bundles:
        for bundle in get_bundle_files():
            findings.extend(scan_bundle_file(bundle))

    return findings


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Audit FundTrack files for PII, secrets, private hosts, and bundle i18n leaks."
    )
    parser.add_argument(
        "--staged",
        action="store_true",
        help="Scan only git-staged files (skips doc-referenced examples in governance docs).",
    )
    parser.add_argument(
        "--check-bundles",
        action="store_true",
        help="Also scan */dist/assets/*.js bundles for Chinese characters.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        findings = run_audit(staged=args.staged, check_bundles=args.check_bundles)
    except RuntimeError as exc:
        print(f"audit_pii error: {exc}", file=sys.stderr)
        return 2

    if findings:
        for rel_path, line_no, rule in findings:
            print(f"{rel_path}:{line_no}:{rule}")
        return 1

    print("audit_pii: clean (0 violations)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
