import crypto from "node:crypto";
import express from "express";
import { config } from "./config.js";
import { all, getSub, one, run } from "./db.js";
import { clearSession, hashPassword, rateLimit, requireUser, setSession, verifyPassword, withUser } from "./auth.js";
import * as np from "./nowpayments.js";
import * as pm from "./polymarket.js";
import * as arbBot from "./bots/arbitrage.js";
import * as copyBot from "./bots/copytrade.js";
import * as pmAcct from "./pmaccount.js";
import { PAID_PLANS, PLANS, entitlements } from "../shared/plans.js";

export const api = express.Router();
api.use(express.json({ limit: "100kb" }));
api.use(withUser);

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const ADDRESS = /^0x[a-fA-F0-9]{40}$/;
const clampNum = (v, min, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };

const entOf = (u) => entitlements({ trialStartedAt: u.trial_started_at }, getSub(u.id));
const me = (u) => ({
  user: { id: u.id, email: u.email, name: u.name, lang: u.lang, wallet: u.wallet, pm: pmAcct.summary(u.id), createdAt: u.created_at },
  ent: entOf(u),
});

// ── Auth ─────────────────────────────────────────────────────
const authLimit = rateLimit("auth", 20, 10 * 60_000);

api.post("/auth/register", authLimit, wrap(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const name = String(req.body.name || "").trim().slice(0, 60) || null;
  const lang = req.body.lang === "en" ? "en" : "zh";
  if (!EMAIL.test(email)) return res.status(400).json({ error: "invalid_email" });
  if (password.length < 8 || password.length > 200) return res.status(400).json({ error: "weak_password" });
  if (one("SELECT id FROM users WHERE email = ?", email)) return res.status(409).json({ error: "email_taken" });
  const r = run("INSERT INTO users (email, pass_hash, name, lang, created_at) VALUES (?, ?, ?, ?, ?)", email, await hashPassword(password), name, lang, Date.now());
  const user = one("SELECT * FROM users WHERE id = ?", Number(r.lastInsertRowid));
  setSession(res, user);
  res.status(201).json(me(user));
}));

const DUMMY_HASH = await hashPassword(crypto.randomBytes(8).toString("hex"));
api.post("/auth/login", authLimit, wrap(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = one("SELECT * FROM users WHERE email = ?", email);
  // Always run a hash check so response time doesn't reveal which emails exist
  const ok = await verifyPassword(String(req.body.password || ""), user ? user.pass_hash : DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ error: "invalid_credentials" });
  setSession(res, user);
  res.json(me(user));
}));

api.post("/auth/logout", (_req, res) => { clearSession(res); res.json({ ok: true }); });

// ── Account ──────────────────────────────────────────────────
api.get("/me", (req, res) => res.json(req.user ? me(req.user) : { user: null, ent: null }));

api.patch("/me", requireUser, (req, res) => {
  const name = req.body.name === undefined ? req.user.name : String(req.body.name).trim().slice(0, 60) || null;
  const lang = req.body.lang === "en" ? "en" : req.body.lang === "zh" ? "zh" : req.user.lang;
  run("UPDATE users SET name = ?, lang = ? WHERE id = ?", name, lang, req.user.id);
  res.json(me(one("SELECT * FROM users WHERE id = ?", req.user.id)));
});

api.put("/me/wallet", requireUser, (req, res) => {
  const address = req.body.address == null ? null : String(req.body.address).trim();
  if (address !== null && !ADDRESS.test(address)) return res.status(400).json({ error: "invalid_address" });
  run("UPDATE users SET wallet = ? WHERE id = ?", address && address.toLowerCase(), req.user.id);
  res.json(me(one("SELECT * FROM users WHERE id = ?", req.user.id)));
});

api.post("/me/password", requireUser, authLimit, wrap(async (req, res) => {
  const next = String(req.body.next || "");
  if (!(await verifyPassword(String(req.body.current || ""), req.user.pass_hash))) return res.status(401).json({ error: "invalid_credentials" });
  if (next.length < 8 || next.length > 200) return res.status(400).json({ error: "weak_password" });
  // bumping session_version signs out every other device
  run("UPDATE users SET pass_hash = ?, session_version = session_version + 1 WHERE id = ?", await hashPassword(next), req.user.id);
  const user = one("SELECT * FROM users WHERE id = ?", req.user.id);
  setSession(res, user);
  res.json(me(user));
}));

