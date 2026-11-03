import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Avatar, MiniBar, Reveal, SectionHead } from "./ui";
import { makeToken } from "../lib/mock";
import { clamp, fmtAge, fmtUsd, rand } from "../lib/format";
import { reduceMotion, toast } from "../lib/fx";

const ROWS = 7;
const TABS = [["new", "New"], ["soon", "Near grad"], ["grad", "Graduated"]];

const seed = () => ({
  new: Array.from({ length: ROWS }, () => makeToken("new")).sort((a, b) => a.age - b.age),
  soon: Array.from({ length: ROWS }, () => makeToken("soon")).sort((a, b) => b.progress - a.progress),
  grad: Array.from({ length: ROWS }, () => makeToken("grad")).sort((a, b) => b.mcap - a.mcap),
});

export default function Radar() {
  const [filter, setFilter] = useState("new");
  const [pool, setPool] = useState(seed);
  const [ink, setInk] = useState({ x: 0, w: 0 });
  const tabRefs = useRef({});

  useLayoutEffect(() => {
    const place = () => { const el = tabRefs.current[filter]; if (el) setInk({ x: el.offsetLeft, w: el.offsetWidth }); };
    place();
    addEventListener("resize", place);
    document.fonts?.ready.then(place);
    return () => removeEventListener("resize", place);
  }, [filter]);

  useEffect(() => {
    if (reduceMotion) return;
    const t = setInterval(() => {
      setPool((p) => {
        const age = (list) => list.map((tk) => ({
          ...tk,
          age: tk.age + 2,
          progress: tk.stage === "grad" ? 100 : clamp(tk.progress + rand(-1.5, 3), 0, 99.5),
          holders: tk.stage === "grad" ? tk.holders : tk.holders + (Math.random() < 0.6 ? (Math.random() * 4) | 0 : 0),
          mcap: Math.max(3000, tk.mcap * (1 + rand(-0.04, 0.06))),
        }));
        let n = age(p.new), s = age(p.soon), g = age(p.grad);
        if (Math.random() < 0.55) n = [{ ...makeToken("new"), age: 0 }, ...n].slice(0, ROWS);
        if (Math.random() < 0.15) g = [{ ...makeToken("grad"), age: 2 }, ...g].slice(0, ROWS);
        s.sort((a, b) => b.progress - a.progress);
        return { new: n, soon: s, grad: g };
      });
    }, 2000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="section" id="radar">
      <div className="container">
        <SectionHead row num="03" label="The Radar" title="Every launch." accent="As it lands.">
          <Reveal className="tabs" role="tablist">
            {TABS.map(([k, label]) => (
              <button key={k} role="tab" ref={(el) => (tabRefs.current[k] = el)} aria-selected={filter === k}
                className={`tab ${filter === k ? "is-active" : ""}`} onClick={() => setFilter(k)}>{label}</button>
            ))}
            <span className="tabs__ink" style={{ width: ink.w, transform: `translateX(${ink.x}px)` }} />
          </Reveal>
        </SectionHead>

        <Reveal className="radar panel">
          <div className="radar__head mono">
            <span>Token</span><span>Age</span><span>MCAP</span><span>Holders</span><span>Curve</span><span>Checks</span><span />
          </div>
          <ul className="radar__body" key={filter}>
            {pool[filter].map((tk) => (
              <li className="radar-row" key={tk.id}>
                <div className="tokcell">
                  <Avatar hue={tk.hue} emoji={tk.emoji} size={30} />
                  <div><b>{tk.name}</b><small>${tk.sym}</small></div>
                </div>
                <span className="num">{fmtAge(tk.age)}</span>
                <span className="num strong">{fmtUsd(tk.mcap)}</span>
                <span className="num">{tk.holders.toLocaleString("en-US")}</span>
                <MiniBar value={tk.progress} />
                <div className="checks">
                  <i className={tk.bundled ? "warn" : ""}>{tk.bundled ? "BUNDLE" : "CLEAN"}</i>
                  <i className={tk.top10 > 30 ? "warn" : ""}>T10 {tk.top10 | 0}%</i>
                </div>
                <button className="ape" type="button" onClick={() => toast(`Preview only. Trading $${tk.sym} opens in the app.`)}>
                  {tk.stage === "grad" ? "Trade" : "Ape"}
                </button>
              </li>
            ))}
          </ul>
          <div className="radar__foot mono"><span className="tag tag--sim">SIMULATED DATA</span><span>Live feed connects at app launch</span></div>
        </Reveal>
      </div>
    </section>
  );
}
