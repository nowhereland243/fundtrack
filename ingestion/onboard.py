#!/usr/bin/env python3
"""
FundTrack Open-Source Onboarding Wizard
Interactive setup for choosing and configuring your bank ingestion adapter:
  [1] Plaid            (Free Trial, up to 10 live OAuth connections)
  [2] SimpleFIN Bridge ($15/yr, Actual Budget native, zero-maintenance OAuth)
  [3] Local CSV Drop   ($0 offline, zero third-party credentials)
  [4] Teller.io        (Legacy — self-serve closed)
"""

import http.server
import json
import os
import threading
import urllib.parse
from typing import Any, Dict

try:
    from .common import load_config, save_config
    from .plaid_sync import create_link_token, exchange_public_token
    from .simplefin_sync import claim_simplefin_token, fetch_simplefin_accounts
    from .teller_sync import _teller_request
except ImportError:
    from common import load_config, save_config
    from plaid_sync import create_link_token, exchange_public_token
    from simplefin_sync import claim_simplefin_token, fetch_simplefin_accounts
    from teller_sync import _teller_request

INGESTION_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(INGESTION_DIR, "config.json")


MAX_ONBOARD_POST_BYTES = 16 * 1024


def _is_local_request(headers: Any, port: int) -> bool:
    """Validate Host and optional Origin headers for local onboarding servers."""
    host = str(headers.get("Host") or "").strip().lower()
    if host not in (f"127.0.0.1:{port}", f"localhost:{port}"):
        return False
    origin = str(headers.get("Origin") or "").strip().lower()
    if origin and origin not in (f"http://127.0.0.1:{port}", f"http://localhost:{port}"):
        return False
    return True