// ── Polymarket trading account ───────────────────────────────
const pmFail = (res, e) => {
  if (e instanceof pmAcct.PmError) {
    if (e.detail) console.warn("[polymarket]", e.code, e.detail.slice(0, 300));
    const status = e.code === "polymarket_unavailable" ? 502 : e.code === "polymarket_required" ? 400 : 422;
    return res.status(status).json({ error: e.code });
  }
  throw e;
};

api.get("/polymarket/account", requireUser, (req, res) => res.json(pmAcct.summary(req.user.id)));

api.post("/polymarket/connect", requireUser, rateLimit("pmconnect", 10, 10 * 60_000), wrap(async (req, res) => {
  try {
    await pmAcct.connect(req.user.id, { privateKey: req.body.privateKey, funder: req.body.address, sigType: req.body.sigType });
    res.json(me(one("SELECT * FROM users WHERE id = ?", req.user.id)));
  } catch (e) { pmFail(res, e); }
}));

api.post("/polymarket/refresh", requireUser, rateLimit("pmrefresh", 30, 60_000), wrap(async (req, res) => {
  try { await pmAcct.refresh(req.user.id); res.json(me(one("SELECT * FROM users WHERE id = ?", req.user.id))); } catch (e) { pmFail(res, e); }
}));

api.delete("/polymarket/account", requireUser, wrap(async (req, res) => {
  // Bots can't trade without the account: stop them first.
  await Promise.allSettled([arbBot.stop(req.user), copyBot.stop(req.user)]);
  for (const bot of ["arbitrage", "copy"]) { const row = botRow(req.user.id, bot); if (row) saveBot(req.user.id, bot, JSON.parse(row.config), false); }
  pmAcct.disconnect(req.user.id);
  res.json(me(one("SELECT * FROM users WHERE id = ?", req.user.id)));
}));

// ── Free trial (once per account) ────────────────────────────
api.post("/trial/start", requireUser, (req, res) => {
  if (req.user.trial_started_at) return res.status(409).json({ error: "trial_used" });
  run("UPDATE users SET trial_started_at = ? WHERE id = ?", Date.now(), req.user.id);
  res.json(me(one("SELECT * FROM users WHERE id = ?", req.user.id)));
});

// ── Billing (NowPayments) ────────────────────────────────────
function activate(userId, planId) {
  const plan = PLANS[planId];
  const now = Date.now();
  const sub = getSub(userId);
  // Paying for the plan you already have extends it; a different plan replaces it from today.
  const from = sub && sub.plan === planId && sub.expiresAt > now ? sub.expiresAt : now;
  run(`INSERT INTO subscriptions (user_id, plan, expires_at, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET plan = excluded.plan, expires_at = excluded.expires_at, updated_at = excluded.updated_at`,
  userId, planId, from + plan.days * 864e5, now);
}

const paymentView = (p) => ({ id: p.id, plan: p.plan, amount: p.amount, currency: p.currency, status: p.status, payCurrency: p.pay_currency, url: p.status === "waiting" ? p.invoice_url : null, createdAt: p.created_at });

api.get("/billing", requireUser, (req, res) => {
  const payments = all("SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", req.user.id).map(paymentView);
  res.json({ sub: getSub(req.user.id), payments, configured: np.configured(), devPayments: config.devPayments });
});

api.post("/billing/checkout", requireUser, rateLimit("checkout", 10, 10 * 60_000), wrap(async (req, res) => {
  const plan = PLANS[req.body.plan];
  if (!plan || !PAID_PLANS.includes(plan.id)) return res.status(400).json({ error: "unknown_plan" });
  if (!np.configured() && !config.devPayments) return res.status(503).json({ error: "payments_not_configured" });

  const id = crypto.randomUUID();
  const now = Date.now();
  run("INSERT INTO payments (id, user_id, plan, amount, currency, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'usd', 'waiting', ?, ?)", id, req.user.id, plan.id, plan.price, now, now);

  if (!np.configured()) return res.json({ dev: true, paymentId: id }); // development: no real invoice

  const inv = await np.createInvoice({ amount: plan.price, orderId: id, description: `Dexoryn Labs · ${plan.id} · ${plan.days} days` });
  run("UPDATE payments SET invoice_id = ?, invoice_url = ?, updated_at = ? WHERE id = ?", inv.id, inv.url, Date.now(), id);
  res.json({ url: inv.url, paymentId: id });
}));

