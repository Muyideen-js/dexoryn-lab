// Read-only Polymarket data for the free tools and dashboards (public APIs, cached).
const GAMMA = "https://gamma-api.polymarket.com";
const DATA = "https://data-api.polymarket.com/v2";

const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  try {
    const value = await fn();
    cache.set(key, { value, until: Date.now() + ttlMs });
    return value;
  } catch (e) {
    if (hit) return hit.value; // serve stale data if Polymarket is briefly unavailable
    throw e;
  }
}
setInterval(() => { const now = Date.now(); for (const [k, v] of cache) if (v.until < now - 600_000) cache.delete(k); }, 300_000).unref();

async function get(url) {
  // Polymarket serves large /events pages gzip-only
  const r = await fetch(url, { headers: { accept: "application/json", "accept-encoding": "gzip" }, signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  return r.json();
}

const num = (v) => (v == null || v === "" ? null : Number(v));

const CATS = [
  ["crypto", /\b(bitcoin|btc|ethereum|eth|solana|sol|xrp|doge|crypto|up or down|bnb|token|fdv|airdrop)\b/i],
  ["sports", /\b(vs\.?|nba|nfl|nhl|mlb|atp|wta|dota|cs2|counter-strike|league of legends|lol|ufc|f1|premier league|champions league|la liga|serie a|game \d|match|fc)\b/i],
  ["politics", /\b(election|president|trump|biden|senate|house|governor|minister|parliament|vote|primary|democrat|republican|nominee)\b/i],
  ["economy", /\b(fed|interest rate|rates|cpi|inflation|gdp|recession|unemployment|jobs report|tariff|s&p|nasdaq|stock)\b/i],
];
export const category = (text) => (CATS.find(([, re]) => re.test(text)) || ["other"])[0];

/** Binary markets with a live book. pairEdge = the locked edge if you bid both sides and both fill. */
export function markets() {
  return cached("markets", 30_000, async () => {
    const rows = await get(`${GAMMA}/markets?active=true&closed=false&limit=300&order=volume24hr&ascending=false`);
    return rows
      .filter((m) => m.enableOrderBook && m.acceptingOrders !== false && num(m.bestBid) > 0 && num(m.bestAsk) > 0 && num(m.bestAsk) < 1)
      .map((m) => {
        const bid = num(m.bestBid), ask = num(m.bestAsk);
        const spread = Math.max(0, +(ask - bid).toFixed(4));
        // Bid YES at `bid` and NO at `1 - ask`: the pair costs 1 - spread and always pays $1.
        const pairCost = +(1 - spread).toFixed(4);
        const ev = (m.events && m.events[0]) || {};
        return {
          id: m.id,
          question: m.question,
          slug: m.slug,
          url: `https://polymarket.com/event/${ev.slug || m.slug}`,
          icon: m.icon || m.image || null,
          category: category(`${m.question} ${ev.title || ""}`),
          bid, ask, spread, pairCost,
          pairEdge: pairCost > 0 ? +((spread / pairCost) * 100).toFixed(2) : 0,
          volume24h: num(m.volume24hr) || 0,
          liquidity: num(m.liquidityNum ?? m.liquidity) || 0,
          endDate: m.endDate || null,
          change24h: num(m.oneDayPriceChange) || 0,
        };
      });
  });
}

/** Mutually exclusive (neg-risk) events: if the YES asks of every outcome sum below $1, buying all locks the gap. */
export function eventArbs() {
  return cached("events", 30_000, async () => {
    const rows = await get(`${GAMMA}/events?active=true&closed=false&limit=150&order=volume24hr&ascending=false`);
    const out = [];
    for (const e of rows) {
      if (!e.negRisk) continue;
      const ms = (e.markets || []).filter((m) => m.active && !m.closed && m.enableOrderBook && m.acceptingOrders !== false);
      if (ms.length < 2 || ms.some((m) => !(num(m.bestAsk) > 0))) continue;
      const sumAsk = ms.reduce((a, m) => a + num(m.bestAsk), 0);
      const sumBid = ms.reduce((a, m) => a + (num(m.bestBid) || 0), 0);
      // "Augmented" events can add outcomes later and carry an untradable "Other" outcome,
      // so buying every listed YES is NOT a guaranteed $1. Only complete sets are real arbitrage.
      const complete = !e.negRiskAugmented && ms.length === (e.markets || []).length;
      out.push({
        id: e.id,
        title: e.title,
        url: `https://polymarket.com/event/${e.slug}`,
        icon: e.icon || e.image || null,
        category: category(e.title),
        outcomes: ms.length,
        complete,
        sumAsk: +sumAsk.toFixed(4),
        sumBid: +sumBid.toFixed(4),
        gap: +((1 - sumAsk) * 100).toFixed(2), // > 0 means buying every YES costs less than $1
        volume24h: num(e.volume24hr) || 0,
      });
    }
    // complete sets first (those are the only real arbitrage), then by gap
    return out.sort((a, b) => (b.complete - a.complete) || (b.gap - a.gap));
  });
}

/** Large trades across Polymarket ("whales"). */
export function whales(min = 1000) {
  const m = [500, 1000, 5000, 10000, 50000].includes(+min) ? +min : 1000;
  return cached(`whales:${m}`, 15_000, async () => {
    const { data = [] } = await get(`${DATA}/trades?limit=60&filterType=CASH&filterAmount=${m}`);
    return data.map((t) => ({
      wallet: t.proxy_wallet,
      // some accounts have no real name, just "0x…-timestamp": fall back to the pseudonym / short address
      name: (t.name && !/^0x[0-9a-f]{40}/i.test(t.name) ? t.name : t.pseudonym) || null,
      side: t.side,
      outcome: t.outcome,
      price: num(t.price),
      size: num(t.size),
      usdc: +(num(t.size) * num(t.price)).toFixed(2),
      title: t.title,
      icon: t.icon || null,
      url: `https://polymarket.com/event/${t.event_slug || t.slug}`,
      ts: num(t.timestamp) * 1000,
      tx: t.transaction_hash,
    }));
  });
}

/** Top wallets by PnL. period: day | week | month | all */
export function leaderboard(period = "week", limit = 25) {
  const p = ["day", "week", "month", "all"].includes(period) ? period : "week";
  const n = Math.min(50, Math.max(5, +limit || 25));
  return cached(`lb:${p}:${n}`, 120_000, async () => {
    const { data = [] } = await get(`${DATA}/leaderboard?limit=${n}&timePeriod=${p}&orderBy=PNL`);
    return data.map((r) => ({
      rank: r.rank,
      wallet: r.user_id,
      name: r.user_name && !/^0x[0-9a-f]{40}/i.test(r.user_name) ? r.user_name : null,
      pnl: num(r.pnl) || 0,
      volume: num(r.volume) || 0,
      verified: !!r.verified,
    }));
  });
}

/** Public snapshot of one wallet: value, open positions, recent activity. */
export function wallet(address) {
  const a = String(address).toLowerCase();
  return cached(`w:${a}`, 30_000, async () => {
    const [value, positions, activity] = await Promise.all([
      get(`${DATA}/value?user=${a}`).catch(() => ({ data: {} })),
      get(`${DATA}/positions?user=${a}&limit=50`).catch(() => ({ data: [] })),
      get(`${DATA}/activity?user=${a}&limit=15`).catch(() => ({ data: [] })),
    ]);
    const pos = (positions.data || [])
      .map((p) => ({
        title: p.title || p.slug || p.condition_id,
        outcome: p.outcome ?? (p.outcome_index === 0 ? "Yes" : p.outcome_index === 1 ? "No" : null),
        size: num(p.current_size ?? p.size),
        avgPrice: num(p.avg_price),
        price: num(p.current_price),
        value: num(p.current_value) || 0,
        pnl: num(p.total_pnl ?? p.cash_pnl) || 0,
        pnlPct: num(p.percent_pnl) || 0,
        status: p.status || null,
        url: p.event_slug || p.slug ? `https://polymarket.com/event/${p.event_slug || p.slug}` : null,
      }))
      .filter((p) => p.value > 0.5)
      .sort((x, y) => y.value - x.value)
      .slice(0, 20);
    return {
      address: a,
      value: num(value.data && value.data.value) || 0,
      positions: pos,
      openPnl: +pos.reduce((s, p) => s + p.pnl, 0).toFixed(2),
      activity: (activity.data || []).map((x) => ({
        type: x.type, side: x.side, title: x.title, usdc: num(x.usdc_size) || 0, price: num(x.price),
        ts: num(x.timestamp) * 1000, url: x.slug ? `https://polymarket.com/event/${x.event_slug || x.slug}` : null,
      })),
    };
  });
}
