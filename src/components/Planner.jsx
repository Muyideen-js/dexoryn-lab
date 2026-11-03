import { useState } from "react";
import { Reveal, SectionHead } from "./ui";

const DEFAULT_RUNGS = [
  { m: 2, p: 25 },
  { m: 5, p: 25 },
  { m: 10, p: 25 },
];

const fmtK = (k) => (k >= 1000 ? `$${(k / 1000).toFixed(k >= 10000 ? 0 : 1)}M` : `$${k.toFixed(0)}K`);

export default function Planner() {
  const [size, setSize] = useState(2);
  const [entry, setEntry] = useState(8); // entry mcap in $K
  const [rungs, setRungs] = useState(DEFAULT_RUNGS);
  const [moon, setMoon] = useState(25);

  const sold = rungs.reduce((a, r) => a + r.p, 0);
  const over = sold > 100;
  const bagPct = Math.max(0, 100 - sold);
  const locked = rungs.reduce((a, r) => a + (size * r.p * r.m) / 100, 0);
  const bagValue = (size * bagPct * moon) / 100;
  const total = locked + bagValue;
  const maxBar = Math.max(...rungs.map((r) => (size * r.p * r.m) / 100), bagValue, 0.0001);

  const setRung = (i, key, v) => setRungs(rungs.map((r, j) => (j === i ? { ...r, [key]: v } : r)));

  return (
    <section className="section" id="planner">
      <div className="container">
        <SectionHead num="05" label="Exit Planner" title="Plan the exit" accent="before the entry."
          sub="Set your position, pick your take‑profit rungs and see what the ladder locks in. The same rules run on chain once the app is live." />

        <Reveal className="planner panel">
          <div className="planner__inputs">
            <div className="field">
              <div className="field__labelrow"><span className="field__label">Position</span><span className="mono field__value"><b>{size.toFixed(1)}</b> SOL</span></div>
              <input type="range" className="range" min="0.1" max="10" step="0.1" value={size} style={{ "--p": `${(size / 10) * 100}%` }} onChange={(e) => setSize(+e.target.value)} aria-label="Position size" />
            </div>
            <div className="field">
              <div className="field__labelrow"><span className="field__label">Entry mcap</span><span className="mono field__value"><b>{fmtK(entry)}</b></span></div>
              <input type="range" className="range" min="5" max="500" step="1" value={entry} style={{ "--p": `${(entry / 500) * 100}%` }} onChange={(e) => setEntry(+e.target.value)} aria-label="Entry market cap" />
            </div>

            <div className="rungs">
              <div className="rungs__head mono"><span>RUNG</span><span>AT</span><span>SELL</span><span>TARGET MCAP</span></div>
              {rungs.map((r, i) => (
                <div className="rungs__row" key={i}>
                  <span className="mono rungs__n">{String(i + 1).padStart(2, "0")}</span>
                  <label className="stepper">
                    <input type="number" min="1.1" max="1000" step="0.5" value={r.m} onChange={(e) => setRung(i, "m", Math.max(1.1, +e.target.value || 1.1))} aria-label={`Rung ${i + 1} multiple`} />
                    <span>×</span>
                  </label>
                  <label className="stepper">
                    <input type="number" min="0" max="100" step="5" value={r.p} onChange={(e) => setRung(i, "p", Math.min(100, Math.max(0, +e.target.value || 0)))} aria-label={`Rung ${i + 1} percent`} />
                    <span>%</span>
                  </label>
                  <span className="mono muted">{fmtK(entry * r.m)}</span>
                </div>
              ))}
              <div className="rungs__row rungs__row--moon">
                <span className="mono rungs__n">🌙</span>
                <label className="stepper">
                  <input type="number" min="1" max="1000" step="5" value={moon} onChange={(e) => setMoon(Math.max(1, +e.target.value || 1))} aria-label="Moon bag target multiple" />
                  <span>×</span>
                </label>
                <span className="mono">{bagPct}%</span>
                <span className="mono muted">{fmtK(entry * moon)}</span>
              </div>
            </div>
            {over && <p className="planner__warn">Rungs sell {sold}% in total. Keep it at 100% or less.</p>}
          </div>

          <div className="planner__out">
            <span className="mono planner__label">IF EVERY RUNG FILLS</span>
            <div className="planner__total mono">{over ? "0.00" : total.toFixed(2)}<small>SOL</small></div>
            <div className="planner__mult mono">{over ? "Fix the ladder" : `${(total / size).toFixed(2)}× on ${size.toFixed(1)} SOL`}</div>

            <div className="bars">
              {rungs.map((r, i) => {
                const v = (size * r.p * r.m) / 100;
                return (
                  <div className="bars__row" key={i}>
                    <span className="mono">{r.m}×</span>
                    <div className="bars__track"><i style={{ width: `${(v / maxBar) * 100}%` }} /></div>
                    <b className="mono">{v.toFixed(2)}</b>
                  </div>
                );
              })}
              <div className="bars__row bars__row--moon">
                <span className="mono">🌙</span>
                <div className="bars__track"><i style={{ width: `${(bagValue / maxBar) * 100}%` }} /></div>
                <b className="mono">{bagValue.toFixed(2)}</b>
              </div>
            </div>

            <dl className="planner__split">
              <div><dt>Locked by rungs</dt><dd className="mono">{locked.toFixed(2)} SOL</dd></div>
              <div><dt>Moon bag at {moon}×</dt><dd className="mono">{bagValue.toFixed(2)} SOL</dd></div>
            </dl>
            <p className="planner__note">Ignores slippage and fees. Targets are market caps, not promises.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