// NowPayments calls this. No session: trust comes only from the HMAC signature.
api.post("/billing/ipn", (req, res) => {
  if (!np.verifyIpn(req.body, req.get("x-nowpayments-sig"))) return res.status(401).json({ error: "bad_signature" });
  const b = req.body;
  const pay = one("SELECT * FROM payments WHERE id = ?", String(b.order_id || ""));
  if (!pay) return res.status(200).json({ ok: true, ignored: "unknown_order" });
  const status = String(b.payment_status || pay.status);
  run("UPDATE payments SET status = ?, np_payment_id = ?, pay_currency = ?, updated_at = ? WHERE id = ?",
    status, b.payment_id != null ? String(b.payment_id) : pay.np_payment_id, b.pay_currency || pay.pay_currency, Date.now(), pay.id);
  // Only a fully paid invoice for the right amount activates, and only once.
  const amountOk = b.price_amount == null || Number(b.price_amount) >= pay.amount - 0.01;
  if (status === "finished" && !pay.activated && amountOk) {
    activate(pay.user_id, pay.plan);
    run("UPDATE payments SET activated = 1 WHERE id = ?", pay.id);
  }
  res.json({ ok: true });
});

// Development only: mark a pending invoice as paid to test the whole flow without NowPayments.
api.post("/billing/dev/complete/:id", requireUser, (req, res) => {
  if (!config.devPayments) return res.status(404).json({ error: "not_found" });
  const pay = one("SELECT * FROM payments WHERE id = ? AND user_id = ?", req.params.id, req.user.id);
  if (!pay) return res.status(404).json({ error: "not_found" });
  if (!pay.activated) {
    activate(pay.user_id, pay.plan);
    run("UPDATE payments SET status = 'finished', activated = 1, pay_currency = 'usdttrc20', updated_at = ? WHERE id = ?", Date.now(), pay.id);
  }
  res.json(me(one("SELECT * FROM users WHERE id = ?", req.user.id)));
});

// ── Bots (settings + start/stop through the integration boundary) ──
const ARB_DEFAULTS = { categories: ["crypto", "sports"], minEdge: 2, maxPerMarket: 100, dailyLoss: 150, minLiquidity: 5000 };
const CATEGORIES = ["crypto", "sports", "politics", "economy", "other"];

function botRow(userId, bot) { return one("SELECT * FROM bot_configs WHERE user_id = ? AND bot = ?", userId, bot); }
function saveBot(userId, bot, cfg, running) {
  run(`INSERT INTO bot_configs (user_id, bot, config, running, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, bot) DO UPDATE SET config = excluded.config, running = excluded.running, updated_at = excluded.updated_at`,
  userId, bot, JSON.stringify(cfg), running ? 1 : 0, Date.now());
}

api.get("/bots/arbitrage", requireUser, wrap(async (req, res) => {
  const row = botRow(req.user.id, "arbitrage");
  res.json({
    config: row ? { ...ARB_DEFAULTS, ...JSON.parse(row.config) } : ARB_DEFAULTS,
    saved: !!row,
    running: !!(row && row.running),
    integrated: arbBot.INTEGRATED,
    status: await arbBot.status(req.user),
    allowed: entOf(req.user).arbitrage,
  });
}));

