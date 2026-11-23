// NowPayments: hosted invoices + signed IPN webhooks. https://documenter.getpostman.com/view/7907941/2s93JusNJt
import crypto from "node:crypto";
import { config } from "./config.js";

const base = () => (config.nowpayments.sandbox ? "https://api-sandbox.nowpayments.io/v1" : "https://api.nowpayments.io/v1");

export const configured = () => !!config.nowpayments.apiKey;

export async function createInvoice({ amount, orderId, description }) {
  const r = await fetch(`${base()}/invoice`, {
    method: "POST",
    headers: { "x-api-key": config.nowpayments.apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      price_amount: amount,
      price_currency: "usd",
      order_id: orderId,
      order_description: description,
      ipn_callback_url: `${config.siteUrl}/api/billing/ipn`,
      success_url: `${config.siteUrl}/app/billing?status=success`,
      cancel_url: `${config.siteUrl}/app/billing?status=cancel`,
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.invoice_url) throw new Error(data.message || `NowPayments ${r.status}`);
  return { id: String(data.id), url: data.invoice_url };
}

// NowPayments signs JSON.stringify(payload with keys sorted recursively) using HMAC-SHA512 + IPN secret.
const sortKeys = (v) =>
  Array.isArray(v) ? v.map(sortKeys)
    : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => ((o[k] = sortKeys(v[k])), o), {})
      : v;

export function verifyIpn(payload, signature) {
  if (!config.nowpayments.ipnSecret || !signature) return false;
  const expected = crypto.createHmac("sha512", config.nowpayments.ipnSecret).update(JSON.stringify(sortKeys(payload))).digest("hex");
  const given = String(signature);
  return given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

// For tests / tooling: produce the signature NowPayments would send.
export const signIpn = (payload, secret) => crypto.createHmac("sha512", secret).update(JSON.stringify(sortKeys(payload))).digest("hex");
