import { useRef, useState } from "react";
import { Reveal, SectionHead } from "./ui";
import { CURVE, mcapAt, tokensFor } from "../lib/curve";
import { fmtCompact } from "../lib/format";
import { burst, toast } from "../lib/fx";

const MASCOTS = ["👺", "🐸", "🐶", "🐱", "🦐", "🍄", "👽", "🦆", "🐙", "🦖"];
const HUES = [84, 150, 190, 255, 300, 340, 22, 45];

export default function Forge() {
  const [name, setName] = useState("Gooblin Cartel");
  const [ticker, setTicker] = useState("GOOB");
  const [lore, setLore] = useState("A small green goblin who only buys the dip.");
  const [emoji, setEmoji] = useState("👺");
  const [hue, setHue] = useState(84);
  const [buy, setBuy] = useState(1.5);
  const [opts, setOpts] = useState({ guard: true, exit: true, post: false });
  const [phase, setPhase] = useState("READY");
  const [pop, setPop] = useState(0);
  const btnRef = useRef(null);

  const tick = ticker || "TICKER";
  const toks = tokensFor(buy);
  const pct = (toks / CURVE.supply) * 100;
  const prog = (buy / CURVE.gradRaise) * 100;

  const deploy = () => {
    if (phase === "SIGNING") return;
    setPhase("SIGNING");
    setTimeout(() => {
      setPhase("PREVIEW");
      burst(btnRef.current);
      toast(`🧪 $${tick} looks ready. Connect a wallet in the app to launch it for real.`);
    }, 1100);
  };

  return (
    <section className="section" id="forge">
      <div className="container">
        <SectionHead num="01" label="The Forge" title="Name it. Draw it." accent="Ship it."
          sub="Type a name and ticker, pick a vibe, set your dev buy. The preview runs real constant‑product curve math, so you see exactly what your first buy gets you." />

        <div className="forge">
          <Reveal as="form" className="forge__form panel" onSubmit={(e) => e.preventDefault()} autoComplete="off">
            <div className="field-row">
              <label className="field">
                <span className="field__label">Name</span>
                <input type="text" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="field">
                <span className="field__label">Ticker</span>
                <div className="field__prefix"><span>$</span>
                  <input type="text" maxLength={8} value={ticker} onChange={(e) => setTicker(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
                </div>
              </label>
            </div>

            <label className="field">
              <span className="field__label">Lore <em>(one line)</em></span>
              <input type="text" maxLength={80} value={lore} onChange={(e) => setLore(e.target.value)} />
            </label>

            <div className="field">
              <span className="field__label">Mascot</span>
              <div className="emoji-pick" role="radiogroup" aria-label="Mascot">
                {MASCOTS.map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={m === emoji} aria-label={`Mascot ${m}`}
                    onClick={() => { setEmoji(m); setPop((p) => p + 1); }}>{m}</button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field__label">Vibe</span>
              <div className="swatches" role="radiogroup" aria-label="Color vibe">
                {HUES.map((h) => (
                  <button key={h} type="button" role="radio" aria-checked={h === hue} aria-label={`Hue ${h}`} style={{ "--h": h }} onClick={() => setHue(h)} />
                ))}
              </div>
            </div>

            <div className="field">
              <div className="field__labelrow">
                <span className="field__label">Dev buy</span>
                <span className="mono field__value"><b>{buy.toFixed(2)}</b> SOL</span>
              </div>
              <input type="range" className="range" min="0" max="20" step="0.05" value={buy}
                style={{ "--p": `${(buy / 20) * 100}%` }} onChange={(e) => setBuy(+e.target.value)} aria-label="Dev buy in SOL" />
              <div className="range__scale mono"><span>0</span><span>5</span><span>10</span><span>15</span><span>20 SOL</span></div>
            </div>

            <div className="toggles">
              {[["guard", "Bundle guard"], ["exit", "Auto‑exit ladder"], ["post", "Auto‑post to X"]].map(([k, label]) => (
                <label className="toggle" key={k}>
                  <input type="checkbox" checked={opts[k]} onChange={(e) => setOpts({ ...opts, [k]: e.target.checked })} />
                  <span className="toggle__ui" /><span>{label}</span>
                </label>
              ))}
            </div>
          </Reveal>

          <Reveal className="forge__preview" delay={0.1}>
            <div className="token-card tilt" data-tilt="7" style={{ "--h": hue }}>
              <div className="token-card__shine" />
              <div className="token-card__top">
                <div className="token-card__avatar" key={pop}>{emoji}</div>
                <div>
                  <div className="token-card__name">{name.trim() || "Unnamed coin"}</div>
                  <div className="mono token-card__ticker">${tick}</div>
                </div>
                <span className="tag tag--lime token-card__status">{phase}</span>
              </div>
              <p className="token-card__lore">{lore.trim() || "No lore yet. Every legend starts somewhere."}</p>

              <div className="token-card__curvehead mono"><span>BONDING CURVE</span><span>{prog.toFixed(1)}%</span></div>
              <div className="bar"><div className="bar__fill" style={{ width: `${Math.max(prog, 0.6)}%` }} /></div>

              <dl className="token-card__stats">
                <div><dt>You receive</dt><dd className="mono">{buy > 0 ? fmtCompact(toks, 2) : "0"}</dd></div>
                <div><dt>Of supply</dt><dd className="mono">{pct.toFixed(2)}%</dd></div>
                <div><dt>Start mcap</dt><dd className="mono">{mcapAt(0).toFixed(1)} SOL</dd></div>
                <div><dt>After your buy</dt><dd className="mono">{mcapAt(buy).toFixed(1)} SOL</dd></div>
              </dl>

              <div className="token-card__chips">
                {opts.guard && <span className="tag tag--lime">BUNDLE GUARD</span>}
                {opts.exit && <span className="tag">EXIT 2× · 5× · 10×</span>}
                {opts.post && <span className="tag tag--violet">AUTO‑POST</span>}
                {pct > 5 && <span className="tag tag--sim">DEV HOLDS {pct.toFixed(1)}%</span>}
              </div>

              <button type="button" ref={btnRef} className="btn btn--primary btn--block magnetic" onClick={deploy} disabled={phase === "SIGNING"}>
                <span>{phase === "SIGNING" ? "Simulating…" : `Deploy $${tick}`}</span>
              </button>
              <p className="token-card__note mono">Preview only. Nothing is signed or sent.</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
