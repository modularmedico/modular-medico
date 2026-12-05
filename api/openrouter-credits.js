// Vercel serverless function: GET /api/openrouter-credits
// Admin-only. Reports how much OpenRouter credit is left, so the admin panel can show it.
//
// Env vars (server-only, set in Vercel):
//   OPENROUTER_API_KEY         required (already used by api/ai-explain.js).
//   OPENROUTER_MANAGEMENT_KEY  optional. A "Management" key (openrouter.ai/settings/management-keys).
//                              OpenRouter's /credits endpoint may only accept this kind of key; if the
//                              normal key is refused we fall back to /key, which shows this key's usage.
//   FIREBASE_SERVICE_ACCOUNT   required (same as api/firebase-usage.js) to verify the caller is an admin.

import { readFileSync } from "node:fs";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const CACHE_MS = 60 * 1000;
let cache = null;

function loadAppletConfig() {
  try {
    return JSON.parse(readFileSync(new URL("../firebase-applet-config.json", import.meta.url), "utf8"));
  } catch {
    return {};
  }
}

function getApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("MISSING_SERVICE_ACCOUNT");
  const cfg = loadAppletConfig();
  return initializeApp({ credential: cert(JSON.parse(raw)), projectId: cfg.projectId });
}

async function orGet(path, key) {
  const r = await fetch(`https://openrouter.ai/api/v1${path}`, { headers: { Authorization: `Bearer ${key}` } });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  let app;
  try {
    app = getApp();
  } catch (e) {
    return res.status(500).json({
      error: e.message === "MISSING_SERVICE_ACCOUNT"
        ? "Server is missing FIREBASE_SERVICE_ACCOUNT. Add the service-account JSON to Vercel Environment Variables and redeploy."
        : `Could not initialise Firebase Admin: ${e.message}`,
    });
  }

  // Only a signed-in user with the `admin` custom claim may read the balance.
  try {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
    if (!m) return res.status(401).json({ error: "Missing auth token" });
    const decoded = await getAuth(app).verifyIdToken(m[1]);
    if (decoded.admin !== true) return res.status(403).json({ error: "Admin only" });
  } catch {
    return res.status(401).json({ error: "Invalid auth token" });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OPENROUTER_API_KEY is not set for this deployment." });
  }

  if (cache && Date.now() - cache.at < CACHE_MS && req.query?.refresh !== "1") {
    return res.status(200).json({ ...cache.data, cached: true });
  }

  const mgmtKey = (process.env.OPENROUTER_MANAGEMENT_KEY || "").trim();
  const data = { generatedAt: new Date().toISOString() };

  try {
    // 1) Whole-account balance: credits purchased minus credits used.
    let credits = await orGet("/credits", mgmtKey || apiKey);
    if (!credits.ok && mgmtKey) credits = await orGet("/credits", apiKey);
    const c = credits.ok ? credits.body?.data : null;
    if (c && num(c.total_credits) !== null && num(c.total_usage) !== null) {
      data.totalCredits = c.total_credits;
      data.totalUsage = c.total_usage;
      data.balance = Math.max(0, c.total_credits - c.total_usage);
    } else {
      data.creditsError = credits.body?.error?.message || `HTTP ${credits.status}`;
    }

    // 2) This API key's own usage / spending limit (works with a normal key).
    const key = await orGet("/key", apiKey);
    const k = key.ok ? key.body?.data : null;
    if (k) {
      data.key = {
        label: k.label ?? null,
        usage: num(k.usage),
        limit: num(k.limit),
        limitRemaining: num(k.limit_remaining),
        usageDaily: num(k.usage_daily),
        usageWeekly: num(k.usage_weekly),
        usageMonthly: num(k.usage_monthly),
        isFreeTier: Boolean(k.is_free_tier),
      };
      // No account-wide balance available? A key spending limit still gives a "left" figure.
      if (data.balance === undefined && data.key.limitRemaining !== null) data.balance = data.key.limitRemaining;
    } else if (!key.ok) {
      data.keyError = key.body?.error?.message || `HTTP ${key.status}`;
    }

    if (data.balance === undefined && data.key === undefined) {
      return res.status(502).json({ error: `OpenRouter did not return balance info (${data.creditsError || ""}${data.keyError ? `; ${data.keyError}` : ""}).` });
    }
  } catch (e) {
    return res.status(502).json({ error: `Could not reach OpenRouter: ${e && e.message ? e.message : "request failed"}` });
  }

  cache = { at: Date.now(), data };
  res.status(200).json(data);
}