function cleanArb(b) {
  const cats = Array.isArray(b.categories) ? b.categories.filter((c) => CATEGORIES.includes(c)) : ARB_DEFAULTS.categories;
  return {
    categories: cats.length ? cats : ARB_DEFAULTS.categories,
    minEdge: clampNum(b.minEdge, 0.1, 50) ?? ARB_DEFAULTS.minEdge,
    maxPerMarket: clampNum(b.maxPerMarket, 1, 1_000_000) ?? ARB_DEFAULTS.maxPerMarket,
    dailyLoss: clampNum(b.dailyLoss, 1, 1_000_000) ?? ARB_DEFAULTS.dailyLoss,
    minLiquidity: clampNum(b.minLiquidity, 0, 100_000_000) ?? ARB_DEFAULTS.minLiquidity,
  };
}

api.put("/bots/arbitrage/config", requireUser, (req, res) => {
  const row = botRow(req.user.id, "arbitrage");
  const cfg = cleanArb(req.body || {});
  saveBot(req.user.id, "arbitrage", cfg, row && row.running);
  res.json({ config: cfg });
});

api.post("/bots/arbitrage/start", requireUser, wrap(async (req, res) => {
  if (!entOf(req.user).arbitrage) return res.status(403).json({ error: "plan_required" });
  if (!pmAcct.isConnected(req.user.id)) return res.status(400).json({ error: "wallet_required" });
  const row = botRow(req.user.id, "arbitrage");
  const cfg = row ? cleanArb(JSON.parse(row.config)) : ARB_DEFAULTS;
  const r = await arbBot.start(req.user, cfg);
  if (!r.ok) return res.status(501).json({ error: r.reason || "engine_error" });
  saveBot(req.user.id, "arbitrage", cfg, true);
  res.json({ ok: true });
}));

api.post("/bots/arbitrage/stop", requireUser, wrap(async (req, res) => {
  const r = await arbBot.stop(req.user);
  const row = botRow(req.user.id, "arbitrage");
  if (row) saveBot(req.user.id, "arbitrage", JSON.parse(row.config), false);
  res.json({ ok: r.ok !== false, reason: r.reason });
}));

function followsFor(user) {
  const limit = entOf(user).copyLimit;
  return all("SELECT * FROM follows WHERE user_id = ? ORDER BY created_at ASC", user.id).map((f, i) => ({
    id: f.id, wallet: f.wallet, label: f.label, budget: f.budget, maxPerTrade: f.max_per_trade, stopLoss: f.stop_loss,
    createdAt: f.created_at,
    paused: i >= limit, // over the current plan's limit (e.g. after a trial ends)
  }));
}

api.get("/bots/copy", requireUser, wrap(async (req, res) => {
  const row = botRow(req.user.id, "copy");
  res.json({ follows: followsFor(req.user), limit: entOf(req.user).copyLimit, running: !!(row && row.running), integrated: copyBot.INTEGRATED, status: await copyBot.status(req.user) });
}));

function cleanFollow(b, prev = {}) {
  return {
    label: b.label === undefined ? prev.label ?? null : String(b.label).trim().slice(0, 40) || null,
    budget: clampNum(b.budget ?? prev.budget, 1, 1_000_000) ?? 100,
    maxPerTrade: clampNum(b.maxPerTrade ?? prev.max_per_trade, 1, 1_000_000) ?? 20,
    stopLoss: clampNum(b.stopLoss ?? prev.stop_loss, 1, 100) ?? 25,
  };
}

