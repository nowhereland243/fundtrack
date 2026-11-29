import {
  RESERVED_KEYS,
  checkAuth,
  extractKvRows,
  normalizePayee,
  setSecurityHeaders,
  toSafeNullMap,
  tursoPipeline,
} from "./_shared.js";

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

export default async function handler(req, res) {
  setSecurityHeaders(res, req);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ success: false, error: "Method Not Allowed" });

  const auth = checkAuth(req);
  if (!auth.ok) {
    if (auth.status === 401) res.setHeader("WWW-Authenticate", "Bearer");
    return res.status(auth.status).json({ success: false, error: auth.error });
  }

  try {
    const results = await tursoPipeline([
      {
        type: "execute",
        stmt: {
          sql: "SELECT key, value FROM fundtrack_kv WHERE key IN ('analytics_data', 'reclassify_overrides')",
        },
      },
    ]);
    const kv = extractKvRows(results[0]);
    if (!kv.analytics_data) {
      return res.status(404).json({ success: false, error: "analytics_data not found in Turso" });
    }
    const merged = applyOverrides(kv.analytics_data, kv.reclassify_overrides);
    return res.status(200).json({ success: true, data: merged });
  } catch (err) {
    console.error("[FundTrack Vercel analytics-data error]", err);
    return res.status(500).json({ success: false, error: "Internal server error" });
  }
}
