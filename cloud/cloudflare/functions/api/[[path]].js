// FundTrack Cloudflare Pages Function — serves /api/health, /api/analytics-data, /api/reclassify

const RESERVED_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const CATEGORY_RE = /^[A-Za-z0-9][A-Za-z0-9 &'()+,./:\-]{0,63}$/;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f-\x9f]/;
const MAX_REQUEST_BYTES = 64 * 1024;
const MAX_TX_ID_LEN = 128;
const MAX_PAYEE_LEN = 200;
const MAX_OVERRIDE_ENTRIES = 10000;

const normalizePayee = (p) => String(p || "").trim().toLowerCase().replace(/\s+/g, " ");

function parseCorsAllowlist(raw) {
  return String(raw || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function toSafeNullMap(obj) {
  const out = Object.create(null);
  if (!obj || typeof obj !== "object") return out;
  for (const [k, v] of Object.entries(obj)) {
    if (!RESERVED_KEYS.has(k) && !RESERVED_KEYS.has(k.toLowerCase())) {
      out[k] = v;
    }
  }
  return out;
}

function validateCategory(val) {
  if (typeof val !== "string") return { ok: false, error: "Category must be a string" };
  const cleaned = val.trim();
  if (!cleaned) return { ok: false, error: "Missing required field: 'category'" };
  if (RESERVED_KEYS.has(cleaned) || RESERVED_KEYS.has(cleaned.toLowerCase())) {
    return { ok: false, error: "Invalid category name: reserved key" };
  }
  if (!CATEGORY_RE.test(cleaned)) {
    return { ok: false, error: "Invalid category name format" };
  }
  return { ok: true, value: cleaned };
}

function validateTxId(val) {
  if (val === undefined || val === null || val === "") return { ok: true, value: "" };
  if (typeof val !== "string") return { ok: false, error: "Transaction ID must be a string" };
  const cleaned = val.trim();
  if (!cleaned) return { ok: true, value: "" };
  if (cleaned.length > MAX_TX_ID_LEN) return { ok: false, error: "Transaction ID too long" };
  if (CONTROL_CHAR_RE.test(cleaned)) return { ok: false, error: "Transaction ID contains invalid characters" };
  if (RESERVED_KEYS.has(cleaned) || RESERVED_KEYS.has(cleaned.toLowerCase())) {
    return { ok: false, error: "Invalid transaction ID: reserved key" };
  }
  return { ok: true, value: cleaned };
}

function validatePayee(val) {
  if (val === undefined || val === null || val === "") return { ok: true, value: "" };
  if (typeof val !== "string") return { ok: false, error: "Payee must be a string" };
  const cleaned = normalizePayee(val.replace(/[\x00-\x1f\x7f-\x9f]/g, ""));
  if (!cleaned) return { ok: true, value: "" };
  if (cleaned.length > MAX_PAYEE_LEN) return { ok: false, error: "Payee too long" };
  if (RESERVED_KEYS.has(cleaned) || RESERVED_KEYS.has(cleaned.toLowerCase())) {
    return { ok: false, error: "Invalid payee: reserved key" };
  }
  return { ok: true, value: cleaned };
}

function jsonResponse(body, status = 200, env = {}, request = null, extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization",
    ...extraHeaders,
  };

  const allowlist = parseCorsAllowlist(env.FUNDTRACK_CORS_ORIGIN);
  const reqOrigin = (request?.headers?.get("Origin") || "").trim();
  if (allowlist.includes("*")) {
    headers["Access-Control-Allow-Origin"] = "*";
  } else if (reqOrigin && allowlist.includes(reqOrigin)) {
    headers["Access-Control-Allow-Origin"] = reqOrigin;
    headers["Vary"] = "Origin";
  }

  return new Response(JSON.stringify(body), { status, headers });
}

async function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function checkAuth(request, env) {
  const expected = String(env.FUNDTRACK_API_TOKEN || "").trim();
  if (!expected) {
    if (String(env.FUNDTRACK_ALLOW_ANONYMOUS || "").trim().toLowerCase() === "true") {
      return { ok: true };
    }
    return {
      ok: false,
      status: 503,
      error: "Server misconfigured: FUNDTRACK_API_TOKEN is required",
    };
  }
  const auth = (request.headers.get("Authorization") || "").trim();
  const parts = auth.split(/\s+/, 2);
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer" || !parts[1]) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  const valid = await constantTimeEqual(parts[1], expected);
  if (!valid) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true };
}

function applyOverrides(data, overrides) {
  if (!data || !Array.isArray(data.allTransactions) || !overrides) return data;
  const byTx = toSafeNullMap(overrides.by_tx_id);
  const byPayee = toSafeNullMap(overrides.by_payee);
  if (!Object.keys(byTx).length && !Object.keys(byPayee).length) return data;

  const catTotals = Object.create(null);
  let totalSpend = 0;
  for (const tx of data.allTransactions) {
    const txId = String(tx.id || "");
    const normPayee = normalizePayee(tx.payee);
    const nextCat =
      (txId && Object.hasOwn(byTx, txId) ? byTx[txId] : undefined) ||
      (normPayee && Object.hasOwn(byPayee, normPayee) ? byPayee[normPayee] : undefined);
    if (nextCat && !RESERVED_KEYS.has(nextCat) && !RESERVED_KEYS.has(String(nextCat).toLowerCase())) {
      tx.category = nextCat;
    }
    const catKey = String(tx.category || "Uncategorized");
    if (RESERVED_KEYS.has(catKey) || RESERVED_KEYS.has(catKey.toLowerCase())) continue;
    const amt = Number(tx.amount) || 0;
    totalSpend += amt;
    if (!Object.hasOwn(catTotals, catKey)) {
      catTotals[catKey] = { amount: 0, count: 0 };
    }
    catTotals[catKey].amount += amt;
    catTotals[catKey].count += 1;
  }
  data.categories = Object.entries(catTotals)
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([name, info]) => ({
      name,
      amount: Math.round(info.amount * 100) / 100,
      count: info.count,
      pct: totalSpend > 0 ? Math.round((info.amount / totalSpend) * 1000) / 10 : 0,
    }));
  return data;
}

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return jsonResponse({}, 204, env, request);
  if (!env?.FUNDTRACK_KV) {
    return jsonResponse({ success: false, error: "FUNDTRACK_KV binding is not configured" }, 500, env, request);
  }

  try {
    const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";

    if (request.method === "GET" && path === "/api/health") {
      const ready = Boolean(await env.FUNDTRACK_KV.get("analytics_data"));
      return jsonResponse({ status: "ok", service: "fundtrack-cloudflare", analytics_ready: ready }, 200, env, request);
    }

    const auth = await checkAuth(request, env);
    if (!auth.ok) {
      const extra = auth.status === 401 ? { "WWW-Authenticate": "Bearer" } : {};
      return jsonResponse({ success: false, error: auth.error }, auth.status, env, request, extra);
    }

    if (request.method === "GET" && path === "/api/analytics-data") {
      const data = await env.FUNDTRACK_KV.get("analytics_data", "json");
      if (!data) return jsonResponse({ success: false, error: "analytics_data not found in KV" }, 404, env, request);
      const overrides = await env.FUNDTRACK_KV.get("reclassify_overrides", "json");
      return jsonResponse({ success: true, data: applyOverrides(data, overrides) }, 200, env, request);
    }

    if (request.method === "POST" && path === "/api/reclassify") {
      const ctype = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (ctype !== "application/json") {
        return jsonResponse({ success: false, error: "Content-Type must be application/json" }, 415, env, request);
      }

      const rawText = await request.text();
      if (new TextEncoder().encode(rawText).length > MAX_REQUEST_BYTES) {
        return jsonResponse({ success: false, error: "Request body exceeds 64 KiB limit" }, 413, env, request);
      }
      if (!rawText.trim()) {
        return jsonResponse({ success: false, error: "Empty request body" }, 400, env, request);
      }

      let payload;
      try {
        payload = JSON.parse(rawText);
      } catch {
        return jsonResponse({ success: false, error: "Invalid JSON" }, 400, env, request);
      }
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return jsonResponse({ success: false, error: "JSON object required" }, 400, env, request);
      }

      const catCheck = validateCategory(payload.category);
      if (!catCheck.ok) return jsonResponse({ success: false, error: catCheck.error }, 400, env, request);

      const txCheck = validateTxId(payload.tx_id ?? payload.txId ?? payload.id);
      if (!txCheck.ok) return jsonResponse({ success: false, error: txCheck.error }, 400, env, request);

      const payeeCheck = validatePayee(payload.payee);
      if (!payeeCheck.ok) return jsonResponse({ success: false, error: payeeCheck.error }, 400, env, request);

      const category = catCheck.value;
      const txId = txCheck.value;
      const payee = payeeCheck.value;
      const applyToPayee = Boolean(payload.apply_to_payee ?? payload.applyToPayee);

      if (!txId && !payee) {
        return jsonResponse({ success: false, error: "Require 'category' and ('tx_id' or 'payee')" }, 400, env, request);
      }

      const stored = (await env.FUNDTRACK_KV.get("reclassify_overrides", "json")) || {};
      const byTxId = toSafeNullMap(stored.by_tx_id);
      const byPayee = toSafeNullMap(stored.by_payee);

      if (txId) {
        if (!Object.hasOwn(byTxId, txId) && Object.keys(byTxId).length >= MAX_OVERRIDE_ENTRIES) {
          return jsonResponse({ success: false, error: "Override capacity limit reached" }, 400, env, request);
        }
        byTxId[txId] = category;
      }
      if (payee && (applyToPayee || !txId)) {
        if (!Object.hasOwn(byPayee, payee) && Object.keys(byPayee).length >= MAX_OVERRIDE_ENTRIES) {
          return jsonResponse({ success: false, error: "Override capacity limit reached" }, 400, env, request);
        }
        byPayee[payee] = category;
      }

      await env.FUNDTRACK_KV.put(
        "reclassify_overrides",
        JSON.stringify({ by_tx_id: byTxId, by_payee: byPayee })
      );
      return jsonResponse(
        { success: true, updated: { tx_id: txId || undefined, payee: payee || undefined, category } },
        200,
        env,
        request
      );
    }

    return jsonResponse({ success: false, error: "Not Found" }, 404, env, request);
  } catch (err) {
    console.error("[FundTrack Cloudflare API error]", err);
    return jsonResponse({ success: false, error: "Internal server error" }, 500, env, request);
  }
}
