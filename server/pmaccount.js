// Users' Polymarket trading accounts.
// A user hands over the key that signs their Polymarket orders. We check it against the CLOB,
// create (or recover) their CLOB API credentials, read their USDC balance, and store everything
// encrypted (AES-256-GCM). Secrets never leave the server; the bots get a ready client via clientFor().
import crypto from "node:crypto";
import { Wallet } from "ethers";
import { AssetType, ClobClient } from "@polymarket/clob-client";
import { config } from "./config.js";
import { db, one, run } from "./db.js";

db.exec(`
  CREATE TABLE IF NOT EXISTS pm_accounts (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    funder TEXT NOT NULL,
    signer TEXT NOT NULL,
    sig_type INTEGER NOT NULL,
    secret TEXT NOT NULL,
    balance REAL,
    connected_at INTEGER NOT NULL,
    checked_at INTEGER
  );
`);

// 0 = plain wallet (EOA) · 1 = Polymarket email / Google login (Magic proxy) · 2 = browser wallet (Safe proxy)
export const SIG_TYPES = [0, 1, 2];
const ADDRESS = /^0x[a-fA-F0-9]{40}$/;

// ── encryption ────────────────────────────────────────────────
function seal(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", config.encryptionKey, iv);
  const body = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return `v1:${Buffer.concat([iv, c.getAuthTag(), body]).toString("base64")}`;
}
function open(sealed) {
  const raw = Buffer.from(String(sealed).slice(3), "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", config.encryptionKey, raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8"));
}

// ── errors the API turns into user messages ───────────────────
export class PmError extends Error {
  constructor(code, detail) { super(code); this.code = code; this.detail = detail; }
}
const failed = (r) => !r || typeof r !== "object" || "error" in r || r.status >= 400;
function classify(r) {
  const msg = JSON.stringify(r && (r.error ?? r)).toLowerCase();
  if (/geo|region|restricted|blocked|country/.test(msg)) return new PmError("polymarket_region_blocked", msg);
  if (/econn|enotfound|etimedout|network|fetch failed|socket/.test(msg)) return new PmError("polymarket_unavailable", msg);
  return new PmError("polymarket_rejected", msg);
}

const client = (wallet, sigType, funder, creds) =>
  new ClobClient(config.polymarket.host, config.polymarket.chainId, wallet, creds, sigType, funder, undefined, true);

const usdc = (raw) => Math.round((Number(raw) / 1e6) * 100) / 100; // CLOB reports 6-decimal units

/** Normalise and check what the user typed. Returns { wallet, signer, funder, sigType }. */
export function parseInput({ privateKey, funder, sigType }) {
  let pk = String(privateKey || "").trim();
  if (/^[0-9a-fA-F]{64}$/.test(pk)) pk = `0x${pk}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(pk)) throw new PmError("invalid_key");
  const type = Number(sigType);
  if (!SIG_TYPES.includes(type)) throw new PmError("invalid_key");
  let wallet;
  try { wallet = new Wallet(pk); } catch { throw new PmError("invalid_key"); }
  const signer = wallet.address.toLowerCase();
  const f = type === 0 ? signer : String(funder || "").trim().toLowerCase();
  if (!ADDRESS.test(f)) throw new PmError("invalid_address");
  return { wallet, signer, funder: f, sigType: type, pk };
}

/** Verify with Polymarket and save. Returns the public summary. */
export async function connect(userId, input) {
  const { wallet, signer, funder, sigType, pk } = parseInput(input);
  let creds;
  try {
    creds = await client(wallet, sigType, funder).createOrDeriveApiKey();
  } catch (e) { throw classify({ error: e && e.message }); }
  if (failed(creds) || !creds.key || !creds.secret || !creds.passphrase) throw classify(creds);

  let bal;
  try { bal = await client(wallet, sigType, funder, creds).getBalanceAllowance({ asset_type: AssetType.COLLATERAL }); }
  catch (e) { throw classify({ error: e && e.message }); }
  if (failed(bal)) throw classify(bal);

  const now = Date.now();
  run(`INSERT INTO pm_accounts (user_id, funder, signer, sig_type, secret, balance, connected_at, checked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET funder = excluded.funder, signer = excluded.signer, sig_type = excluded.sig_type, secret = excluded.secret,
         balance = excluded.balance, connected_at = excluded.connected_at, checked_at = excluded.checked_at`,
  userId, funder, signer, sigType, seal({ pk, creds }), usdc(bal.balance), now, now);
  run("UPDATE users SET wallet = ? WHERE id = ?", funder, userId);
  cache.delete(userId);
  return summary(userId);
}

export function disconnect(userId) {
  run("DELETE FROM pm_accounts WHERE user_id = ?", userId);
  run("UPDATE users SET wallet = NULL WHERE id = ?", userId);
  cache.delete(userId);
}

/** What the dashboard may see. Never includes secrets. */
export function summary(userId) {
  const r = one("SELECT funder, signer, sig_type, balance, connected_at, checked_at FROM pm_accounts WHERE user_id = ?", userId);
  return r ? { connected: true, address: r.funder, signer: r.signer, sigType: r.sig_type, balance: r.balance, connectedAt: r.connected_at, checkedAt: r.checked_at } : { connected: false };
}

export const isConnected = (userId) => !!one("SELECT 1 AS x FROM pm_accounts WHERE user_id = ?", userId);

// ── for the bots ──────────────────────────────────────────────
const cache = new Map();

/**
 * Authenticated Polymarket CLOB client for a user, ready to trade
 * (createAndPostOrder, createAndPostMarketOrder, cancelAll, getOpenOrders, …). Null if not connected.
 */
export function clientFor(userId) {
  if (cache.has(userId)) return cache.get(userId);
  const r = one("SELECT * FROM pm_accounts WHERE user_id = ?", userId);
  if (!r) return null;
  const { pk, creds } = open(r.secret);
  const c = client(new Wallet(pk), r.sig_type, r.funder, creds);
  cache.set(userId, c);
  return c;
}

/** Re-read the USDC balance from Polymarket. */
export async function refresh(userId) {
  const c = clientFor(userId);
  if (!c) throw new PmError("polymarket_required");
  let bal;
  try { bal = await c.getBalanceAllowance({ asset_type: AssetType.COLLATERAL }); } catch (e) { throw classify({ error: e && e.message }); }
  if (failed(bal)) throw classify(bal);
  run("UPDATE pm_accounts SET balance = ?, checked_at = ? WHERE user_id = ?", usdc(bal.balance), Date.now(), userId);
  return summary(userId);
}
