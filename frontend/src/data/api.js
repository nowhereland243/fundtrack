/**
 * FundTrack API Client (OSS Edition)
 * Supports explicit Demo Mode (VITE_DEMO_MODE=true) and Live Self-Hosted API mode
 * via VITE_API_URL and runtime browser-stored API token (with optional VITE_API_TOKEN fallback).
 */

import { isDesktopApp, invokeDesktopCommand } from "./desktopBridge";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const API_TOKEN_STORAGE_KEY = "fundtrack.apiToken";

export function isDemoMode() {
  return import.meta.env.VITE_DEMO_MODE === "true";
}

export function getApiToken() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const stored = window.localStorage.getItem(API_TOKEN_STORAGE_KEY);
      if (stored && stored.trim()) {
        return stored.trim();
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return (import.meta.env.VITE_API_TOKEN || "").trim();
}

export function setApiToken(token) {
  const cleaned = String(token || "").trim();
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      if (cleaned) {
        window.localStorage.setItem(API_TOKEN_STORAGE_KEY, cleaned);
      } else {
        window.localStorage.removeItem(API_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

function buildHeaders(extra = {}) {
  const headers = {
    Accept: "application/json",
    ...extra,
  };
  const token = getApiToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function loadDemoDataset() {
  const mod = await import("./demoData");
  return mod.initialAnalyticsData;
}

export async function fetchAnalyticsData() {
  if (isDemoMode()) {
    const demoData = await loadDemoDataset();
    return { data: demoData, source: "demo" };
  }

  if (isDesktopApp()) {
    try {
      const desktopData = await invokeDesktopCommand("get_local_analytics");
      if (desktopData && Array.isArray(desktopData.allTransactions)) {
        return { data: desktopData, source: "desktop", endpoint: "tauri://local" };
      }
    } catch (err) {
      console.warn("Desktop local analytics unavailable; falling back to HTTP API.", err);
    }
  }

  const endpoint = `${API_BASE}/api/analytics-data`;
  try {
    const res = await fetch(endpoint, {
      headers: buildHeaders(),
      credentials: API_BASE ? "same-origin" : "include",
    });

    if (res.status === 401 || res.status === 403) {
      const demoData = await loadDemoDataset();
      return {
        data: demoData,
        source: "auth-required",
        error: `HTTP ${res.status}`,
      };
    }

    if (res.ok) {
      const json = await res.json();
      const payload =
        json && json.success && json.data
          ? json.data
          : json && Array.isArray(json.allTransactions)
          ? json
          : null;

      if (payload) {
        return { data: payload, source: "live", endpoint };
      }
    }
    throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    console.warn(`Live analytics fetch from ${endpoint} unavailable; falling back to demo snapshot.`, err);
    const demoData = await loadDemoDataset();
    return {
      data: demoData,
      source: "demo-fallback",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function reclassifyTransaction({
  txId,
  payee,
  category,
  applyToPayee = false,
  persistRule = false,
}) {
  if (isDemoMode()) {
    return { ok: true, mode: "demo" };
  }

  const endpoint = `${API_BASE}/api/reclassify`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: buildHeaders({ "Content-Type": "application/json" }),
      credentials: API_BASE ? "same-origin" : "include",
      body: JSON.stringify({
        txId,
        payee,
        category,
        applyToPayee,
        persistRule,
      }),
    });

    const text = await res.text();
    let result = null;
    try {
      result = text ? JSON.parse(text) : null;
    } catch {
      result = { raw: text };
    }

    if (!res.ok || (result && result.success === false)) {
      return {
        ok: false,
        error: result?.error || result?.detail || `HTTP ${res.status}`,
      };
    }

    return { ok: true, mode: "live", result };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function fetchAlertsApi() {
  if (isDemoMode()) return null;
  const endpoint = `${API_BASE}/api/alerts`;
  try {
    const res = await fetch(endpoint, {
      headers: buildHeaders(),
      credentials: API_BASE ? "same-origin" : "include",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json && json.success ? json : null;
  } catch {
    return null;
  }
}

export async function applyPatchOperationsApi(operations) {
  if (isDemoMode()) {
    return { ok: true, mode: "demo", appliedCount: Array.isArray(operations) ? operations.length : 0 };
  }
  const endpoint = `${API_BASE}/api/patch`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: buildHeaders({ "Content-Type": "application/json" }),
      credentials: API_BASE ? "same-origin" : "include",
      body: JSON.stringify({ operations }),
    });
    const text = await res.text();
    const result = text ? JSON.parse(text) : null;
    if (!res.ok || (result && result.success === false)) {
      return { ok: false, error: result?.error || `HTTP ${res.status}` };
    }
    return { ok: true, mode: "live", result };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Network error" };
  }
}
