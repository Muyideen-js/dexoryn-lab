import { useEffect, useRef, useState } from "react";
import { Reveal, SectionHead, useInView } from "./ui";
import { CURVE, mcapAt, priceAt, soldAt } from "../lib/curve";
import { clamp, fmtCompact, fmtTiny } from "../lib/format";
import { reduceMotion } from "../lib/fx";

const MAX_X = CURVE.gradRaise * 1.12;
const MAX_Y = priceAt(MAX_X) * 1.08;
const PAD = { l: 50, r: 20, t: 24, b: 36 };

export default function Curve() {
  const cvRef = useRef(null);
  const [wrapRef, inView] = useInView({ threshold: 0.4 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [target, setTarget] = useState(0);
  const [shown, setShown] = useState(0);
  const [hover, setHover] = useState(null);

  // keep canvas sized to its box
  useEffect(() => {
    const cv = cvRef.current;
    const ro = new ResizeObserver(() => setSize({ w: cv.clientWidth, h: cv.clientHeight }));
    ro.observe(cv);
    return () => ro.disconnect();
  }, []);

  // intro sweep
  useEffect(() => {
    if (!inView) return;
    const t = setTimeout(() => setTarget(CURVE.gradRaise * 0.48), 300);
    return () => clearTimeout(t);
  }, [inView]);

  // ease displayed value towards target
  const shownRef = useRef(0);
  useEffect(() => {
    let raf;
    const step = () => {
      const s = shownRef.current;
      const next = reduceMotion || Math.abs(target - s) < 0.01 ? target : s + (target - s) * 0.14;
      shownRef.current = next;
      setShown(next);
      if (next !== target) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  // draw
  useEffect(() => {
    const { w, h } = size;
    if (!w) return;
    const cv = cvRef.current;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const X = (s) => PAD.l + (s / MAX_X) * (w - PAD.l - PAD.r);
    const Y = (p) => h - PAD.b - (p / MAX_Y) * (h - PAD.t - PAD.b);
    const path = (to, n = 140) => { ctx.beginPath(); for (let i = 0; i <= n; i++) { const s = (to * i) / n; i ? ctx.lineTo(X(s), Y(priceAt(s))) : ctx.moveTo(X(s), Y(priceAt(s))); } };

    ctx.font = "10.5px JetBrains Mono, monospace";
    ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = 1;
    ctx.fillStyle = "rgba(255,255,255,.35)";
    for (let i = 0; i <= 4; i++) {
      const y = PAD.t + ((h - PAD.t - PAD.b) * i) / 4;
      ctx.beginPath(); ctx.moveTo(PAD.l, y); ctx.lineTo(w - PAD.r, y); ctx.stroke();
      ctx.textAlign = "right"; ctx.fillText((MAX_Y * (1 - i / 4) * CURVE.supply).toFixed(0), PAD.l - 10, y + 4);
    }
    ctx.textAlign = "center";
    for (let s = 0; s <= 90; s += 15) ctx.fillText(String(s), X(s), h - PAD.b + 20);
    ctx.save(); ctx.translate(12, PAD.t + (h - PAD.t - PAD.b) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText("MCAP (SOL)", 0, 0); ctx.restore();

    // area
    const g = ctx.createLinearGradient(0, PAD.t, 0, h - PAD.b);
    g.addColorStop(0, "rgba(215,255,58,.3)"); g.addColorStop(1, "rgba(215,255,58,0)");
    path(shown); ctx.lineTo(X(shown), Y(0)); ctx.lineTo(X(0), Y(0)); ctx.closePath(); ctx.fillStyle = g; ctx.fill();

    // full curve
    path(MAX_X); ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1.4; ctx.setLineDash([4, 5]); ctx.stroke(); ctx.setLineDash([]);
    // active
    path(shown); ctx.strokeStyle = "#d7ff3a"; ctx.lineWidth = 2.2; ctx.shadowColor = "rgba(215,255,58,.8)"; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowBlur = 0;

    // graduation
    const gx = X(CURVE.gradRaise);
    ctx.strokeStyle = "rgba(155,123,255,.8)"; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(gx, PAD.t); ctx.lineTo(gx, h - PAD.b); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#9b7bff"; ctx.textAlign = "right"; ctx.fillText("GRADUATION", gx - 8, PAD.t + 12);

    // head
    const hx = X(shown), hy = Y(priceAt(shown));
    ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fillStyle = "rgba(215,255,58,.18)"; ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = "#d7ff3a"; ctx.stroke();

    if (hover !== null) {
      const x = X(hover), y = Y(priceAt(hover));
      ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, PAD.t); ctx.lineTo(x, h - PAD.b); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
    }
  }, [size, shown, hover]);

  const fromEvent = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return clamp(((e.clientX - r.left - PAD.l) / (r.width - PAD.l - PAD.r)) * MAX_X, 0, CURVE.gradRaise);
  };

  const tipPos = hover !== null && size.w ? {
    left: PAD.l + (hover / MAX_X) * (size.w - PAD.l - PAD.r),
    top: size.h - PAD.b - (priceAt(hover) / MAX_Y) * (size.h - PAD.t - PAD.b),
  } : null;

  return (
    <section className="section" id="curve">
      <div className="container">
        <SectionHead num="02" label="The Curve" title="Price is math," accent="not vibes."
          sub="Every coin starts on the same public bonding curve. No liquidity to seed, no hidden wallets. Drag through it and watch price climb until the coin graduates to a real pool." />

        <Reveal className="curve panel">
          <div className="curve__chart" ref={wrapRef}>
            <canvas ref={cvRef} aria-label="Bonding curve chart"
              onPointerMove={(e) => { const s = fromEvent(e); setHover(s); if (e.buttons) setTarget(s); }}
              onPointerLeave={() => setHover(null)}
              onPointerDown={(e) => setTarget(fromEvent(e))} />
            {tipPos && (
              <div className="curve__tip mono" style={tipPos}>
                <b>{hover.toFixed(1)} SOL</b> raised<br />mcap {mcapAt(hover).toFixed(1)} SOL
              </div>
            )}
          </div>
          <div className="curve__side">
            <div className="readouts">
              <div className="readout"><span className="readout__label">SOL in curve</span><span className="readout__val mono">{shown.toFixed(2)}</span></div>
              <div className="readout"><span className="readout__label">Price / token</span><span className="readout__val mono">{fmtTiny(priceAt(shown))}</span></div>
              <div className="readout"><span className="readout__label">Market cap</span><span className="readout__val mono">{mcapAt(shown).toFixed(1)} SOL</span></div>
              <div className="readout"><span className="readout__label">Tokens sold</span><span className="readout__val mono">{fmtCompact(soldAt(shown), 1)} / 793M</span></div>
            </div>
            <input type="range" className="range" min="0" max="1000" aria-label="SOL in curve"
              value={Math.round((target / CURVE.gradRaise) * 1000)}
              style={{ "--p": `${(target / CURVE.gradRaise) * 100}%` }}
              onChange={(e) => setTarget((+e.target.value / 1000) * CURVE.gradRaise)} />
            <div className="curve__legend mono"><span><i className="sw sw--lime" />curve</span><span><i className="sw sw--violet" />graduation</span></div>
            <p className="curve__note">Uses a virtual‑reserve model (30 SOL / 1.073B tokens). Real launch parameters can differ.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
