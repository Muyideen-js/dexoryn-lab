import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// Load .env if present (Node >= 20.12)
try { process.loadEnvFile(); } catch {}

const prod = process.argv.includes("--production") || process.env.NODE_ENV === "production";
const port = Number(process.env.PORT) || 5173;

let sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  if (prod) throw new Error("SESSION_SECRET must be set in production (any long random string).");
  sessionSecret = crypto.randomBytes(32).toString("hex"); // dev only: sessions reset on restart
}

// Encrypts users' Polymarket keys at rest. Production needs a fixed 32-byte key (64 hex chars);
// losing or changing it means every user has to reconnect Polymarket.
const dbPath = process.env.DB_PATH || "data/dexoryn.db";
let encryptionKey = process.env.ENCRYPTION_KEY || "";
if (!/^[0-9a-fA-F]{64}$/.test(encryptionKey)) {
  if (prod) throw new Error("ENCRYPTION_KEY must be set in production (64 hex chars, e.g. `openssl rand -hex 32`).");
  const file = path.join(path.dirname(path.resolve(dbPath)), ".dev-encryption-key"); // dev only, kept next to the DB
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
  encryptionKey = fs.readFileSync(file, "utf8").trim();
}

const npKey = process.env.NOWPAYMENTS_API_KEY || "";

export const config = {
  prod,
  port,
  siteUrl: (process.env.SITE_URL || `http://localhost:${port}`).replace(/\/$/, ""),
  sessionSecret,
  dbPath,
  encryptionKey: Buffer.from(encryptionKey, "hex"),
  polymarket: { host: process.env.POLYMARKET_CLOB_URL || "https://clob.polymarket.com", chainId: 137 },
  nowpayments: {
    apiKey: npKey,
    ipnSecret: process.env.NOWPAYMENTS_IPN_SECRET || "",
    sandbox: process.env.NOWPAYMENTS_SANDBOX === "true",
  },
  // Without a NowPayments key in development, invoices can be "paid" with a dev button.
  devPayments: !prod && !npKey,
};
