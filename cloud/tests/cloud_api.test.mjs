import test from "node:test";
import assert from "node:assert/strict";

const cfModUrl = new URL("../cloudflare/functions/api/[[path]].js", import.meta.url);
const { onRequest } = await import(cfModUrl.href);

const vercelAnalyticsUrl = new URL("../vercel/api/analytics-data.js", import.meta.url);
const vercelReclassifyUrl = new URL("../vercel/api/reclassify.js", import.meta.url);
const { default: vercelAnalyticsHandler } = await import(vercelAnalyticsUrl.href);
const { default: vercelReclassifyHandler } = await import(vercelReclassifyUrl.href);

function makeFakeKv(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    async get(key, type) {
      if (!store.has(key)) return null;
      const val = store.get(key);
      return type === "json" ? JSON.parse(val) : val;
    },
    async put(key, val) {
      store.set(key, val);
    },
  };
}

function makeSampleAnalytics() {
  return {
    allTransactions: [
      { id: "tx_1", date: "2026-02-01", month: "2026-02", payee: "Blue Bottle", category: "Store Bought Food", amount: 6.5 },
    ],
    categories: [{ name: "Store Bought Food", amount: 6.5, count: 1, pct: 100 }],
  };
}

function makeFakeRes() {
  const headers = new Map();
  let statusCode = 200;
  let body = null;
  return {
    setHeader(k, v) {
      headers.set(k.toLowerCase(), v);
    },
    getHeader(k) {
      return headers.get(k.toLowerCase());
    },
    status(code) {
      statusCode = code;
      return {
        json(obj) {
          body = obj;
          return { statusCode, body, headers };
        },
        end() {
          return { statusCode, body, headers };
        },
      };
    },
    get result() {
      return { statusCode, body, headers };
    },
  };
}

test("Cloudflare API fails closed (503) when FUNDTRACK_API_TOKEN is unset", async () => {
  const kv = makeFakeKv({ analytics_data: JSON.stringify(makeSampleAnalytics()) });
  const req = new Request("https://example.pages.dev/api/analytics-data", { method: "GET" });
  const resp = await onRequest({ request: req, env: { FUNDTRACK_KV: kv } });
  assert.equal(resp.status, 503);
});

test("Cloudflare API enforces Bearer token (401 vs 200) and keeps /api/health public", async () => {
  const kv = makeFakeKv({ analytics_data: JSON.stringify(makeSampleAnalytics()) });
  const env = { FUNDTRACK_KV: kv, FUNDTRACK_API_TOKEN: "secret-cf-token" };

  const health = await onRequest({
    request: new Request("https://example.pages.dev/api/health", { method: "GET" }),
    env,
  });
  assert.equal(health.status, 200);

  const bad = await onRequest({
    request: new Request("https://example.pages.dev/api/analytics-data", {
      method: "GET",
      headers: { Authorization: "Bearer wrong-token" },
    }),
    env,
  });
  assert.equal(bad.status, 401);

  const ok = await onRequest({
    request: new Request("https://example.pages.dev/api/analytics-data", {
      method: "GET",
      headers: { Authorization: "Bearer secret-cf-token" },
    }),
    env,
  });
  assert.equal(ok.status, 200);
  const json = await ok.json();
  assert.equal(json.success, true);
});

test("Cloudflare API validates reclassify payload, Content-Type (415), and body size (413)", async () => {
  const kv = makeFakeKv({ analytics_data: JSON.stringify(makeSampleAnalytics()) });
  const env = { FUNDTRACK_KV: kv, FUNDTRACK_API_TOKEN: "secret-cf-token" };
  const authHeader = { Authorization: "Bearer secret-cf-token" };

  // 415 for text/plain
  const resp415 = await onRequest({
    request: new Request("https://example.pages.dev/api/reclassify", {
      method: "POST",
      headers: { ...authHeader, "Content-Type": "text/plain" },
      body: JSON.stringify({ tx_id: "tx_1", category: "Dining out" }),
    }),
    env,
  });
  assert.equal(resp415.status, 415);

  // 413 for oversized body (> 64 KiB)
  const resp413 = await onRequest({
    request: new Request("https://example.pages.dev/api/reclassify", {
      method: "POST",
      headers: { ...authHeader, "Content-Type": "application/json" },
      body: JSON.stringify({ tx_id: "tx_1", category: "Dining out", pad: "x".repeat(70000) }),
    }),
    env,
  });
  assert.equal(resp413.status, 413);

  // 400 for __proto__, constructor, and 200-char category
  for (const badCat of ["__proto__", "constructor", "A".repeat(200)]) {
    const resp400 = await onRequest({
      request: new Request("https://example.pages.dev/api/reclassify", {
        method: "POST",
        headers: { ...authHeader, "Content-Type": "application/json" },
        body: JSON.stringify({ tx_id: "tx_1", category: badCat }),
      }),
      env,
    });
    assert.equal(resp400.status, 400, `Expected 400 for category ${badCat}`);
  }
});