api.post("/bots/copy/follows", requireUser, (req, res) => {
  const wallet = String(req.body.wallet || "").trim();
  if (!ADDRESS.test(wallet)) return res.status(400).json({ error: "invalid_address" });
  const count = one("SELECT COUNT(*) AS n FROM follows WHERE user_id = ?", req.user.id).n;
  if (count >= entOf(req.user).copyLimit) return res.status(403).json({ error: "limit_reached" });
  if (one("SELECT id FROM follows WHERE user_id = ? AND wallet = ?", req.user.id, wallet.toLowerCase())) return res.status(409).json({ error: "already_following" });
  const f = cleanFollow(req.body);
  run("INSERT INTO follows (user_id, wallet, label, budget, max_per_trade, stop_loss, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    req.user.id, wallet.toLowerCase(), f.label, f.budget, f.maxPerTrade, f.stopLoss, Date.now());
  res.status(201).json({ follows: followsFor(req.user) });
});

api.patch("/bots/copy/follows/:id", requireUser, (req, res) => {
  const prev = one("SELECT * FROM follows WHERE id = ? AND user_id = ?", Number(req.params.id), req.user.id);
  if (!prev) return res.status(404).json({ error: "not_found" });
  const f = cleanFollow(req.body, prev);
  run("UPDATE follows SET label = ?, budget = ?, max_per_trade = ?, stop_loss = ? WHERE id = ?", f.label, f.budget, f.maxPerTrade, f.stopLoss, prev.id);
  res.json({ follows: followsFor(req.user) });
});

api.delete("/bots/copy/follows/:id", requireUser, (req, res) => {
  run("DELETE FROM follows WHERE id = ? AND user_id = ?", Number(req.params.id), req.user.id);
  res.json({ follows: followsFor(req.user) });
});

api.post("/bots/copy/start", requireUser, wrap(async (req, res) => {
  if (!pmAcct.isConnected(req.user.id)) return res.status(400).json({ error: "wallet_required" });
  const active = followsFor(req.user).filter((f) => !f.paused);
  if (!active.length) return res.status(400).json({ error: "no_follows" });
  const r = await copyBot.start(req.user, active);
  if (!r.ok) return res.status(501).json({ error: r.reason || "engine_error" });
  saveBot(req.user.id, "copy", {}, true);
  res.json({ ok: true });
}));

api.post("/bots/copy/stop", requireUser, wrap(async (req, res) => {
  const r = await copyBot.stop(req.user, !!req.body.closePositions);
  saveBot(req.user.id, "copy", {}, false);
  res.json({ ok: r.ok !== false, reason: r.reason });
}));

// ── Polymarket data (public, cached) ─────────────────────────
const pmLimit = rateLimit("pm", 120, 60_000);
const pmRoute = (fn) => [pmLimit, wrap(async (req, res) => {
  try { res.set("Cache-Control", "public, max-age=10"); res.json(await fn(req)); }
  catch { res.status(502).json({ error: "polymarket_unavailable" }); }
})];

api.get("/pm/markets", ...pmRoute(async (req) => {
  let rows = await pm.markets();
  const cat = String(req.query.category || "");
  if (CATEGORIES.includes(cat)) rows = rows.filter((m) => m.category === cat);
  const minLiq = Number(req.query.minLiquidity) || 0;
  if (minLiq) rows = rows.filter((m) => m.liquidity >= minLiq);
  rows = req.query.sort === "volume" ? [...rows].sort((a, b) => b.volume24h - a.volume24h) : [...rows].sort((a, b) => b.pairEdge - a.pairEdge || b.volume24h - a.volume24h);
  return rows.slice(0, Math.min(100, Number(req.query.limit) || 40));
}));
// One call for the home page's live numbers
api.get("/pm/summary", ...pmRoute(async () => {
  const [ms, wh, lb] = await Promise.all([pm.markets(), pm.whales(1000).catch(() => []), pm.leaderboard("week", 5).catch(() => [])]);
  const widest = ms.filter((m) => m.liquidity >= 5000).sort((a, b) => b.pairEdge - a.pairEdge)[0] || null;
  return {
    markets: ms.length,
    widest: widest && { question: widest.question, pairEdge: widest.pairEdge, url: widest.url },
    whale: wh[0] || null,
    leader: lb[0] || null,
  };
}));
api.get("/pm/events", ...pmRoute(async (req) => (await pm.eventArbs()).slice(0, Math.min(60, Number(req.query.limit) || 30))));
api.get("/pm/whales", ...pmRoute((req) => pm.whales(req.query.min)));
api.get("/pm/leaderboard", ...pmRoute((req) => pm.leaderboard(String(req.query.period || "week"), req.query.limit)));
api.get("/pm/wallet/:address", ...pmRoute(async (req) => {
  if (!ADDRESS.test(req.params.address)) throw new Error("bad address");
  return pm.wallet(req.params.address);
}));

// ── Errors ───────────────────────────────────────────────────
api.use((req, res) => res.status(404).json({ error: "not_found" }));
api.use((err, _req, res, _next) => {
  console.error("[api]", err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "bad_json" });
  res.status(500).json({ error: "server_error" });
});
