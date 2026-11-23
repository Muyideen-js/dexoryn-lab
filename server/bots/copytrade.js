// ─────────────────────────────────────────────────────────────────────────────
// Copy trading bot: INTEGRATION BOUNDARY
// The website stores which wallets each user copies (and their limits) and
// calls these functions. Plug the real engine in here and set INTEGRATED = true.
// ─────────────────────────────────────────────────────────────────────────────

// Each user's own Polymarket account is connected from the dashboard. Get a signed-in CLOB client with
//   import { clientFor } from "../pmaccount.js";  const clob = clientFor(user.id);
// and trade through it (clob.createAndPostOrder, clob.createAndPostMarketOrder, clob.cancelAll, …).
// start() is only called once the user has connected an account.

export const INTEGRATED = false;

/**
 * @typedef {object} Follow
 * @property {string} wallet       Polymarket wallet to copy (0x…)
 * @property {number} budget       USDC the user allocates to this wallet
 * @property {number} maxPerTrade  cap per copied trade (USDC)
 * @property {number} stopLoss     stop copying after this % drawdown
 */

/** Start (or update) copying for a user. @param {{id:number, wallet:string|null}} user @param {Follow[]} follows */
export async function start(user, follows) {
  void user; void follows;
  return { ok: false, reason: "not_integrated" };
}

/** Stop copying everything for a user. `closePositions` also sells what was copied. */
export async function stop(user, closePositions = false) {
  void user; void closePositions;
  return { ok: false, reason: "not_integrated" };
}

/** @returns {Promise<{running:boolean, pnl24h:number, copied24h:number}>} */
export async function status(user) {
  void user;
  return { running: false, pnl24h: 0, copied24h: 0 };
}
