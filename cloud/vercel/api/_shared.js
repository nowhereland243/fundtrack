// Shared Turso HTTP v2 pipeline, CORS, validation, and Bearer auth helpers for Vercel Serverless Functions.
import { createHash, timingSafeEqual } from "node:crypto";

export const RESERVED_KEYS = new Set(["__proto__", "constructor", "prototype"]);
export const CATEGORY_RE = /^[A-Za-z0-9][A-Za-z0-9 &'()+,./:\-]{0,63}$/;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f-\x9f]/;
export const MAX_REQUEST_BYTES = 64 * 1024;
export const MAX_OVERRIDE_ENTRIES = 10000;

export function normalizePayee(payee) {
  return String(payee || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function toSafeNullMap(obj) {
  const out = Object.create(null);
  if (!obj || typeof obj !== "object") return out;
  for (const [k, v] of Object.entries(obj)) {
    if (!RESERVED_KEYS.has(k) && !RESERVED_KEYS.has(k.toLowerCase())) {
      out[k] = v;
    }
  }
  return out;
}

export function validateCategory(val) {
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

export function validateTxId(val) {
  if (val === undefined || val === null || val === "") return { ok: true, value: "" };
  if (typeof val !== "string") return { ok: false, error: "Transaction ID must be a string" };
  const cleaned = val.trim();
  if (!cleaned) return { ok: true, value: "" };
  if (cleaned.length > 128) return { ok: false, error: "Transaction ID too long" };
  if (CONTROL_CHAR_RE.test(cleaned)) return { ok: false, error: "Transaction ID contains invalid characters" };
  if (RESERVED_KEYS.has(cleaned) || RESERVED_KEYS.has(cleaned.toLowerCase())) {
    return { ok: false, error: "Invalid transaction ID: reserved key" };
  }
  return { ok: true, value: cleaned };
}

export function validatePayee(val) {
  if (val === undefined || val === null || val === "") return { ok: true, value: "" };
  if (typeof val !== "string") return { ok: false, error: "Payee must be a string" };
  const cleaned = normalizePayee(val.replace(/[\x00-\x1f\x7f-\x9f]/g, ""));
  if (!cleaned) return { ok: true, value: "" };
  if (cleaned.length > 200) return { ok: false, error: "Payee too long" };
  if (RESERVED_KEYS.has(cleaned) || RESERVED_KEYS.has(cleaned.toLowerCase())) {
    return { ok: false, error: "Invalid payee: reserved key" };
  }
  return { ok: true, value: cleaned };
}

function parseCorsAllowlist(raw) {
  return String(raw || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function setSecurityHeaders(res, req = null) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization");

  const allowlist = parseCorsAllowlist(process.env.FUNDTRACK_CORS_ORIGIN);
  const reqOrigin = String(req?.headers?.origin || req?.headers?.Origin || "").trim();
  if (allowlist.includes("*")) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  } else if (reqOrigin && allowlist.includes(reqOrigin)) {
    res.setHeader("Access-Control-Allow-Origin", reqOrigin);
    res.setHeader("Vary", "Origin");
  }
}

export function setCorsHeaders(res, req = null) {
  setSecurityHeaders(res, req);
}

function constantTimeEqual(a, b) {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function checkAuth(req) {
  const expected = (process.env.FUNDTRACK_API_TOKEN || "").trim();
  if (!expected) {
    if (String(process.env.FUNDTRACK_ALLOW_ANONYMOUS || "").trim().toLowerCase() === "true") {
      return { ok: true };
    }
    return {
      ok: false,
      status: 503,
      error: "Server misconfigured: FUNDTRACK_API_TOKEN is required",
    };
  }
  const auth = String(req.headers?.authorization || req.headers?.Authorization || "").trim();
  const parts = auth.split(/\s+/, 2);
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer" || !parts[1]) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  if (!constantTimeEqual(parts[1], expected)) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true };
}

export function isAuthorized(req) {
  return checkAuth(req).ok;
}

export function getTursoEndpoint() {
  const raw = (process.env.TURSO_DATABASE_URL || "").trim().replace(/\/+$/, "");
  if (!raw) throw new Error("TURSO_DATABASE_URL is not configured");
  const httpsUrl = raw
    .replace(/^libsql:\/\//, "https://")
    .replace(/^wss:\/\//, "https://")
    .replace(/^ws:\/\//, "http://");
  return httpsUrl.endsWith("/v2/pipeline") ? httpsUrl : `${httpsUrl}/v2/pipeline`;
}

export async function tursoPipeline(requests) {
  const token = (process.env.TURSO_AUTH_TOKEN || "").trim();
  if (!token) throw new Error("TURSO_AUTH_TOKEN is not configured");
  const endpoint = getTursoEndpoint();

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ requests: [...requests, { type: "close" }] }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Turso HTTP error ${response.status}: ${detail}`);
  }
  const payload = await response.json();
  for (const item of payload.results || []) {
    if (item.type === "error") {
      throw new Error(`Turso SQL error: ${JSON.stringify(item.error)}`);
    }
  }
  return payload.results || [];
}

export function extractKvRows(result) {
  const rows = result?.response?.result?.rows || [];
  const out = Object.create(null);
  for (const row of rows) {
    const key = row[0]?.value;
    const val = row[1]?.value;
    if (key && val && !RESERVED_KEYS.has(key)) {
      out[key] = JSON.parse(val);
    }
  }
  return out;
}
