# Contributing to FundTrack

Thank you for helping improve **FundTrack**. Because this project deals with personal financial data and strict visual craft, all contributions follow a disciplined trunk-based workflow, automated Zero-PII checks, and release hygiene.

---

## 1. Branching & Trunk-Based Workflow

FundTrack uses a trunk-based **`main`** branch. Never commit directly to `main`.

1. Fork the repository and create a short-lived branch from `main`:
   - `feat/<slug>` — new user-facing capability or UI module
   - `fix/<slug>` — bug fix or regression patch
   - `refactor/<slug>` — internal cleanup with no behavior change
   - `chore/<slug>` — CI, dependencies, tooling, or configuration
   - `docs/<slug>` — documentation, guides, or changelog updates
2. Keep pull requests focused and atomic so reviewers can audit diffs cleanly.
3. Pull requests are merged via **Squash & Merge** once all CI gates pass.

---

## 2. Commit Message Convention

We enforce **Conventional Commits** for every commit and PR title:

| Prefix | Purpose | Example |
| :--- | :--- | :--- |
| `feat:` | New feature or capability | `feat: add privacy_first summary mode to fundtrack-mcp` |
| `fix:` | Bug fix | `fix: preserve chronological sort in single-month daily series` |
| `refactor:` | Code restructuring without behavior change | `refactor: extract shared merchant normalization helper` |
| `chore:` | Build, CI, tooling, or dependency updates | `chore: pin vite build action to node 20` |
| `docs:` | Documentation updates | `docs: expand Cloudflare Zero Trust setup guide` |

---

## 3. Mandatory PR Verification Checks

Before opening a pull request, run the full local verification suite from the repository root:

```bash
# 1. Frontend production build
cd frontend && npm ci && npm run build && cd ..

# 2. Zero-Chinese bundle check (compiled dist/assets/*.js must be 100% English)
python3 -c "import glob, re, sys; hits=[f for f in glob.glob('frontend/dist/assets/*.js') if re.search(r'[\u4e00-\u9fff]', open(f).read())]; sys.exit(1 if hits else 0)"

# 3. Python syntax & unit tests
python3 -m py_compile ingestion/*.py backend/*.py scripts/*.py
python3 -m unittest discover -s tests -p "test_*.py" -v

# 4. Zero-PII & bundle security gate (must exit 0)
python3 scripts/audit_pii.py --check-bundles
```

If you are staging files locally before committing, you can also run the staged check:

```bash
python3 scripts/audit_pii.py --staged
```

### Pull Request Checklist
- [ ] `frontend` builds cleanly with `npm run build` (both `VITE_DEMO_MODE=true` and default live mode when UI logic changes).
- [ ] Zero non-ASCII Chinese characters in compiled `dist/assets/*.js` bundles.
- [ ] All Python unit tests pass (`python3 -m unittest discover -s tests -p "test_*.py"`).
- [ ] `python3 scripts/audit_pii.py --check-bundles` exits `0` with zero violations.
- [ ] `CHANGELOG.md` is updated under `[Unreleased]` for any user-visible change.

---

## 4. Changelog & Release Discipline

- Every PR that introduces a user-visible feature, bug fix, or breaking configuration change **must** add an entry under `## [Unreleased]` in [`CHANGELOG.md`](CHANGELOG.md) following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) (`Added`, `Changed`, `Fixed`, `Security`).
- Releases follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html) (`vX.Y.Z`). Maintainers promote `[Unreleased]` entries into a dated version header when cutting a release tag.

---

## 5. Non-Negotiable Code & Design Standards

- **Zero-PII & Config-Driven Architecture**: Never hardcode personal card last-4 digits, real merchant payees, private server IPs, Tailscale/personal domains, or local machine paths. Read runtime paths and rules from environment variables (`FUNDTRACK_DATA_DIR`, `FUNDTRACK_SORTER_DIR`, `FUNDTRACK_BASE_DIR`, `VITE_API_URL`) and `config.json` / `rules.json`.
- **100% Pure English UI**: All UI copy, chart labels, and compiled JS bundles must remain strictly English.
- **Visual System Consistency**:
  - Dark forest glass canvas (`#0B180E` / `#0D1B10`), `rounded-[32px]` cards, zero stark white surfaces.
  - Concept A `6px` Ultra-Slim Ice Emerald Ring (`r=84`, `strokeWidth=6`, strict 6-color cold spectrum: `#A3E635`, `#4ADE80`, `#2DD4BF`, `#38BDF8`, `#818CF8`, `#E2E8F0` — never warm orange or terracotta inside donut rings).
  - Single source of truth: every dashboard tab computes reactively from `activeTransactions` sorted latest-month-first (`YYYY-MM` descending).
