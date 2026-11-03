import { useEffect, useState } from "react";
import { Arrow, Logo } from "./ui";

const LINKS = [
  ["forge", "Forge"],
  ["curve", "Curve"],
  ["radar", "Radar"],
  ["planner", "Planner"],
  ["token", "$DXR"],
  ["faq", "FAQ"],
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [slot, setSlot] = useState(() => 381_204_117 + (((Date.now() / 400) % 100000) | 0));

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 12);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    const t = setInterval(() => setSlot((s) => s + 1), 400);

    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => en.isIntersecting && setActive(en.target.id));
    }, { rootMargin: "-45% 0px -50% 0px" });
    LINKS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });

    return () => { removeEventListener("scroll", onScroll); clearInterval(t); io.disconnect(); };
  }, []);

  return (
    <header className={`nav ${scrolled ? "is-scrolled" : ""}`}>
      <div className="nav__inner">
        <Logo />
        <nav className="nav__links" aria-label="Primary">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className={active === id ? "is-active" : ""}>{label}</a>
          ))}
        </nav>
        <div className="nav__right">
          <div className="pill" title="Simulated network status">
            <span className="dot" /><span className="mono">SOL</span>
            <span className="mono">slot {slot.toLocaleString("en-US")}</span>
          </div>
          <a href="#forge" className="btn btn--primary btn--sm magnetic"><span>Launch app</span><Arrow diag /></a>
          <button className="burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            <span /><span />
          </button>
        </div>
      </div>
      {open && (
        <div className="mobile-menu">
          {LINKS.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}
          <a href="#forge" className="btn btn--primary" onClick={() => setOpen(false)}>Launch app</a>
        </div>
      )}
    </header>
  );
}
