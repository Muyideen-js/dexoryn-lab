import { useEffect, useRef, useState } from "react";

// threshold 0 + a bottom margin so very tall elements (e.g. the planner on mobile) still trigger
export function useInView(options = { threshold: 0, rootMargin: "0px 0px -8% 0px" }, once = true) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { setInView(true); if (once) io.disconnect(); }
      else if (!once) setInView(false);
    }, options);
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView];
}

export function Reveal({ as: Tag = "div", delay = 0, className = "", style, children, ...rest }) {
  const [ref, inView] = useInView();
  return (
    <Tag ref={ref} className={`reveal ${inView ? "is-in" : ""} ${className}`} style={{ "--d": `${delay}s`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}

export function Counter({ to, duration = 1500 }) {
  const [ref, inView] = useInView();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - p, 4))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return <span ref={ref}>{n.toLocaleString("en-US")}</span>;
}

export function SectionHead({ num, label, title, accent, sub, children, row = false }) {
  return (
    <div className={`section__head ${row ? "section__head--row" : ""}`}>
      <div>
        <Reveal as="span" className="eyebrow"><span className="mono">{num}</span> {label}</Reveal>
        <Reveal as="h2" delay={0.05}>{title} {accent && <span className="serif">{accent}</span>}</Reveal>
        {sub && <Reveal as="p" delay={0.1}>{sub}</Reveal>}
      </div>
      {children}
    </div>
  );
}

export const Arrow = ({ diag = false }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    {diag
      ? <path d="M4 12 12 4M6 4h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      : <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
  </svg>
);

export const Avatar = ({ hue, emoji, size }) => (
  <span className="avatar" style={{ "--h": hue, ...(size ? { width: size, height: size, fontSize: size * 0.55 } : {}) }}>{emoji}</span>
);

export const MiniBar = ({ value }) => (
  <div className="curve-cell">
    <div className="mini-bar"><i style={{ width: `${value.toFixed(1)}%` }} /></div>
    <span>{value | 0}%</span>
  </div>
);

export const Logo = ({ mark = true }) => (
  <a href="#top" className="logo" aria-label="Dexoryn Lab home">
    {mark && (
      <svg className="logo__mark" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#D7FF3A" />
            <stop offset="1" stopColor="#3DFFA2" />
          </linearGradient>
        </defs>
        <path d="M16 2 28.1 9v14L16 30 3.9 23V9Z" fill="none" stroke="url(#lg)" strokeWidth="2" />
        <path d="M12 9h8M13.5 9v5.2L9 22.5c-.6 1.1.2 2.5 1.5 2.5h11c1.3 0 2.1-1.4 1.5-2.5l-4.5-8.3V9" fill="none" stroke="url(#lg)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14.5" cy="20.5" r="1.4" fill="#D7FF3A" />
        <circle cx="18" cy="22" r="1" fill="#3DFFA2" />
      </svg>
    )}
    <span className="logo__word">DEXORYN<span className="logo__lab">lab</span></span>
  </a>
);
