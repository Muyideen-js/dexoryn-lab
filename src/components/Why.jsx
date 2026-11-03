import { useEffect, useRef, useState } from "react";
import { Reveal, SectionHead } from "./ui";
import { clamp } from "../lib/format";

const ROWS = [
  ["Time to launch", "One screen", "Five tabs and a prayer"],
  ["Dev buy shown before you sign", true, false],
  ["Bundle check at launch", true, "Manual, after the fact"],
  ["Exit rules while you sleep", true, false],
  ["Graduation alerts", true, "Refresh and hope"],
  ["Launch post drafts", true, false],
  ["Keys stay in your wallet", true, true],
];

const Cell = ({ v, lab }) =>
  v === true ? <span className={`yes ${lab ? "yes--lab" : ""}`}>✓</span>
    : v === false ? <span className="no">✕</span>
      : <span className={lab ? "" : "muted"}>{v}</span>;

export function Compare() {
  return (
    <section className="section">
      <div className="container">
        <SectionHead num="06" label="Compare" title="The lab vs." accent="doing it by hand." />
        <Reveal className="compare panel">
          <div className="compare__row compare__row--head">
            <span />
            <span className="compare__lab"><span className="logo__word">DEXORYN<span className="logo__lab">lab</span></span></span>
            <span className="mono muted">BY HAND</span>
          </div>
          {ROWS.map(([label, a, b]) => (
            <div className="compare__row" key={label}>
              <span>{label}</span>
              <span className="compare__lab"><Cell v={a} lab /></span>
              <span><Cell v={b} /></span>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

const STEPS = [
  ["Connect", "Bring any Solana wallet. Your keys never leave it."],
  ["Forge", "Name, ticker, art, dev buy. One screen, one signature."],
  ["Ride the curve", "Buyers push price up the public curve. Everyone sees the same math."],
  ["Graduate", "At the target, liquidity migrates to a real pool. Your exit rules keep running."],
];

export function Steps() {
  const ref = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    const update = () => {
      const r = ref.current.getBoundingClientRect();
      setP(clamp((innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.25), 0, 1));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => { removeEventListener("scroll", update); removeEventListener("resize", update); };
  }, []);

  return (
    <section className="section">
      <div className="container">
        <SectionHead num="07" label="How it works" title="Four steps." accent="Then touch grass." />
        <ol className="steps" ref={ref}>
          <li className="steps__line" aria-hidden="true"><span style={{ "--p": p }} /></li>
          {STEPS.map(([t, d], i) => (
            <Reveal as="li" className={`step ${p >= i / (STEPS.length - 1) - 0.02 ? "is-lit" : ""}`} delay={i * 0.08} key={t}>
              <span className="step__num mono">{String(i + 1).padStart(2, "0")}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

const SAFETY = [
  ["🔐", "Non‑custodial", "The lab never holds your keys or your coins. Everything signs in your own wallet."],
  ["🧾", "Plain‑word previews", "Every transaction is described in one sentence before you approve it."],
  ["🧯", "Capped rules", "Each exit rule has a hard spend limit. A bad rule can't drain a wallet."],
  ["🔍", "Open math", "Curve math, fees and graduation targets are public and shown on every coin."],
];

export function Security() {
  return (
    <section className="section">
      <div className="container">
        <SectionHead num="08" label="Safety" title="Your keys." accent="Your coins. Always."
          sub="Memecoins are wild enough. The tooling shouldn't be." />
        <div className="safety">
          {SAFETY.map(([icon, t, d], i) => (
            <Reveal className="safety__item" delay={i * 0.06} key={t}>
              <span className="safety__icon">{icon}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
