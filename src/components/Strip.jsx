import { useMemo } from "react";
import { Avatar, Counter, Reveal } from "./ui";
import { makeToken } from "../lib/mock";
import { fmtUsd, rand } from "../lib/format";

export function Ticker() {
  const items = useMemo(() => Array.from({ length: 16 }, () => ({ ...makeToken(Math.random() < 0.5 ? "soon" : "grad"), ch: rand(-35, 260) })), []);
  const row = items.map((tk, i) => (
    <span className="tick" key={i}>
      <Avatar hue={tk.hue} emoji={tk.emoji} />
      <b>${tk.sym}</b>
      <span className="muted">{fmtUsd(tk.mcap)}</span>
      <span className={tk.ch >= 0 ? "up" : "down"}>{tk.ch >= 0 ? "▲" : "▼"} {Math.abs(tk.ch).toFixed(1)}%</span>
    </span>
  ));
  return (
    <div className="ticker" aria-label="Simulated token ticker">
      <div className="ticker__track">{row}{row}</div>
    </div>
  );
}

const STATS = [
  { to: 1, label: "screen from idea to live token" },
  { pre: "~", to: 400, unit: "ms", label: "Solana slot time the feed tracks" },
  { to: 85, unit: "SOL", label: "raised on the curve before graduation" },
  { to: 100, unit: "%", label: "of supply starts on the public curve" },
];

export function Stats() {
  return (
    <section className="stats" id="stats">
      <div className="container">
        <div className="stats__grid">
          {STATS.map((s, i) => (
            <Reveal className="stat" delay={i * 0.07} key={i}>
              <span className="stat__num">{s.pre}<Counter to={s.to} />{s.unit && <small>{s.unit}</small>}</span>
              <span className="stat__label">{s.label}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const WALLETS = ["Phantom", "Solflare", "Backpack", "Glow", "Ledger", "Any Wallet Standard app"];

export function Rails() {
  return (
    <section className="rails">
      <div className="container rails__inner">
        <Reveal as="p" className="rails__label mono">CONNECT WITH THE WALLET YOU ALREADY USE</Reveal>
        <Reveal className="rails__list" delay={0.08}>
          {WALLETS.map((w) => <span key={w} className="rails__item">{w}</span>)}
        </Reveal>
      </div>
    </section>
  );
}
