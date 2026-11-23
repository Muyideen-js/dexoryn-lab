// First-visit hero tour. Letterbox bars, a spotlight that glides between hero elements on springs,
// captions that rise line by line, and title cards at both ends. Elements opt in with data-tour="<id>".
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useSpring, useTransform } from "framer-motion";
import { useT } from "../i18n";
import { LogoMark } from "./Logo";
import { ArrowLeft, ArrowRight, Check, X } from "./icons";
import { pauseScroll, resetScroll } from "../lib/scroll";
import { EASE, EASE_IN_OUT, tokenize } from "../lib/ui";

const SEEN = "dx-tour-v1";
const ALL_TARGETS = ["title", "arb", "copy", "search", "tools", "demo"];
const visible = (id) => { const el = document.querySelector(`[data-tour="${id}"]`); if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
const PAD = 10;
const LEAVE_MS = 700;
const spring = { stiffness: 170, damping: 26, mass: 0.9 };

export const startTour = () => window.dispatchEvent(new Event("dx:tour"));
const markSeen = () => { try { localStorage.setItem(SEEN, "1"); } catch {} };

/** Characters (CJK) or words that blur in one after another. */
function Letters({ text, delay = 0, className = "" }) {
  const parts = tokenize(text);
  return (
    <span className={className} aria-label={text}>
      {parts.map((p, i) => (/^\s+$/.test(p) ? <span key={i}> </span> : (
        <motion.span key={i} aria-hidden="true" className="inline-block" initial={{ opacity: 0, y: 14, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.8, ease: EASE, delay: delay + i * 0.045 }}>{p}</motion.span>
      )))}
    </span>
  );
}

/** A line that rises out of a mask. */
const Rise = ({ children, delay = 0, className = "" }) => (
  <span className={`block overflow-hidden ${className}`}>
    <motion.span className="block" initial={{ y: "105%" }} animate={{ y: "0%" }} transition={{ duration: 0.7, ease: EASE, delay }}>{children}</motion.span>
  </span>
);

export default function Tour({ auto = true }) {
  const t = useT().tour;
  const [TARGETS, setTargets] = useState(ALL_TARGETS);
  const n = TARGETS.length;
  const [step, setStep] = useState(null); // null closed · -1 intro · 0..n-1 spotlight · n outro
  const [leaving, setLeaving] = useState(false);
  const [box, setBox] = useState(null);
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const open = step !== null;

  // First visit: start once the hero has finished its entrance.
  useEffect(() => {
    if (!auto) return;
    let seen = false;
    try { seen = !!localStorage.getItem(SEEN); } catch {}
    if (seen) return;
    const id = setTimeout(() => { setTargets(ALL_TARGETS.filter(visible)); setStep(-1); }, 2400);
    return () => clearTimeout(id);
  }, [auto]);
  useEffect(() => {
    const h = () => { setTargets(ALL_TARGETS.filter(visible)); setLeaving(false); setStep(-1); };
    addEventListener("dx:tour", h);
    return () => removeEventListener("dx:tour", h);
  }, []);

  // Pin the page to the top while the tour runs.
  useEffect(() => {
    if (!open) return;
    resetScroll();
    pauseScroll(true);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { pauseScroll(false); document.documentElement.style.overflow = prev; };
  }, [open]);

  const measure = useCallback(() => {
    setVp({ w: window.innerWidth, h: window.innerHeight });
    const el = step !== null && step >= 0 && step < n && document.querySelector(`[data-tour="${TARGETS[step]}"]`);
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    setBox({ x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 });
  }, [step, n, TARGETS]);
  useLayoutEffect(() => {
    if (!open) return;
    measure();
    const id = setTimeout(measure, 300);
    addEventListener("resize", measure);
    return () => { clearTimeout(id); removeEventListener("resize", measure); };
  }, [open, measure]);

  const close = useCallback(() => {
    markSeen();
    setLeaving(true);
    setTimeout(() => { setStep(null); setLeaving(false); }, LEAVE_MS);
  }, []);
  const next = useCallback(() => (step >= n ? close() : setStep(step + 1)), [step, n, close]);
  const back = useCallback(() => setStep((s) => Math.max(-1, s - 1)), []);

  useEffect(() => {
    if (!open || leaving) return;
    const k = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft") back();
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [open, leaving, next, back, close]);

  // Spotlight geometry on springs; with no target it shrinks to a point in the middle (full dim).
  const sx = useSpring(vp.w / 2, spring), sy = useSpring(vp.h / 2, spring);
  const sw = useSpring(0, spring), sh = useSpring(0, spring);
  useEffect(() => {
    sx.set(box ? box.x : vp.w / 2); sy.set(box ? box.y : vp.h / 2);
    sw.set(box ? box.w : 0); sh.set(box ? box.h : 0);
  }, [box, vp, sx, sy, sw, sh]);
  const w = useTransform(sw, (v) => Math.max(0, v));
  const h = useTransform(sh, (v) => Math.max(0, v));

  if (!open) return null;

  const spot = step >= 0 && step < n;
  const bar = spot ? Math.round(vp.h * 0.05) : Math.round(vp.h * 0.11);
  // the top bar steps aside when the spotlight sits up in the nav
  const topBar = box && box.y < bar + 8 ? Math.max(0, Math.floor(box.y) - 8) : bar;
  const cardW = Math.min(340, vp.w - 32);
  const cardH = 200;
  let cx = (vp.w - cardW) / 2, cy = vp.h - bar - cardH - 16;
  if (box) {
    const below = box.y + box.h + 14;
    cy = below + cardH < vp.h - bar - 8 ? below : Math.max(topBar + 8, box.y - 14 - cardH);
    cx = Math.min(Math.max(16, box.x + box.w / 2 - cardW / 2), vp.w - cardW - 16);
  }
  const gone = leaving ? { opacity: 0 } : { opacity: 1 };

  return createPortal(
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={t.hello}>
      {/* dim with a hole */}
      <motion.svg className="absolute inset-0 h-full w-full" initial={{ opacity: 0 }} animate={gone} transition={{ duration: leaving ? 0.5 : 0.8, ease: EASE }}>
        <defs>
          <mask id="dx-tour-hole">
            <rect width="100%" height="100%" fill="white" />
            <motion.rect x={sx} y={sy} width={w} height={h} rx="12" fill="black" />
          </mask>
        </defs>
        <motion.rect width="100%" height="100%" fill="hsl(240 8% 3%)" mask="url(#dx-tour-hole)" initial={false} animate={{ opacity: spot ? 0.8 : 0.95 }} transition={{ duration: 0.6 }} />
      </motion.svg>

      {/* ring around the target */}
      <motion.div className="pointer-events-none absolute left-0 top-0 rounded-[12px] border border-[hsl(var(--primary))] shadow-[0_0_0_4px_hsl(var(--primary)/0.18),0_0_40px_hsl(var(--primary)/0.35)]"
        style={{ x: sx, y: sy, width: w, height: h }} animate={{ opacity: spot && !leaving ? 1 : 0 }} transition={{ duration: 0.4 }} />

      {/* letterbox */}
      <motion.div className="absolute inset-x-0 top-0 origin-top bg-black" initial={{ scaleY: 0 }} animate={{ height: topBar, scaleY: leaving ? 0 : 1 }} transition={{ duration: 0.9, ease: EASE_IN_OUT }} />
      <motion.div className="absolute inset-x-0 bottom-0 flex origin-bottom items-center justify-between bg-black px-6 font-mono text-[10px] uppercase tracking-[0.2em] text-white/40"
        initial={{ scaleY: 0 }} animate={{ height: bar, scaleY: leaving ? 0 : 1 }} transition={{ duration: 0.9, ease: EASE_IN_OUT }}>
        <span>Dexoryn Labs</span>
        <span className="tabular">{spot ? `${String(step + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}` : "—"}</span>
      </motion.div>

      {/* title cards */}
      {!spot && !leaving && (
        <motion.div key={step} className="absolute inset-0 grid place-items-center px-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
          <div className="flex max-w-lg flex-col items-center">
            {step === -1 ? (
              <>
                <div className="relative mb-7 h-12 w-12 text-white">
                  <motion.span className="absolute inset-0 [clip-path:inset(0_0_50%_0)]" initial={{ y: -22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: EASE, delay: 0.25 }}><LogoMark size={48} /></motion.span>
                  <motion.span className="absolute inset-0 [clip-path:inset(50%_0_0_0)]" initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: EASE, delay: 0.35 }}><LogoMark size={48} /></motion.span>
                </div>
                <h2 className="font-display text-3xl font-semibold tracking-[-0.04em] text-white md:text-4xl"><Letters text={t.hello} delay={0.45} /></h2>
                <motion.p className="mt-3 text-sm text-white/55" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 1.1 }}>{t.helloSub}</motion.p>
              </>
            ) : (
              <>
                <motion.span className="mb-6 grid h-11 w-11 place-items-center rounded-full bg-[hsl(var(--primary))] text-white" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}><Check className="h-5 w-5" /></motion.span>
                <h2 className="font-display text-3xl font-semibold tracking-[-0.04em] text-white md:text-4xl"><Letters text={t.endT} delay={0.25} /></h2>
                <motion.p className="mt-3 text-sm text-white/55" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.6 }}>{t.endD}</motion.p>
              </>
            )}
            <motion.div className="mt-8 flex items-center gap-2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: step === -1 ? 1.3 : 0.8 }}>
              {step === -1 && <button onClick={close} className="h-9 rounded-md px-4 text-[13px] text-white/60 transition-colors hover:text-white">{t.skip}</button>}
              <button onClick={next} autoFocus className="group inline-flex outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black h-9 items-center gap-1.5 rounded-md bg-white px-4 text-[13px] font-medium text-black transition-opacity hover:opacity-90">
                {step === -1 ? t.start : t.done}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}

      {/* caption card that follows the spotlight */}
      {spot && (
        <motion.div className="absolute left-0 top-0 overflow-hidden rounded-xl border border-white/10 bg-[hsl(240_5%_9%)] text-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]"
          style={{ width: cardW }} initial={{ x: cx, y: cy + 24, opacity: 0 }} animate={{ x: cx, y: cy, opacity: leaving ? 0 : 1 }} transition={{ type: "spring", stiffness: 170, damping: 26 }}>
          <div className="flex h-1 gap-1 bg-white/[0.04] p-0">
            {TARGETS.map((_, i) => (
              <span key={i} className="relative h-full flex-1 overflow-hidden bg-white/10">
                <motion.span className="absolute inset-0 origin-left bg-[hsl(var(--primary))]" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE }} />
              </span>
            ))}
          </div>
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-white/40">{String(step + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
              <button onClick={close} aria-label={t.skip} className="-mr-1.5 grid h-7 w-7 place-items-center rounded-md text-white/40 transition-colors hover:bg-white/10 hover:text-white"><X className="h-3.5 w-3.5" /></button>
            </div>
            <div key={step}>
              <Rise delay={0.05} className="mt-2 font-display text-[16px] font-semibold tracking-[-0.03em]">{t.steps[TARGETS[step]][0]}</Rise>
              <Rise delay={0.12} className="mt-1.5 text-[13px] leading-relaxed text-white/60">{t.steps[TARGETS[step]][1]}</Rise>
            </div>
            <div className="mt-5 flex items-center justify-between">
              <button onClick={back} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] text-white/50 transition-colors hover:text-white"><ArrowLeft className="h-3.5 w-3.5" />{t.back}</button>
              <button onClick={next} autoFocus className="group inline-flex outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black h-8 items-center gap-1.5 rounded-md bg-white px-3.5 text-[13px] font-medium text-black transition-opacity hover:opacity-90">
                {t.next}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>,
    document.body
  );
}
