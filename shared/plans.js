// Plans, prices and entitlements. Shared by the server (source of truth for checkout) and the UI.
// PLACEHOLDER PRICES (USD): set the real ones before launch.

export const TRIAL_HOURS = 24;
export const TRIAL_MS = TRIAL_HOURS * 3600_000;

// Free tier copies this many wallets; trial and paid copy plans get COPY_LIMIT_FULL.
export const COPY_LIMIT_FREE = 1;
export const COPY_LIMIT_FULL = 10;

export const PLANS = {
  free: { id: "free", price: 0, days: 0, bots: [] },
  copy: { id: "copy", price: 39, days: 30, bots: ["copy"] },
  arb: { id: "arb", price: 49, days: 30, bots: ["arbitrage"] },
  bundle: { id: "bundle", price: 79, was: 88, days: 30, bots: ["arbitrage", "copy"], popular: true },
};

export const PLAN_ORDER = ["free", "copy", "arb", "bundle"];
export const PAID_PLANS = ["copy", "arb", "bundle"];

/**
 * What a user can do right now.
 * @param {{ trialStartedAt?: number|null }} user
 * @param {{ plan: string, expiresAt: number }|null} sub
 */
export function entitlements(user, sub, now = Date.now()) {
  const trialEndsAt = user.trialStartedAt ? user.trialStartedAt + TRIAL_MS : null;
  const trialActive = !!trialEndsAt && trialEndsAt > now;
  const planActive = !!sub && sub.expiresAt > now && !!PLANS[sub.plan];
  const bots = planActive ? PLANS[sub.plan].bots : [];
  return {
    tier: trialActive ? "trial" : planActive ? sub.plan : "free",
    trial: { used: !!user.trialStartedAt, active: trialActive, endsAt: trialEndsAt },
    plan: planActive ? { id: sub.plan, expiresAt: sub.expiresAt } : null,
    arbitrage: trialActive || bots.includes("arbitrage"),
    copyLimit: trialActive || bots.includes("copy") ? COPY_LIMIT_FULL : COPY_LIMIT_FREE,
  };
}
