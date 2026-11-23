import crypto from "node:crypto";
import { promisify } from "node:util";
import { config } from "./config.js";
import { one } from "./db.js";

const scrypt = promisify(crypto.scrypt);
const COOKIE = "dx_session";
const SESSION_DAYS = 30;

// ── Passwords: scrypt$<salt>$<hash> ─────────────────────────
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  const [alg, salt, hash] = String(stored).split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await scrypt(password, Buffer.from(salt, "base64"), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

// ── Sessions: HMAC-signed "uid.expiry.version" in an HttpOnly cookie ───
const sign = (payload) => crypto.createHmac("sha256", config.sessionSecret).update(payload).digest("base64url");

export function setSession(res, user) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const payload = `${user.id}.${exp}.${user.session_version}`;
  const parts = [
    `${COOKIE}=${payload}.${sign(payload)}`,
    "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${SESSION_DAYS * 86400}`,
  ];
  if (config.siteUrl.startsWith("https://")) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function readCookie(req, name) {
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function sessionUser(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const [uid, exp, ver, sig] = token.split(".");
  if (!uid || !exp || !ver || !sig) return null;
  const expected = sign(`${uid}.${exp}.${ver}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  const user = one("SELECT * FROM users WHERE id = ?", Number(uid));
  if (!user || String(user.session_version) !== ver) return null;
  return user;
}

// Attaches req.user if signed in
export function withUser(req, _res, next) {
  req.user = sessionUser(req);
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "unauthorized" });
  next();
}

// ── Tiny in-memory rate limiter (per IP + bucket) ───────────
const hits = new Map();
export function rateLimit(bucket, max, windowMs) {
  return (req, res, next) => {
    const key = `${bucket}:${req.ip}`;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
    else if (++h.n > max) return res.status(429).json({ error: "too_many_requests" });
    next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, 60_000).unref();
