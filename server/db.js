// SQLite via Node's built-in driver (no native modules to compile).
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { config } from "./config.js";

fs.mkdirSync(path.dirname(path.resolve(config.dbPath)), { recursive: true });

export const db = new DatabaseSync(config.dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    pass_hash TEXT NOT NULL,
    name TEXT,
    lang TEXT NOT NULL DEFAULT 'zh',
    wallet TEXT,
    session_version INTEGER NOT NULL DEFAULT 1,
    trial_started_at INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL,
    invoice_id TEXT,
    invoice_url TEXT,
    np_payment_id TEXT,
    pay_currency TEXT,
    activated INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS payments_user ON payments(user_id, created_at);

  CREATE TABLE IF NOT EXISTS bot_configs (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bot TEXT NOT NULL,
    config TEXT NOT NULL,
    running INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, bot)
  );

  CREATE TABLE IF NOT EXISTS follows (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wallet TEXT NOT NULL,
    label TEXT,
    budget REAL NOT NULL,
    max_per_trade REAL NOT NULL,
    stop_loss REAL NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE (user_id, wallet)
  );
`);

export const one = (sql, ...args) => db.prepare(sql).get(...args);
export const all = (sql, ...args) => db.prepare(sql).all(...args);
export const run = (sql, ...args) => db.prepare(sql).run(...args);

export function getSub(userId) {
  const s = one("SELECT plan, expires_at FROM subscriptions WHERE user_id = ?", userId);
  return s ? { plan: s.plan, expiresAt: s.expires_at } : null;
}
