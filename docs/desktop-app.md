---
title: Desktop App (Tauri 2)
description: Native macOS, Windows, and Linux desktop wrapper powered by Tauri 2 and the shared React frontend.
---

# Native Desktop App (Tauri 2)

FundTrack's desktop shell (`desktop/`) wraps the exact same `frontend/` React + Vite application using **Tauri 2**, keeping web and desktop 100% aligned.

## Architecture

- **Frontend**: `frontend/dist` (built with `VITE_DEMO_MODE=false`)
- **Rust Core (`desktop/src-tauri/src/lib.rs`)**: Exposes IPC commands `get_app_info`, `get_data_paths`, `get_local_analytics`, and `run_readonly_sql_cli`
- **Browser Fallback (`frontend/src/data/desktopBridge.js`)**: Automatically detects `window.__TAURI_INTERNALS__` and falls back to HTTP/browser mode on the web

## Building Locally (Requires Rust + Node.js)

```bash
cd desktop
npm install
npx tauri dev
```

To build release installers (`dmg`, `deb`/`AppImage`, `msi`/`nsis`):

```bash
cd desktop
npx tauri build
```

Cross-platform release installers are also automated via `.github/workflows/desktop-release.yml` on `v2.*` / `v3.*` tags or manual `workflow_dispatch`.