def _launch_teller_connect_server(app_id: str, env: str = "development", port: int = 8765):
    """
    Starts a temporary local webpage with Teller Connect embedded so an open-source
    user can link their bank accounts in a browser and capture access tokens cleanly.
    """
    captured_tokens = []
    done_event = threading.Event()

    app_id_js = json.dumps(app_id)
    env_js = json.dumps(env)

    html = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>FundTrack · Teller Connect Onboarding</title>
  <script src="https://cdn.teller.io/connect/connect.js"></script>
  <style>
    body {{ background: #0B180E; color: #E2E8F0; font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
    .card {{ background: rgba(255,255,255,0.04); border: 1px solid rgba(163,230,53,0.3); border-radius: 20px; padding: 32px; max-width: 440px; text-align: center; }}
    button {{ background: #A3E635; color: #0B180E; border: none; padding: 12px 24px; border-radius: 999px; font-weight: 700; cursor: pointer; font-size: 15px; margin-top: 16px; }}
    #status {{ margin-top: 16px; font-size: 13px; color: #4ADE80; white-space: pre-wrap; }}
  </style>
</head>
<body>
  <div class="card">
    <h2>FundTrack × Teller Connect</h2>
    <p>Link each bank/card (Chase, Amex, BoA, etc.). When finished linking all institutions, click "Done Linking" or return to your terminal.</p>
    <button id="connect-btn">Connect a Bank Account</button>
    <button id="done-btn" style="background: rgba(255,255,255,0.12); color: #fff; margin-left: 8px;">Done Linking</button>
    <div id="status"></div>
  </div>
  <script>
    var tellerConnect = TellerConnect.setup({{
      applicationId: {app_id_js},
      environment: {env_js},
      products: ["transactions"],
      onSuccess: function(enrollment) {{
        fetch("/capture", {{
          method: "POST",
          headers: {{"Content-Type": "application/json"}},
          body: JSON.stringify(enrollment)
        }}).then(() => {{
          document.getElementById("status").textContent += "\\n✓ Linked: " + (enrollment.enrollment?.institution?.name || "Bank");
        }});
      }}
    }});
    document.getElementById("connect-btn").onclick = function() {{ tellerConnect.open(); }};
    document.getElementById("done-btn").onclick = function() {{
      fetch("/done", {{method: "POST"}}).then(() => {{
        document.getElementById("status").textContent += "\\nAll done! You may close this tab and return to your terminal.";
      }});
    }};
  </script>
</body>
</html>"""

    class ConnectHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

        def do_GET(self):
            if not _is_local_request(self.headers, port):
                self.send_response(403)
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(html.encode("utf-8"))

        def do_POST(self):
            if not _is_local_request(self.headers, port):
                self.send_response(403)
                self.end_headers()
                return
            try:
                length = int(self.headers.get("Content-Length", 0))
            except ValueError:
                self.send_response(400)
                self.end_headers()
                return
            if length < 0 or length > MAX_ONBOARD_POST_BYTES:
                self.send_response(413)
                self.end_headers()
                return
            if self.path != "/done":
                ctype = (self.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
                if ctype != "application/json":
                    self.send_response(415)
                    self.end_headers()
                    return
            body = self.rfile.read(length).decode("utf-8") if length else "{}"
            if self.path == "/capture":
                payload = json.loads(body)
                token = payload.get("accessToken")
                inst = ((payload.get("enrollment") or {}).get("institution") or {}).get("name", "Bank")
                if token and token not in captured_tokens:
                    captured_tokens.append(token)
                    print(f"  ✓ Captured Teller token for: {inst}")
                self.send_response(200)
                self.end_headers()
            elif self.path == "/done":
                self.send_response(200)
                self.end_headers()
                done_event.set()

    server = http.server.HTTPServer(("127.0.0.1", port), ConnectHandler)
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    print(f"\n  Open in your browser: http://127.0.0.1:{port}/")
    print("  Click 'Done Linking' in the browser (or press Ctrl+C here) when finished.\n")
    try:
        done_event.wait()
    except KeyboardInterrupt:
        pass
    server.shutdown()
    return captured_tokens


def _launch_plaid_link_server(client_id: str, secret: str, env: str = "production", port: int = 8765):
    """
    Starts a temporary local webpage with Plaid Link embedded so an open-source
    user can connect Chase/Amex/BoA in their browser and capture access tokens cleanly.
    """
    link_token = create_link_token(client_id, secret, env=env)
    link_token_js = json.dumps(link_token)
    captured_items = []
    done_event = threading.Event()

    app_id_js = json.dumps(app_id)
    env_js = json.dumps(env)

    html = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>FundTrack · Plaid Link Onboarding</title>
  <script src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"></script>
  <style>
    body {{ background: #0B180E; color: #E2E8F0; font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
    .card {{ background: rgba(255,255,255,0.04); border: 1px solid rgba(163,230,53,0.3); border-radius: 20px; padding: 32px; max-width: 440px; text-align: center; }}
    button {{ background: #A3E635; color: #0B180E; border: none; padding: 12px 24px; border-radius: 999px; font-weight: 700; cursor: pointer; font-size: 15px; margin-top: 16px; }}
    #status {{ margin-top: 16px; font-size: 13px; color: #4ADE80; white-space: pre-wrap; }}
  </style>
</head>
<body>
  <div class="card">
    <h2>FundTrack × Plaid Link</h2>
    <p>Click below to connect each bank (Chase, Amex, BoA, etc.) via official OAuth. Click "Done Linking" when finished.</p>
    <button id="connect-btn">Connect a Bank</button>
    <button id="done-btn" style="background: rgba(255,255,255,0.12); color: #fff; margin-left: 8px;">Done Linking</button>
    <div id="status"></div>
  </div>
  <script>
    const handler = Plaid.create({{
      token: {link_token_js},
      onSuccess: function(public_token, metadata) {{
        fetch("/exchange", {{
          method: "POST",
          headers: {{"Content-Type": "application/json"}},
          body: JSON.stringify({{public_token, institution: metadata.institution?.name || "Bank"}})
        }}).then(() => {{
          document.getElementById("status").textContent += "\\n✓ Linked: " + (metadata.institution?.name || "Bank");
        }});
      }}
    }});
    document.getElementById("connect-btn").onclick = function() {{ handler.open(); }};
    document.getElementById("done-btn").onclick = function() {{
      fetch("/done", {{method: "POST"}}).then(() => {{
        document.getElementById("status").textContent += "\\nAll done! You may close this tab and return to your terminal.";
      }});
    }};
  </script>
</body>
</html>"""

    class PlaidLinkHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

        def do_GET(self):
            if not _is_local_request(self.headers, port):
                self.send_response(403)
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(html.encode("utf-8"))

        def do_POST(self):
            if not _is_local_request(self.headers, port):
                self.send_response(403)
                self.end_headers()
                return
            try:
                length = int(self.headers.get("Content-Length", 0))
            except ValueError:
                self.send_response(400)
                self.end_headers()
                return
            if length < 0 or length > MAX_ONBOARD_POST_BYTES:
                self.send_response(413)
                self.end_headers()
                return
            if self.path != "/done":
                ctype = (self.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
                if ctype != "application/json":
                    self.send_response(415)
                    self.end_headers()
                    return
            body = self.rfile.read(length).decode("utf-8") if length else "{}"
            if self.path == "/exchange":
                payload = json.loads(body)
                ex = exchange_public_token(client_id, secret, payload["public_token"], env=env)
                ex["institution"] = payload.get("institution", "Bank")
                captured_items.append(ex)
                print(f"  ✓ Linked & exchanged Plaid token for: {ex['institution']}")
                self.send_response(200)
                self.end_headers()
            elif self.path == "/done":
                self.send_response(200)
                self.end_headers()
                done_event.set()

    server = http.server.HTTPServer(("127.0.0.1", port), PlaidLinkHandler)
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    print(f"\n  Open in your browser: http://127.0.0.1:{port}/")
    print("  Click 'Done Linking' in the browser (or press Ctrl+C here) when finished.\n")
    try:
        done_event.wait()
    except KeyboardInterrupt:
        pass
    server.shutdown()
    return captured_items


def setup_plaid(config: Dict[str, Any]) -> Dict[str, Any]:
    print("\n--- Plaid Setup ($0/yr Free Trial · up to 10 live bank connections) ---")
    client_id = input("Enter Plaid client_id: ").strip()
    secret = input("Enter Plaid Production secret: ").strip()
    env = input("Environment [production]: ").strip() or "production"

    existing_items = list((config.get("plaid") or {}).get("items") or [])
    new_items = _launch_plaid_link_server(client_id, secret, env=env)
    existing_items.extend(new_items)

    config["plaid"] = {
        "client_id": client_id,
        "secret": secret,
        "env": env,
        "items": existing_items,
        "account_payload_map": (config.get("plaid") or {}).get("account_payload_map") or {},
    }
    enabled = set(config.get("enabled_adapters") or [])
    enabled.add("plaid")
    config["enabled_adapters"] = sorted(enabled)
    return config


def setup_teller(config: Dict[str, Any]) -> Dict[str, Any]:
    print("\n--- Teller.io Setup (Legacy — self-serve closed) ---")
    default_cert = os.path.join(INGESTION_DIR, "certs", "certificate.pem")
    default_key = os.path.join(INGESTION_DIR, "certs", "private_key.pem")
    cert_path = input(f"Path to Teller certificate.pem [{default_cert}]: ").strip() or default_cert
    key_path = input(f"Path to Teller private_key.pem [{default_key}]: ").strip() or default_key

    mode = input("Do you already have Teller access_token(s)? (y = paste tokens, n = launch Teller Connect UI) [n]: ").strip().lower()
    tokens = list((config.get("teller") or {}).get("access_tokens") or [])

    if mode == "y":
        raw = input("Paste comma-separated Teller access_token(s): ").strip()
        for t in raw.split(","):
            if t.strip() and t.strip() not in tokens:
                tokens.append(t.strip())
    else:
        app_id = input("Enter your Teller Application ID (from teller.io dashboard): ").strip()
        if app_id:
            new_tokens = _launch_teller_connect_server(app_id)
            for t in new_tokens:
                if t not in tokens:
                    tokens.append(t)

    if tokens and os.path.exists(cert_path) and os.path.exists(key_path):
        print("\nVerifying Teller connection...")
        for t in tokens:
            try:
                accs = _teller_request("/accounts", t, cert_path, key_path)
                for a in accs:
                    print(f"  ✓ Connected: {(a.get('institution') or {}).get('name')} {a.get('name')} (****{a.get('last_four', '????')})")
            except Exception as e:
                print(f"  ✗ Verification failed for a token: {e}")

    config["teller"] = {
        "cert_path": cert_path,
        "key_path": key_path,
        "access_tokens": tokens,
        "account_payload_map": (config.get("teller") or {}).get("account_payload_map") or {},
    }
    enabled = set(config.get("enabled_adapters") or [])
    enabled.add("teller")
    config["enabled_adapters"] = sorted(enabled)
    return config


def setup_simplefin(config: Dict[str, Any]) -> Dict[str, Any]:
    print("\n--- SimpleFIN Bridge Setup ($15/yr, Actual Budget Native) ---")
    token_or_url = input("Paste your SimpleFIN Setup Token (or existing Access URL): ").strip()
    if token_or_url.startswith("http"):
        access_url = token_or_url
    else:
        print("Claiming SimpleFIN Setup Token...")
        access_url = claim_simplefin_token(token_or_url)
        print("✓ Successfully claimed SimpleFIN Access URL.")

    print("Testing SimpleFIN account fetch...")
    data = fetch_simplefin_accounts(access_url, days_back=7)
    for acc in data.get("accounts") or []:
        org = (acc.get("org") or {}).get("name", "Bank")
        print(f"  ✓ Found account: {org} - {acc.get('name')}")

    config["simplefin"] = {
        "access_url": access_url,
        "account_payload_map": (config.get("simplefin") or {}).get("account_payload_map") or {},
    }
    enabled = set(config.get("enabled_adapters") or [])
    enabled.add("simplefin")
    config["enabled_adapters"] = sorted(enabled)
    return config


def setup_csv(config: Dict[str, Any]) -> Dict[str, Any]:
    print("\n--- Local CSV Drop-In Setup ($0 offline, zero credentials) ---")
    base_dir = os.environ.get("FUNDTRACK_BASE_DIR", "./data")
    default_dir = os.path.join(base_dir, "imports")
    imports_dir = input(f"Directory for dropping bank CSV files [{default_dir}]: ").strip() or default_dir
    os.makedirs(imports_dir, exist_ok=True)
    config["imports_dir"] = imports_dir
    enabled = set(config.get("enabled_adapters") or [])
    enabled.add("csv")
    config["enabled_adapters"] = sorted(enabled)
    print(f"✓ Drop Chase/Amex/BoA/generic CSV files into: {imports_dir}")
    return config


def main():
    print("============================================================")
    print("  FundTrack Intelligence · Open-Source Sync Onboarding")
    print("============================================================")
    print("Choose how you want to sync your bank & card transactions:")
    print("  [1] Plaid            (Free Trial · 10 OAuth connections)")
    print("  [2] SimpleFIN Bridge ($15/yr · Official OAuth & Actual Budget native)")
    print("  [3] Local CSV Drop   ($0 offline · zero credentials)")
    print("  [4] Teller.io        (Legacy — self-serve closed)")
    choice = input("\nSelect option [1/2/3/4]: ").strip()

    config = load_config(CONFIG_PATH)
    if choice == "1":
        config = setup_plaid(config)
    elif choice == "2":
        config = setup_simplefin(config)
    elif choice == "3":
        config = setup_csv(config)
    elif choice == "4":
        config = setup_teller(config)
    else:
        print("Invalid choice. Exiting.")
        return

    save_config(CONFIG_PATH, config)
    print(f"\n✓ Configuration saved to {CONFIG_PATH}")
    print("\nNext steps:")
    print("  1. Dry-run preview:  python3 ingestion/sync_pipeline.py --dry-run")
    print("  2. Run manual sync:  python3 ingestion/sync_pipeline.py")
    print("  3. Schedule daily:   0 4 * * * cd /path/to/fundtrack && /usr/bin/python3 ingestion/sync_pipeline.py >> ./data/fundtrack-sync.log 2>&1")


if __name__ == "__main__":
    main()
