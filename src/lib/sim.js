// Paper-trading simulation for the demo desks. Generated in the browser; never touches Polymarket.
import { useEffect, useRef, useState } from "react";

const MARKETS = ["BTC Up/Down 15m", "ETH Up/Down 15m", "Fed December decision", "Lakers vs Celtics", "SOL Up/Down 1h", "Team Spirit vs NAVI", "BTC above $120k Friday"];
const WALLETS = ["0x2ecb…ecb8", "0xad53…ef24", "0x2c33…0563", "0x91ce…0b7d"];
const pick = (a) => a[(Math.random() * a.length) | 0];
const r = (a, b) => a + Math.random() * (b - a);
const ts = () => new Date().toTimeString().slice(0, 8);
let uid = 0;

function arbEvent() {
  const market = pick(MARKETS);
  const yes = +r(0.25, 0.7).toFixed(2);
  const roll = Math.random();
  if (roll < 0.42) return { id: ++uid, t: ts(), kind: "skip", market, edge: r(0.2, 1.8), pnl: 0 };
  if (roll < 0.5) return { id: ++uid, t: ts(), kind: "block", market, pnl: 0 };
  if (roll < 0.58) return { id: ++uid, t: ts(), kind: "hedge", market, pnl: -+r(0.2, 1.6).toFixed(2) };
  const no = +(1 - yes - r(0.02, 0.05)).toFixed(2);
  const sum = +(yes + no).toFixed(2);
  const shares = Math.round(r(40, 240));
  return { id: ++uid, t: ts(), kind: "fill", market, yes, no, sum, shares, pnl: +(shares * (1 - sum)).toFixed(2) };
}

function copyEvent() {
  const wallet = pick(WALLETS);
  const market = pick(MARKETS);
  const side = Math.random() < 0.6 ? "YES" : "NO";
  const price = +r(0.15, 0.85).toFixed(2);
  const roll = Math.random();
  if (roll < 0.45) return { id: ++uid, t: ts(), kind: "open", wallet, market, side, price, size: Math.round(r(10, 60)), pnl: 0 };
  if (roll < 0.53) return { id: ++uid, t: ts(), kind: "block", wallet, market, side, price, size: Math.round(r(120, 400)), pnl: 0 };
  return { id: ++uid, t: ts(), kind: "close", wallet, market, side, price, pnl: +(Math.random() < 0.6 ? r(0.8, 12) : -r(0.5, 8)).toFixed(2) };
}

const PROCS = { arb: ["book-feed", "pricer", "maker", "risk-guard", "ledger"], copy: ["wallet-watch", "mirror", "sizer", "risk-guard", "ledger"] };

// Apply one simulated event to the running totals
function step(p, e, keep) {
  const settled = e.pnl !== 0;
  const pnl = +(p.pnl + e.pnl).toFixed(2);
  return {
    ...p,
    events: [e, ...p.events].slice(0, keep),
    pnl,
    trades: p.trades + (e.kind === "fill" || e.kind === "open" || e.kind === "close" ? 1 : 0),
    closed: p.closed + (settled ? 1 : 0),
    wins: p.wins + (e.pnl > 0 ? 1 : 0),
    series: settled ? [...p.series, pnl].slice(-60) : p.series,
  };
}

// Start state. `warm` replays that many simulated events first, so a desk opens mid-session
// instead of empty. Same generator as the live ticks: nothing is picked or filtered.
function initial(bot, warm, interval, keep) {
  const now = Date.now();
  let s = {
    events: [], pnl: 0, trades: 0, wins: 0, closed: 0, series: [0], started: now - warm * interval,
    health: PROCS[bot].map((p) => ({ name: p, pid: 18000 + ((Math.random() * 900) | 0), ping: Math.round(r(4, 46)) })),
  };
  for (let i = warm; i > 0; i--) {
    const e = bot === "arb" ? arbEvent() : copyEvent();
    e.t = new Date(now - i * interval).toTimeString().slice(0, 8);
    s = step(s, e, keep);
  }
  return s;
}

export function useSim(bot = "arb", { running = true, interval = 1100, keep = 40, warm = 0 } = {}) {
  const [s, set] = useState(() => initial(bot, warm, interval, keep));
  const timer = useRef();
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const e = bot === "arb" ? arbEvent() : copyEvent();
      set((p) => ({ ...step(p, e, keep), health: p.health.map((h) => ({ ...h, ping: Math.round(r(4, 46)) })) }));
      timer.current = setTimeout(tick, interval * r(0.6, 1.4));
    };
    timer.current = setTimeout(tick, 300);
    return () => clearTimeout(timer.current);
  }, [bot, running, interval, keep]);
  const reset = () => set((p) => ({ ...p, events: [], pnl: 0, trades: 0, wins: 0, closed: 0, series: [0], started: Date.now() }));
  return { ...s, reset };
}

export const sparkPath = (series, w = 300, h = 80) => {
  const min = Math.min(0, ...series), max = Math.max(1, ...series);
  return series.map((v, i) => `${i ? "L" : "M"}${((i / Math.max(1, series.length - 1)) * w).toFixed(1)} ${(h - ((v - min) / (max - min || 1)) * (h - 6) - 3).toFixed(1)}`).join(" ");
};

export const uptime = (since) => {
  const s = Math.floor((Date.now() - since) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