test("Cloudflare API CORS omits ACAO by default and echoes allowlisted origin", async () => {
  const kv = makeFakeKv({ analytics_data: JSON.stringify(makeSampleAnalytics()) });
  const req = new Request("https://example.pages.dev/api/health", {
    method: "GET",
    headers: { Origin: "https://app.example.com" },
  });

  const respDefault = await onRequest({
    request: req,
    env: { FUNDTRACK_KV: kv, FUNDTRACK_API_TOKEN: "secret-cf-token" },
  });
  assert.equal(respDefault.headers.get("Access-Control-Allow-Origin"), null);

  const respAllowed = await onRequest({
    request: req,
    env: {
      FUNDTRACK_KV: kv,
      FUNDTRACK_API_TOKEN: "secret-cf-token",
      FUNDTRACK_CORS_ORIGIN: "https://app.example.com",
    },
  });
  assert.equal(respAllowed.headers.get("Access-Control-Allow-Origin"), "https://app.example.com");
  assert.equal(respAllowed.headers.get("Vary"), "Origin");
});

test("Cloudflare API applyOverrides does not pollute Object.prototype via __proto__", async () => {
  const kv = makeFakeKv({
    analytics_data: JSON.stringify(makeSampleAnalytics()),
    reclassify_overrides: JSON.stringify({ by_tx_id: { tx_1: "__proto__" }, by_payee: {} }),
  });
  const resp = await onRequest({
    request: new Request("https://example.pages.dev/api/analytics-data", {
      method: "GET",
      headers: { Authorization: "Bearer secret-cf-token" },
    }),
    env: { FUNDTRACK_KV: kv, FUNDTRACK_API_TOKEN: "secret-cf-token" },
  });
  assert.equal(resp.status, 200);
  assert.equal(({}).amount, undefined);
});

test("Vercel API handlers enforce fail-closed (503), Bearer auth (401/200), and validation", async () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  try {
    delete process.env.FUNDTRACK_API_TOKEN;
    delete process.env.FUNDTRACK_ALLOW_ANONYMOUS;
    process.env.TURSO_DATABASE_URL = "https://db.turso.io";
    process.env.TURSO_AUTH_TOKEN = "turso-secret";

    // 503 when unset
    const res503 = makeFakeRes();
    await vercelAnalyticsHandler({ method: "GET", headers: {} }, res503);
    assert.equal(res503.result.statusCode, 503);

    process.env.FUNDTRACK_API_TOKEN = "vercel-token-123";

    // 401 when wrong token
    const res401 = makeFakeRes();
    await vercelAnalyticsHandler(
      { method: "GET", headers: { authorization: "Bearer wrong" } },
      res401
    );
    assert.equal(res401.result.statusCode, 401);

    // 200 when valid token (stub Turso fetch)
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          results: [
            {
              type: "ok",
              response: {
                result: {
                  rows: [
                    [{ value: "analytics_data" }, { value: JSON.stringify(makeSampleAnalytics()) }],
                  ],
                },
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const res200 = makeFakeRes();
    await vercelAnalyticsHandler(
      { method: "GET", headers: { authorization: "Bearer vercel-token-123" } },
      res200
    );
    assert.equal(res200.result.statusCode, 200);
    assert.equal(res200.result.body.success, true);

    // Reclassify 415 & 400
    const res415 = makeFakeRes();
    await vercelReclassifyHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer vercel-token-123", "content-type": "text/plain" },
        body: { tx_id: "tx_1", category: "Dining out" },
      },
      res415
    );
    assert.equal(res415.result.statusCode, 415);

    const res400 = makeFakeRes();
    await vercelReclassifyHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer vercel-token-123", "content-type": "application/json" },
        body: { tx_id: "tx_1", category: "__proto__" },
      },
      res400
    );
    assert.equal(res400.result.statusCode, 400);
  } finally {
    globalThis.fetch = origFetch;
    process.env = origEnv;
  }
});
