import { useMemo } from "react";
import { Reveal, SectionHead } from "./ui";
import { fakeWallet } from "../lib/mock";
import { rand } from "../lib/format";

export function Token() {
  return (
    <section className="section" id="token">
      <div className="container">
        <Reveal className="token panel">
          <div className="token__orb" aria-hidden="true">
            <div className="orb"><span>$DXR</span></div>
            <div className="orbit orbit--1"><i>🔥</i></div>
            <div className="orbit orbit--2"><i>⚗️</i></div>
            <div className="orbit orbit--3"><i>🎓</i></div>
          </div>
          <div className="token__copy">
            <span className="eyebrow"><span className="mono">09</span> The token</span>
            <h2>$DXR <span className="serif">fuels the lab.</span></h2>
            <p>Lab fees flow back to $DXR. More launches, more fees, more buybacks. The contract address will be posted here and on our official X. Nowhere else.</p>

            <div className="token__facts">
              <div><span className="mono">1B</span>supply</div>
              <div><span className="mono">100%</span>fair launch</div>
              <div><span className="mono">0%</span>team tokens</div>
            </div>

            <div className="ca">
              <span className="ca__label mono">CA</span>
              <code className="ca__value">TBA · not deployed yet</code>
              <button className="ca__copy" type="button" disabled aria-label="Copy contract address">
                <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M3 10V4a1 1 0 0 1 1-1h6" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
              </button>
            </div>
            <p className="token__warn"><span>⚠</span> Anyone posting a $DXR address before this box fills is not us.</p>

            <div className="flywheel mono">
              <span>Launch</span><i>→</i><span>Fees</span><i>→</i><span>Buyback</span><i>→</i><span>Burn</span><i>↺</i>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Leaderboard() {
  const rows = useMemo(() => Array.from({ length: 6 }, () => {
    const launched = Math.round(rand(3, 40));
    return { w: fakeWallet(), launched, grads: Math.round(launched * rand(0.05, 0.4)), best: rand(80, 4200), clean: rand(70, 100) };
  }).sort((a, b) => b.grads - a.grads), []);

  return (
    <section className="section">
      <div className="container">
        <SectionHead row num="10" label="Leaderboard" title="Devs who" accent="ship clean.">
          <Reveal as="p" className="lead__aside">Ranked by coins that graduated with a clean bundle check. Rugs drop you off the board.</Reveal>
        </SectionHead>
        <Reveal className="lead panel">
          <div className="lead__head mono"><span>#</span><span>Dev wallet</span><span>Launched</span><span>Graduated</span><span>Best mcap</span><span>Clean rate</span></div>
          {rows.map((r, i) => (
            <div className={`lead__row ${i < 3 ? "is-top" : ""}`} key={r.w}>
              <span className="lead__rank mono">{i + 1}</span>
              <span className="mono lead__wallet"><i style={{ "--h": (i * 57) % 360 }} />{r.w}</span>
              <span className="mono">{r.launched}</span>
              <span className="mono strong">{r.grads}</span>
              <span className="mono">${r.best.toFixed(0)}K</span>
              <span className="lead__clean"><span className="mini-bar"><i style={{ width: `${r.clean}%` }} /></span><span className="mono">{r.clean.toFixed(0)}%</span></span>
            </div>
          ))}
          <div className="radar__foot mono"><span className="tag tag--sim">SIMULATED DATA</span><span>Season 1 starts with mainnet</span></div>
        </Reveal>
      </div>
    </section>
  );
}

const PHASES = [
  { tag: "PHASE 0 · DONE", cls: "phase--done", t: "Blueprint", items: ["Curve simulator", "Forge UI", "Brand & site"] },
  { tag: "PHASE 1 · NOW", cls: "phase--now", t: "Devnet lab", items: ["Wallet connect", "Live radar feed", "Bundle guard beta"] },
  { tag: "PHASE 2", t: "Mainnet", items: ["$DXR launch", "One‑click deploy", "Exit ladders"] },
  { tag: "PHASE 3", t: "Flywheel", items: ["Fee buybacks", "Dev leaderboard", "Mobile app"] },
];

export function Roadmap() {
  return (
    <section className="section">
      <div className="container">
        <SectionHead num="11" label="Roadmap" title="Where the lab" accent="goes next." />
        <div className="roadmap">
          {PHASES.map((ph, i) => (
            <Reveal className={`phase ${ph.cls || ""}`} delay={i * 0.06} key={ph.t}>
              <span className="mono phase__tag">{ph.cls === "phase--now" && <span className="dot dot--lime" />}{ph.tag}</span>
              <h3>{ph.t}</h3>
              <ul>{ph.items.map((it) => <li key={it}>{it}</li>)}</ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
