import {
  MAX_OVERRIDE_ENTRIES,
  MAX_REQUEST_BYTES,
  checkAuth,
  extractKvRows,
  setSecurityHeaders,
  toSafeNullMap,
  tursoPipeline,
  validateCategory,
  validatePayee,
  validateTxId,
} from "./_shared.js";

export default async function handler(req, res) {
  setSecurityHeaders(res, req);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ success: false, error: "Method Not Allowed" });

  const auth = checkAuth(req);
  if (!auth.ok) {
    if (auth.status === 401) res.setHeader("WWW-Authenticate", "Bearer");
    return res.status(auth.status).json({ success: false, error: auth.error });
  }

  const ctype = String(req.headers?.["content-type"] || req.headers?.["Content-Type"] || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (ctype !== "application/json") {
    return res.status(415).json({ success: false, error: "Content-Type must be application/json" });
  }

  let payload = req.body;
  if (typeof payload === "string") {
    if (Buffer.byteLength(payload, "utf8") > MAX_REQUEST_BYTES) {
      return res.status(413).json({ success: false, error: "Request body exceeds 64 KiB limit" });
    }
    try {
      payload = JSON.parse(payload);
    } catch {
      return res.status(400).json({ success: false, error: "Invalid JSON body" });
    }
  } else if (payload && typeof payload === "object") {
    if (Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_REQUEST_BYTES) {
      return res.status(413).json({ success: false, error: "Request body exceeds 64 KiB limit" });
    }
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return res.status(400).json({ success: false, error: "JSON object required" });
  }

  const catCheck = validateCategory(payload.category);
  if (!catCheck.ok) return res.status(400).json({ success: false, error: catCheck.error });

  const txCheck = validateTxId(payload.tx_id ?? payload.txId ?? payload.id);
  if (!txCheck.ok) return res.status(400).json({ success: false, error: txCheck.error });

  const payeeCheck = validatePayee(payload.payee);
  if (!payeeCheck.ok) return res.status(400).json({ success: false, error: payeeCheck.error });

  const category = catCheck.value;
  const txId = txCheck.value;
  const payee = payeeCheck.value;
  const applyToPayee = Boolean(payload.apply_to_payee ?? payload.applyToPayee);

  if (!txId && !payee) {
    return res.status(400).json({ success: false, error: "Require 'category' and ('tx_id' or 'payee')" });
  }

  try {
    const readResults = await tursoPipeline([
      {
        type: "execute",
        stmt: {
          sql: (
            "CREATE TABLE IF NOT EXISTS fundtrack_kv ("
            + "key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)"
          ),
        },
      },
      {
        type: "execute",
        stmt: {
          sql: "SELECT key, value FROM fundtrack_kv WHERE key = 'reclassify_overrides'",
        },
      },
    ]);

    const kv = extractKvRows(readResults[1]);
    const stored = kv.reclassify_overrides || {};
    const byTxId = toSafeNullMap(stored.by_tx_id);
    const byPayee = toSafeNullMap(stored.by_payee);

    if (txId) {
      if (!Object.hasOwn(byTxId, txId) && Object.keys(byTxId).length >= MAX_OVERRIDE_ENTRIES) {
        return res.status(400).json({ success: false, error: "Override capacity limit reached" });
      }
      byTxId[txId] = category;
    }
    if (payee && (applyToPayee || !txId)) {
      if (!Object.hasOwn(byPayee, payee) && Object.keys(byPayee).length >= MAX_OVERRIDE_ENTRIES) {
        return res.status(400).json({ success: false, error: "Override capacity limit reached" });
      }
      byPayee[payee] = category;
    }

    const nowIso = new Date().toISOString();
    await tursoPipeline([
      {
        type: "execute",
        stmt: {
          sql: (
            "INSERT INTO fundtrack_kv (key, value, updated_at) VALUES (?, ?, ?) "
            + "ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
          ),
          args: [
            { type: "text", value: "reclassify_overrides" },
            { type: "text", value: JSON.stringify({ by_tx_id: byTxId, by_payee: byPayee }) },
            { type: "text", value: nowIso },
          ],
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      updated: {
        tx_id: txId || undefined,
        payee: payee || undefined,
        category,
      },
    });
  } catch (err) {
    console.error("[FundTrack Vercel reclassify error]", err);
    return res.status(500).json({ success: false, error: "Internal server error" });
  }
}
