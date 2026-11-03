import { useEffect, useRef, useState } from "react";
import { Arrow, Avatar, MiniBar, Reveal } from "./ui";
import { makeToken } from "../lib/mock";
import { clamp, fmtAge, fmtUsd, rand } from "../lib/format";
import { reduceMotion } from "../lib/fx";

function HeroCanvas() {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    let w, h, dots = [], raf, visible = true, t = 0;
    const mouse = { x: -9999, y: -9999 };
    const riders = Array.from({ length: 12 }, (_, i) => ({ p: i / 12, v: rand(0.0007, 0.0015) }));

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gap = w < 600 ? 22 : 28;
      dots = [];
      for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) dots.push({ x, y });
    };

    const curvePt = (p) => {
      const e = (Math.pow(1 + p * 2.83, 2) - 1) / 14.9;
      return [w * 0.02 + w * 0.96 * p, h * 0.97 - h * 0.85 * e];
    };

    const frame = () => {
      t++;
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const dx = d.x - mouse.x, dy = d.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        const f = Math.max(0, 1 - dist / 170);
        const ox = f ? (dx / (dist || 1)) * f * 12 : 0;
        const oy = f ? (dy / (dist || 1)) * f * 12 : 0;
        const wave = Math.sin(d.x * 0.012 + d.y * 0.008 + t * 0.02) * 0.5 + 0.5;
        ctx.fillStyle = f > 0.02 ? `rgba(215,255,58,${0.12 + f * 0.6})` : `rgba(255,255,255,${0.04 + wave * 0.05})`;
        ctx.fillRect(d.x + ox - 0.7, d.y + oy - 0.7, 1.4 + f * 1.3, 1.4 + f * 1.3);
      }

      if (w >= 760) {
        const g = ctx.createLinearGradient(0, h, w, 0);
        g.addColorStop(0, "rgba(155,123,255,0)");
        g.addColorStop(0.35, "rgba(155,123,255,.5)");
        g.addColorStop(1, "rgba(215,255,58,.85)");
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) { const [x, y] = curvePt(i / 120); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.shadowColor = "rgba(215,255,58,.6)"; ctx.shadowBlur = 14;
        ctx.stroke();
        for (const r of riders) {
          r.p = (r.p + r.v) % 1;
          const [x, y] = curvePt(r.p);
          ctx.beginPath(); ctx.arc(x, y, 1.8 + r.p * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(215,255,58,${0.3 + r.p * 0.7})`;
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
      if (visible && !reduceMotion) raf = requestAnimationFrame(frame);
    };

    resize();
    const parent = cv.parentElement;
    const onMove = (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    const onLeave = () => { mouse.x = mouse.y = -9999; };
    addEventListener("resize", resize);
    parent.addEventListener("pointermove", onMove, { passive: true });
    parent.addEventListener("pointerleave", onLeave);
    const io = new IntersectionObserver(([en]) => {
      const was = visible; visible = en.isIntersecting;
      if (visible && !was) raf = requestAnimationFrame(frame);
    });
    io.observe(cv);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      removeEventListener("resize", resize);
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas className="hero__canvas" ref={ref} aria-hidden="true" />;
}

function Terminal() {
  const MAX = 6;
  const [rows, setRows] = useState(() => Array.from({ length: MAX }, () => ({ ...makeToken("new"), dir: 0 })));
  const [count, setCount] = useState(MAX);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const t = setInterval(() => {
      setTick((n) => n + 1);
      setRows((rs) => rs.map((tk) => {
        const delta = rand(-0.05, 0.11);
        return { ...tk, dir: delta >= 0 ? 1 : -1, mcap: Math.max(3000, tk.mcap * (1 + delta)), progress: clamp(tk.progress + delta * 22, 0, 99), age: tk.age + 1.2 };
      }));
    }, 1200);
    let to;
    const add = () => {
      to = setTimeout(() => {
        setRows((rs) => [{ ...makeToken("new"), age: 0, dir: 0, fresh: true }, ...rs].slice(0, MAX));
        setCount((c) => c + 1);
        add();
      }, rand(1800, 4200));
    };
    add();
    return () => { clearInterval(t); clearTimeout(to); };
  }, []);

  return (
    <div className="terminal tilt" data-tilt="6">
      <div className="terminal__bar">
        <div className="terminal__dots"><i /><i /><i /></div>
        <span className="mono terminal__title">dexoryn://trenches/new</span>
        <span className="tag tag--sim">SIMULATED</span>
      </div>
      <div className="terminal__head mono"><span>TOKEN</span><span>MCAP</span><span>CURVE</span></div>
      <ul className="terminal__feed">
        {rows.map((tk) => (
          <li key={tk.id} className={`feed-row ${tk.fresh ? "is-fresh" : ""}`}>
            <div className="feed-row__tok">
              <Avatar hue={tk.hue} emoji={tk.emoji} />
              <div><b>${tk.sym}</b><small>{fmtAge(tk.age)} ago</small></div>
            </div>
            <span key={tick} className={`feed-row__mcap ${tk.dir > 0 ? "flash-up" : tk.dir < 0 ? "flash-down" : ""}`}>{fmtUsd(tk.mcap)}</span>
            <MiniBar value={tk.progress} />
          </li>
        ))}
      </ul>
      <div className="terminal__foot mono">
        <span><span className="dot dot--lime" /> streaming</span>
        <span>{count} launches this session</span>
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section className="hero">
      <HeroCanvas />
      <div className="hero__glow" aria-hidden="true" />
      <div className="container hero__grid">
        <div className="hero__copy">
          <Reveal as="a" href="#token" className="chip">
            <span className="chip__tag">NEW</span>
            <span>$DXR contract drops soon. Verify it here only</span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </Reveal>

          <h1 className="hero__title">
            <span className="line"><span className="word">Cook</span> <span className="word">coins</span></span>
            <span className="line"><span className="word serif">faster</span> <span className="word">than</span></span>
            <span className="line"><span className="word">the</span> <span className="word gradient-text">trenches.</span></span>
          </h1>

          <Reveal as="p" className="hero__sub" delay={0.5}>
            The launch lab for Solana memecoins. Forge a token in one screen, ride a transparent bonding curve,
            watch every launch land and exit on rules you set.
          </Reveal>

          <Reveal className="hero__cta" delay={0.62}>
            <a href="#forge" className="btn btn--primary btn--lg magnetic"><span>Start cooking</span><Arrow /></a>
            <a href="#radar" className="btn btn--ghost btn--lg magnetic"><span className="dot dot--lime" /><span>Watch the trenches</span></a>
          </Reveal>

          <Reveal as="ul" className="hero__meta" delay={0.75}>
            <li><span className="mono">0</span> presale</li>
            <li><span className="mono">0</span> team allocation</li>
            <li><span className="mono">1</span> screen to launch</li>
          </Reveal>
        </div>

        <Reveal className="hero__visual" delay={0.3}>
          <Terminal />
          <div className="float-card float-card--a">
            <span className="mono label">GRADUATED</span>
            <div className="float-card__row"><Avatar hue={84} emoji="🐸" /><b>$FROGGO</b><span className="up">+412%</span></div>
          </div>
          <div className="float-card float-card--b">
            <span className="mono label">RULE FIRED</span>
            <div className="float-card__row"><span className="check">✓</span><span>Sold 25% at <b>3×</b></span></div>
          </div>
        </Reveal>
      </div>
      <a href="#stats" className="scroll-hint" aria-label="Scroll down"><span /></a>
    </section>
  );
}
