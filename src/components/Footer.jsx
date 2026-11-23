import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUp } from "@/components/icons";
import Logo from "./Logo";
import { useT } from "../i18n";
import { scrollToY } from "../lib/scroll";

const A = ({ to, children }) => {
  const cls = "group relative inline-flex w-fit text-muted-foreground transition-colors duration-300 hover:text-foreground";
  const line = <span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-current transition-transform duration-500 ease-soft group-hover:origin-left group-hover:scale-x-100" />;
  return to.includes("#") ? <a href={to} className={cls}>{children}{line}</a> : <Link to={to} className={cls}>{children}{line}</Link>;
};

export default function Footer() {
  const t = useT();
  const f = t.footer;
  const ref = useRef(null);
  // The giant wordmark slides up out of the bottom edge as the footer scrolls in
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const y = useTransform(scrollYProgress, [0, 1], ["45%", "0%"]);
  const opacity = useTransform(scrollYProgress, [0.2, 1], [0, 1]);

  return (
    <footer ref={ref} className="relative mt-24 overflow-hidden">
      <div className="container">
        <div className="surface grid gap-12 p-8 md:grid-cols-[1.4fr_repeat(3,1fr)] md:p-12">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{f.tag}</p>
            <p className="font-mono text-[11px] leading-relaxed text-muted-foreground/80">{t.pricing.coins}</p>
          </div>
          {f.cols.map(([h, links]) => (
            <div key={h} className="space-y-4 text-sm">
              <div className="eyebrow">{h}</div>
              <div className="grid gap-2.5">{links.map(([to, label]) => <A key={to} to={to}>{label}</A>)}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-4 px-2 py-8 text-xs text-muted-foreground md:flex-row md:items-end md:justify-between">
          <p className="max-w-3xl leading-relaxed">{f.risk}</p>
          <div className="flex shrink-0 items-center gap-4">
            <span>© {new Date().getFullYear()} Dexoryn Labs · {f.rights}</span>
            <button onClick={() => scrollToY(0)} aria-label="Back to top" className="grid h-10 w-10 place-items-center rounded-full border bg-card shadow-soft transition-all duration-500 ease-soft hover:-translate-y-1 hover:shadow-lift">
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <motion.div style={{ y, opacity }} aria-hidden="true" className="pointer-events-none select-none px-2 text-center font-display text-[16vw] font-bold leading-[0.78] tracking-[-0.06em]">
        <span className="bg-gradient-to-b from-foreground/[0.14] to-foreground/0 bg-clip-text text-transparent">Dexoryn</span>
      </motion.div>
    </footer>
  );
}
