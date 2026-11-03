import { useEffect, useState } from "react";
import { Arrow, Logo, Reveal, SectionHead } from "./ui";
import { toast } from "../lib/fx";

const FAQ = [
  ["What does Dexoryn Lab actually do?", "It's a front end for launching and tracking Solana memecoins: a Forge to create tokens, a curve simulator, a live radar of new launches and rule‑based exits. It never holds your keys."],
  ["Is there a presale or team allocation?", "No. Coins made in the Forge start fully on a public bonding curve. Whatever the dev buys, they buy on the curve like everyone else, and the Forge shows that buy up front."],
  ["What is “graduating”?", "When enough SOL has gone into the curve, the remaining liquidity migrates to a regular AMM pool and trading continues there. The Curve section shows roughly where that happens."],
  ["How do exit rules work?", "You set price targets and how much to sell at each one. Once the app is live, the rules watch the market and sell for you, each with a hard spend cap."],
  ["Is the data on this page live?", "No. The terminal, ticker, radar and leaderboard use simulated data so you can feel how the app works. Anything simulated is labelled."],
  ["Where is the $DXR contract address?", "Not deployed yet. It will appear in the token section of this site and on our official X account. Treat any other address as a scam."],
  ["Is this financial advice?", "No. Memecoins are extremely volatile and most go to zero. Only use money you can afford to lose entirely."],
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="section" id="faq">
      <div className="container faq">
        <SectionHead num="12" label="FAQ" title="Straight" accent="answers." sub="Still curious? Ask in the Telegram once it opens." />
        <div className="faq__list">
          {FAQ.map(([q, a], i) => (
            <Reveal className={`qa ${open === i ? "is-open" : ""}`} key={q} delay={i * 0.03}>
              <button className="qa__q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                <span>{q}</span><i />
              </button>
              <div className="qa__a"><p>{a}</p></div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const SOCIALS = [
  ["𝕏", "Follow on X", "Launch drops, CA reveal and memes. Coming soon."],
  ["✈", "Join Telegram", "Talk to the team and other devs. Coming soon."],
  ["📘", "Read the docs", "Curve math, rules and fees in detail. Coming soon."],
];

export function Community() {
  return (
    <section className="section community">
      <div className="container">
        <div className="community__grid">
          {SOCIALS.map(([icon, t, d], i) => (
            <Reveal as="a" href="#" className="social tilt" data-tilt="4" delay={i * 0.06} key={t}
              onClick={(e) => { e.preventDefault(); toast(`${t}: link goes live with launch.`); }}>
              <span className="social__icon">{icon}</span>
              <div><h3>{t}</h3><p>{d}</p></div>
              <span className="social__arrow"><Arrow diag /></span>
            </Reveal>
          ))}
        </div>

        <Reveal className="cta__box">
          <div className="cta__rays" aria-hidden="true" />
          <h2>Your coin is <span className="serif">one screen</span> away.</h2>
          <p>Open the lab, forge a token and see the curve before you sign anything.</p>
          <a href="#forge" className="btn btn--primary btn--lg magnetic"><span>Open the lab</span><Arrow /></a>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div>
            <Logo mark={false} />
            <p className="footer__tag">The launch lab for Solana memecoins.</p>
          </div>
          <div className="footer__cols">
            <div><h4>Lab</h4><a href="#forge">Forge</a><a href="#curve">Curve</a><a href="#radar">Radar</a><a href="#planner">Planner</a></div>
            <div><h4>Token</h4><a href="#token">$DXR</a><a href="#faq">FAQ</a></div>
            <div><h4>Social</h4><span>X (soon)</span><span>Telegram (soon)</span></div>
          </div>
        </div>
        <div className="footer__word" aria-hidden="true">DEXORYN</div>
        <div className="footer__bottom">
          <p>© {new Date().getFullYear()} Dexoryn Lab. Not financial advice. Memecoins are highly speculative and can lose all value. Data shown on this page is simulated.</p>
          <a href="#top" className="mono back-top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}

export function Toast() {
  const [msg, setMsg] = useState("");
  const [on, setOn] = useState(false);
  useEffect(() => {
    let t;
    const onToast = (e) => { setMsg(e.detail); setOn(true); clearTimeout(t); t = setTimeout(() => setOn(false), 3600); };
    addEventListener("dx:toast", onToast);
    return () => { removeEventListener("dx:toast", onToast); clearTimeout(t); };
  }, []);
  return <div className={`toast ${on ? "is-on" : ""}`} role="status" aria-live="polite">{msg}</div>;
}
