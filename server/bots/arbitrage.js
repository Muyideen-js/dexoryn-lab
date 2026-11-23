// ─────────────────────────────────────────────────────────────────────────────
// Arbitrage bot: INTEGRATION BOUNDARY
// The website never trades. It stores each user's settings and calls these
// functions. Plug the real bot engine in here (HTTP call, queue, child process…)
// and set INTEGRATED = true. Keep the return shapes and the dashboard keeps working.
// ─────────────────────────────────────────────────────────────────────────────

// Each user's own Polymarket account is connected from the dashboard. Get a signed-in CLOB client with
//   import { clientFor } from "../pmaccount.js";  const clob = clientFor(user.id);
// and trade through it (clob.createAndPostOrder, clob.createAndPostMarketOrder, clob.cancelAll, …).
// start() is only called once the user has connected an account.

export const INTEGRATED = false;

/**
 * @typedef {object} ArbConfig
 * @property {string[]} categories  market groups the user allows, e.g. ["crypto","sports"]
 * @property {number} minEdge       minimum locked edge in %, e.g. 2
 * @property {number} maxPerMarket  max USDC committed to one market
 * @property {number} dailyLoss     stop for the day after this many USDC lost
 * @property {number} minLiquidity  skip markets with less liquidity than this (USDC)
 */

/** @param {{id:number, wallet:string|null}} user @param {ArbConfig} config */
export async function start(user, config) {
  void user; void config;
  return { ok: false, reason: "not_integrated" };
}

/** Stop the bot and cancel its open orders. */
export async function stop(user) {
  void user;
  return { ok: false, reason: "not_integrated" };
}

/** @returns {Promise<{running:boolean, pnl24h:number, trades24h:number, openOrders:number}>} */
export async function status(user) {
  void user;
  return { running: false, pnl24h: 0, trades24h: 0, openOrders: 0 };
}
