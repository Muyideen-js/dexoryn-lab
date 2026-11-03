import { Avatar, Reveal, SectionHead } from "./ui";

const NODES = [
  [20, 20.8], [16.7, 76.7], [80, 18.3], [85, 79.2],
];
const BAD = [[68.3, 50], [83.3, 41.7], [82.7, 61.7]];

export default function Kit() {
  return (
    <section className="section">
      <div className="container">
        <SectionHead num="04" label="The Kit" title="Everything a dev needs." accent="Nothing a rugger wants." />

        <div className="bento">
          <Reveal as="article" className="card card--wide tilt" data-tilt="3">
            <div className="card__glow" />
            <span className="tag tag--lime">ANTI‑SNIPE</span>
            <h3>Bundle guard</h3>
            <p>Flags clustered wallets that buy in the same slot as launch, so you and your holders see a clean chart or a clear warning.</p>
            <div className="viz" aria-hidden="true">
              <div className="bundle">
                <svg viewBox="0 0 300 120" preserveAspectRatio="none">
                  <path d="M150 60 60 25M150 60 50 92M150 60 240 22M150 60 255 95" className="ln" />
                  <path d="M150 60 205 60M205 60 250 50M205 60 248 74" className="ln bad" />
                </svg>
                <span className="node node--core" style={{ left: "50%", top: "50%" }} />
                {NODES.map(([l, t], i) => <span key={i} className="node" style={{ left: `${l}%`, top: `${t}%` }} />)}
                {BAD.map(([l, t], i) => <span key={i} className="node bad" style={{ left: `${l}%`, top: `${t}%` }} />)}
                <span className="bundle__label mono">3 wallets · same slot</span>
              </div>
            </div>
          </Reveal>

          <Reveal as="article" className="card tilt" data-tilt="3" delay={0.06}>
            <div className="card__glow" />
            <span className="tag">RULES</span>
            <h3>Auto‑exit ladder</h3>
            <p>Sell 25% at 2×, 25% at 5×, keep a moon bag. Runs while you sleep.</p>
            <div className="viz ladder" aria-hidden="true">
              {[["2×", 28], ["5×", 52], ["10×", 76]].map(([m, w]) => <div key={m} className="rung" style={{ "--w": `${w}%` }}><span className="mono">{m}</span></div>)}
              <div className="rung rung--moon" style={{ "--w": "100%" }}><span className="mono">🌙 bag</span></div>
            </div>
          </Reveal>

          <Reveal as="article" className="card tilt" data-tilt="3">
            <div className="card__glow" />
            <span className="tag">ALERTS</span>
            <h3>Graduation ping</h3>
            <p>Know the second a coin finishes its curve and migrates to a real pool.</p>
            <div className="viz ping" aria-hidden="true"><span /><span /><span /><b>🎓</b></div>
          </Reveal>

          <Reveal as="article" className="card tilt" data-tilt="3" delay={0.06}>
            <div className="card__glow" />
            <span className="tag">X‑RAY</span>
            <h3>Holder x‑ray</h3>
            <p>Top‑10 share, dev wallet and fresh wallets. Read it in one glance.</p>
            <div className="viz donut" aria-hidden="true">
              <svg viewBox="0 0 42 42">
                <circle className="d0" cx="21" cy="21" r="15.9" /><circle className="d1" cx="21" cy="21" r="15.9" />
                <circle className="d2" cx="21" cy="21" r="15.9" /><circle className="d3" cx="21" cy="21" r="15.9" />
              </svg>
              <div className="mono"><b>18%</b><span>top 10</span><span className="legend"><i className="l1" />holders <i className="l2" />dev <i className="l3" />fresh</span></div>
            </div>
          </Reveal>

          <Reveal as="article" className="card tilt" data-tilt="3" delay={0.12}>
            <div className="card__glow" />
            <span className="tag tag--violet">SOCIAL</span>
            <h3>Launch kit</h3>
            <p>One click drafts the X post, the Telegram pin and the banner, matched to your mascot and color.</p>
            <div className="viz" aria-hidden="true">
              <div className="post">
                <div className="post__head"><Avatar hue={84} emoji="👺" /><b>Gooblin Cartel</b><span className="mono muted">@goobcartel · now</span></div>
                <p>$GOOB is live. The goblin only buys the dip. <span className="typing" /></p>
              </div>
            </div>
          </Reveal>

          <Reveal as="article" className="card card--full tilt" data-tilt="2" delay={0.06}>
            <div className="card__glow" />
            <div>
              <span className="tag">PLAIN WORDS</span>
              <h3>Readable before you sign</h3>
              <p>Every transaction is translated into one sentence before your wallet pops up. No hex soup, no surprises.</p>
            </div>
            <div className="viz" aria-hidden="true">
              <div className="txn">
                <div className="txn__row"><span className="mono muted">YOU PAY</span><b className="mono">1.50 SOL</b></div>
                <div className="txn__row"><span className="mono muted">YOU GET</span><b className="mono up">51.10M $GOOB</b></div>
                <div className="txn__row"><span className="mono muted">FEES</span><b className="mono">0.015 SOL</b></div>
                <div className="txn__say">“Create $GOOB and buy 5.11% of supply on the curve.”</div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
