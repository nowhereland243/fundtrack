---
title: Security & Privacy
description: Zero-telemetry guarantees, OWASP security hardening, and PII audit gates.
---

# Security & Privacy

FundTrack is built around strict local-first privacy guarantees:

- **Zero Telemetry**: No analytics pixels, tracking SDKs, or phone-home requests in either the frontend or backend.
- **In-Browser CSV Sandbox**: Uploaded `.csv` files are parsed entirely in browser memory and vanish on reload.
- **PII Audit Gate (`scripts/audit_pii.py`)**: Every commit and CI run scans source files and compiled bundles to verify zero personal card digits, real names, or private server IPs leak into the public repository.
- **Hardened API & Cloud Boundaries**:
  - Optional Bearer token authentication (`FUNDTRACK_API_TOKEN`) with timing-safe comparison.
  - Strict CORS allowlisting (`FUNDTRACK_CORS_ORIGIN`).
  - CSV formula-injection neutralization (`escapeCsvCell`) on every exported cell.
  - Continuous `CodeQL SAST` and `OpenSSF Scorecard` scanning via GitHub Actions.
