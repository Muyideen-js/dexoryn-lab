// Motion kit: reveals, split headings, scroll-scrubbed text, parallax, magnetic hover, count-ups, marquee.
import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { toast as sonner } from "sonner";
import { cn } from "./utils";

export const EASE = [0.16, 1, 0.3, 1];
export const EASE_IN_OUT = [0.76, 0, 0.24, 1];
const VIEW = { once: true, margin: "0px 0px -8% 0px" };

// ── Text helpers ────────────────────────────────────────────
const CJK = /[⺀-鿿＀-￯　-〿]/;
/** Words for spaced languages, single characters for Chinese. Whitespace kept as its own token. */
export const tokenize = (s) =>
  String(s).split(/(\s+)/).flatMap((part) => (/^\s+$/.test(part) ? [part] : part.match(/[⺀-鿿＀-￯　-〿]|[^⺀-鿿＀-￯　-〿]+/g) || []));
/** "Two bots, *one* account" → [{ text, em }] */
export const parseEm = (s) => String(s).split(/(\*[^*]+\*)/).filter(Boolean).map((p) => (p.startsWith("*") && p.endsWith("*") ? { text: p.slice(1, -1), em: true } : { text: p, em: false }));

/** Static heading text with *emphasis* rendered in the serif accent. */
export function Em({ text }) {
  return parseEm(text).map((s, i) => (s.em ? <span key={i} className="em">{s.text}</span> : <span key={i}>{s.text}</span>));
}

/** Heading that rises word by word (char by char in Chinese) out of a mask. `text` may be a string or an array of lines. */
export function SplitHeading({ text, as = "h2", className = "", delay = 0, stagger = 0.035, onMount = false }) {
  const H = motion[as];
  const lines = Array.isArray(text) ? text : [text];
  let n = 0;
  const word = {
    hidden: { y: "115%", rotate: 6, opacity: 0 },
    show: (i) => ({ y: "0%", rotate: 0, opacity: 1, transition: { duration: 0.9, ease: EASE, delay: delay + i * stagger } }),
  };
  const trigger = onMount ? { animate: "show" } : { whileInView: "show", viewport: VIEW };
  return (
    <H className={className} initial="hidden" {...trigger} aria-label={lines.join(" ").replace(/\*/g, "")}>
      {lines.map((line, li) => (
        <span key={li} className="block" aria-hidden="true">
          {parseEm(line).map((seg, si) =>
            tokenize(seg.text).map((tok, ti) =>
              /^\s+$/.test(tok) ? (
                <span key={`${si}-${ti}`}> </span>
              ) : (
                <span key={`${si}-${ti}`} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
                  <motion.span custom={n++} variants={word} className={cn("inline-block origin-bottom-left will-change-transform", seg.em && "em")}>{tok}</motion.span>
                </span>
              )
            )
          )}
        </span>
      ))}
    </H>
  );
}

/** Paragraph whose words light up as it scrolls through the viewport. */
export function ScrollWords({ text, className = "" }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.88", "end 0.45"] });
  const toks = parseEm(text).flatMap((s) => tokenize(s.text).map((t) => ({ t, em: s.em })));
  const words = toks.filter((x) => !/^\s+$/.test(x.t)).length;
  let i = 0;
  return (
    <p ref={ref} className={className}>
      {toks.map((x, k) => (/^\s+$/.test(x.t) ? <span key={k}> </span> : <Word key={k} p={scrollYProgress} i={i++} n={words} em={x.em}>{x.t}</Word>))}
    </p>
  );
}
function Word({ p, i, n, em, children }) {
  const start = i / n, end = Math.min(1, start + 1.5 / n);
  const opacity = useTransform(p, [start, end], [0.14, 1]);
  const y = useTransform(p, [start, end], [6, 0]);
  return <motion.span style={{ opacity, y }} className={cn("inline-block", em && "em")}>{children}</motion.span>;
}

// ── Reveals ─────────────────────────────────────────────────
export function Reveal({ as = "div", delay = 0, y = 28, blur = true, className = "", children, ...rest }) {
  const M = motion[as];
  return (
    <M className={className} initial={{ opacity: 0, y, filter: blur ? "blur(8px)" : "none" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={VIEW} transition={{ duration: 0.9, ease: EASE, delay }} {...rest}>
      {children}
    </M>
  );
}

export const rise = {
  hidden: { opacity: 0, y: 26, scale: 0.98, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
};
export function Stagger({ as = "div", className = "", gap = 0.07, children, ...rest }) {
  const M = motion[as];
  return (
    <M className={className} initial="hidden" whileInView="show" viewport={VIEW} variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }} {...rest}>
      {children}
    </M>
  );
}

// ── Scroll effects ──────────────────────────────────────────
/** Moves children against the scroll. speed > 0 drifts up, < 0 drifts down. */
export function Parallax({ speed = 0.15, className = "", children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [speed * 200, -speed * 200]);
  return <motion.div ref={ref} style={{ y }} className={className}>{children}</motion.div>;
}

/** Thin progress bar fixed to the top of the viewport. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div style={{ scaleX }} className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-primary via-violet-500 to-cyan-400" />;
}

// ── Hover effects ───────────────────────────────────────────
/** Pulls its child toward the cursor, springs back on leave. */
export function Magnetic({ strength = 0.3, className = "", children }) {
  const ref = useRef(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 }), sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * strength);
    y.set((e.clientY - r.top - r.height / 2) * strength);
  };
  const leave = () => { x.set(0); y.set(0); };
  return <motion.div ref={ref} onPointerMove={move} onPointerLeave={leave} style={{ x: sx, y: sy }} className={cn("inline-flex", className)}>{children}</motion.div>;
}

/** onMouseMove handler for `.spotlight` cards: feeds the cursor position to CSS. */
export const spot = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

/** 3D tilt that follows the cursor. */
export function Tilt({ max = 6, className = "", children }) {
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 160, damping: 18 }), sry = useSpring(ry, { stiffness: 160, damping: 18 });
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
  };
  return (
    <motion.div onPointerMove={move} onPointerLeave={() => { rx.set(0); ry.set(0); }} style={{ rotateX: srx, rotateY: sry, transformPerspective: 1200 }} className={className}>
      {children}
    </motion.div>
  );
}

// ── Numbers ─────────────────────────────────────────────────
/** Counts from the previous value to `value` when visible. `format` turns the number into text. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString("en-US"), duration = 1.4, className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const from = useRef(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView || !Number.isFinite(value)) return;
    const c = animate(from.current, value, { duration, ease: EASE, onUpdate: (v) => setShown(v) });
    from.current = value;
    return () => c.stop();
  }, [inView, value, duration]);
  return <span ref={ref} className={cn("tabular", className)}>{Number.isFinite(value) ? format(shown) : "–"}</span>;
}

// ── Marquee ─────────────────────────────────────────────────
export function Marquee({ children, duration = 40, reverse = false, className = "" }) {
  return (
    <div className={cn("group flex overflow-hidden mask-x", className)} style={{ "--marquee-duration": `${duration}s` }}>
      {[0, 1].map((k) => (
        <div key={k} aria-hidden={k === 1} className={cn("flex shrink-0 animate-marquee items-center group-hover:[animation-play-state:paused]", reverse && "[animation-direction:reverse]")}>
          {children}
        </div>
      ))}
    </div>
  );
}

export const toast = (msg) => sonner(msg);
export function Toast() { return null; }

export const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "–");
export const isCJK = (s) => CJK.test(String(s));
