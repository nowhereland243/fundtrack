#!/usr/bin/env python3
"""
FundTrack MCP Apps UI Widgets (`fundtrack://ui/*`).

Self-contained dark-forest (#0B180E) HTML/JS widgets following Concept A
(6px Ice Emerald ring spectrum: #A3E635, #4ADE80, #2DD4BF, #38BDF8, #818CF8, #E2E8F0)
for inline rendering inside Claude & ChatGPT MCP Apps iframes.
"""

from __future__ import annotations

COLD_SPECTRUM_COLORS = (
    "#A3E635",  # Electric Lime
    "#4ADE80",  # Mint Emerald
    "#2DD4BF",  # Aqua Teal
    "#38BDF8",  # Glacier Sky
    "#818CF8",  # Soft Indigo
    "#E2E8F0",  # Platinum Mist
)


def render_pulse_card_html() -> str:
    """Return interactive Concept A 6px Ice Emerald Pulse widget HTML for MCP Apps."""
    colors_json = '["#A3E635","#4ADE80","#2DD4BF","#38BDF8","#818CF8","#E2E8F0"]'
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>FundTrack Pulse Card</title>
  <style>
    :root {{
      --bg: #0B180E;
      --card: #0E1F13;
      --border: rgba(255, 255, 255, 0.10);
      --text: #F8FAFC;
      --muted: #A7F3D0;
      --lime: #A3E635;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0; padding: 16px; background: var(--bg); color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }}
    .shell {{
      background: var(--card); border: 1px solid var(--border); border-radius: 28px;
      padding: 20px; max-width: 640px; margin: 0 auto;
    }}
    .header {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }}
    .title {{ font-size: 16px; font-weight: 700; letter-spacing: -0.01em; }}
    .badge {{
      font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
      color: var(--lime); background: rgba(163,230,53,0.12); border: 1px solid rgba(163,230,53,0.3);
      padding: 4px 10px; border-radius: 999px;
    }}
    .grid {{ display: grid; grid-template-columns: 200px 1fr; gap: 20px; align-items: center; }}
    @media (max-width: 520px) {{ .grid {{ grid-template-columns: 1fr; }} }}
    .donut-wrap {{ position: relative; width: 190px; height: 190px; margin: 0 auto; }}
    .donut-center {{
      position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; text-align: center;
    }}
    .center-amt {{ font-size: 22px; font-weight: 800; color: #FFFFFF; }}
    .center-sub {{ font-size: 11px; color: var(--muted); opacity: 0.75; }}
    .kpis {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }}
    .kpi {{
      background: rgba(7,16,9,0.75); border: 1px solid var(--border);
      border-radius: 16px; padding: 10px 12px;
    }}
    .kpi-label {{ font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); opacity: 0.7; }}
    .kpi-val {{ font-size: 16px; font-weight: 700; margin-top: 2px; }}
    .cats {{ display: flex; flex-direction: column; gap: 6px; }}
    .cat-row {{ display: flex; justify-content: space-between; align-items: center; font-size: 12px; }}
    .cat-left {{ display: flex; align-items: center; gap: 8px; }}
    .dot {{ width: 8px; height: 8px; border-radius: 999px; flex-shrink: 0; }}
    .spike {{
      margin-top: 12px; padding: 8px 12px; border-radius: 12px; font-size: 11px;
      background: rgba(56,189,248,0.10); border: 1px solid rgba(56,189,248,0.28); color: #BAE6FD;
    }}
  </style>
</head>
<body>
  <div class="shell">
    <div class="header">
      <div class="title">FundTrack Deterministic Pulse</div>
      <span class="badge" id="scope-badge">Privacy-First</span>
    </div>
    <div class="grid">
      <div class="donut-wrap">
        <svg viewBox="0 0 200 200" width="190" height="190">
          <defs>
            <filter id="iceGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <circle cx="100" cy="100" r="84" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="6" />
          <g id="ring-segments" transform="rotate(-90 100 100)" filter="url(#iceGlow)"></g>
        </svg>
        <div class="donut-center">
          <div class="center-amt" id="monthly-avg">$0/mo</div>
          <div class="center-sub" id="total-spend">Waiting for tool data</div>
        </div>
      </div>
      <div>
        <div class="kpis">
          <div class="kpi"><div class="kpi-label">Fixed Floor</div><div class="kpi-val" id="fixed-val">$0</div></div>
          <div class="kpi"><div class="kpi-label">Flex Spend</div><div class="kpi-val" id="flex-val">$0</div></div>
        </div>
        <div class="cats" id="cat-list"></div>
      </div>
    </div>
    <div class="spike" id="spike-box" style="display:none;"></div>
  </div>

  <script>
    const COLORS = {colors_json};
    const CIRC = 2 * Math.PI * 84;

    function fmtUsd(n) {{
      return "$" + Math.round(Number(n) || 0).toLocaleString("en-US");
    }}

    function renderPayload(data) {{
      if (!data || typeof data !== "object") return;
      if (data.monthlyAvg !== undefined) {{
        document.getElementById("monthly-avg").textContent = fmtUsd(data.monthlyAvg) + "/mo";
        document.getElementById("total-spend").textContent = fmtUsd(data.totalSpend) + " total";
        document.getElementById("fixed-val").textContent = fmtUsd(data.fixedTotal) + " (" + (data.fixedPct || 0) + "%)";
        document.getElementById("flex-val").textContent = fmtUsd(data.discretionaryTotal) + " (" + (data.discretionaryPct || 0) + "%)";
      }}
      if (data.scope && data.scope.month) {{
        document.getElementById("scope-badge").textContent = "Scope: " + data.scope.month;
      }}
      const cats = Array.isArray(data.categories) ? data.categories.slice(0, 6) : [];
      const total = cats.reduce((s, c) => s + (Number(c.amount) || 0), 0) || 1;
      const ring = document.getElementById("ring-segments");
      const list = document.getElementById("cat-list");
      ring.innerHTML = "";
      list.innerHTML = "";
      let offset = 0;
      cats.forEach((c, idx) => {{
        const color = idx < 6 ? COLORS[idx] : "rgba(255,255,255,0.18)";
        const share = (Number(c.amount) || 0) / total;
        const len = Math.max(0, share * CIRC - 2.5);
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", "100");
        circle.setAttribute("cy", "100");
        circle.setAttribute("r", "84");
        circle.setAttribute("fill", "none");
        circle.setAttribute("stroke", color);
        circle.setAttribute("stroke-width", "6");
        circle.setAttribute("stroke-linecap", "round");
        circle.setAttribute("stroke-dasharray", len + " " + CIRC);
        circle.setAttribute("stroke-dashoffset", String(-offset));
        ring.appendChild(circle);
        offset += share * CIRC;

        const row = document.createElement("div");
        row.className = "cat-row";
        const left = document.createElement("div");
        left.className = "cat-left";
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.style.background = color;
        const name = document.createElement("span");
        name.textContent = String(c.name || "Other");
        left.appendChild(dot);
        left.appendChild(name);
        const right = document.createElement("span");
        right.textContent = fmtUsd(c.amount) + " (" + (c.pct || 0) + "%)";
        row.appendChild(left);
        row.appendChild(right);
        list.appendChild(row);
      }});

      if (Array.isArray(data.spikes) && data.spikes.length > 0) {{
        const top = data.spikes[0];
        const box = document.getElementById("spike-box");
        box.style.display = "block";
        box.textContent = "Top Spike: " + top.category + " (+" + top.deltaPct + "% vs baseline, " + fmtUsd(top.monthAmount) + ")";
      }}
    }}

    window.addEventListener("message", (event) => {{
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;
      if (msg.method === "ui/notifications/tool-result" && msg.params) {{
        const sc = msg.params.structuredContent || msg.params.result || msg.params;
        renderPayload(sc);
      }}
    }});
  </script>
</body>
</html>"""


def render_reclassify_confirm_html() -> str:
    """Return human-in-the-loop rule confirmation widget HTML for MCP Apps."""
    return """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Confirm FundTrack Rule</title>
  <style>
    body {
      margin: 0; padding: 16px; background: #0B180E; color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .card {
      max-width: 500px; margin: 0 auto; background: #0E1F13;
      border: 1px solid rgba(255,255,255,0.12); border-radius: 24px; padding: 20px;
    }
    .pill {
      display: inline-block; font-size: 10px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.08em; color: #A3E635; background: rgba(163,230,53,0.12);
      border: 1px solid rgba(163,230,53,0.3); padding: 4px 10px; border-radius: 999px;
    }
    h2 { font-size: 16px; margin: 12px 0 6px; }
    p { font-size: 12px; color: #A7F3D0; opacity: 0.8; margin: 0 0 14px; }
    .box {
      background: #071009; border: 1px solid rgba(255,255,255,0.08);
      border-radius: 14px; padding: 12px; font-size: 12px; margin-bottom: 14px;
    }
    .row { display: flex; justify-content: space-between; margin-bottom: 6px; }
    .row:last-child { margin-bottom: 0; }
    button {
      width: 100%; padding: 11px 14px; border-radius: 12px; border: 0; cursor: pointer;
      background: #A3E635; color: #090D0A; font-weight: 700; font-size: 13px;
    }
    .status { font-size: 11px; color: #4ADE80; margin-top: 10px; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <span class="pill">Human-in-the-Loop Ledger Write</span>
    <h2>Confirm Category Override</h2>
    <p>Review the proposed merchant/transaction override before persisting to your local ledger.</p>
    <div class="box">
      <div class="row"><span>Target Category</span><strong id="cat-val">-</strong></div>
      <div class="row"><span>Payee / Tx ID</span><strong id="target-val">-</strong></div>
      <div class="row"><span>Persist Rule</span><strong id="persist-val">false</strong></div>
    </div>
    <button id="confirm-btn" type="button">Confirm &amp; Persist Rule</button>
    <div class="status" id="status-msg"></div>
  </div>
  <script>
    let currentArgs = {};
    window.addEventListener("message", (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;
      if (msg.method === "ui/notifications/tool-result" && msg.params) {
        const sc = msg.params.structuredContent || msg.params.result || msg.params;
        if (sc && typeof sc === "object") {
          currentArgs = sc;
          document.getElementById("cat-val").textContent = String(sc.category || "-");
          document.getElementById("target-val").textContent = String(sc.payee || sc.tx_id || "-");
          document.getElementById("persist-val").textContent = String(Boolean(sc.persist_rule));
        }
      }
    });
    document.getElementById("confirm-btn").addEventListener("click", () => {
      window.parent.postMessage({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "tools/call",
        params: { name: "reclassify_transaction", arguments: currentArgs }
      }, "*");
      document.getElementById("status-msg").textContent = "Submitted override request to MCP host.";
    });
  </script>
</body>
</html>"""
