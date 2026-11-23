import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useLocation, useOutlet } from "react-router-dom";
import { useT } from "../i18n";
import { LogoMark } from "./Logo";
import { EASE, EASE_IN_OUT } from "../lib/ui";

const COVER = 620; // ms: panel wipes up over the old page
const HOLD = 140; // ms: beat on the full panel before the swap shows
const REVEAL = 900; // ms: panel lifts off the new page

/** Name of the page a path leads to, shown on the panel. */
function useRouteLabel(p) {
  const n = useT().v3.nav;
  if (p === "/") return n.home;
  if (p.startsWith("/bots/arbitrage")) return n.arb;
  if (p.startsWith("/bots/copy")) return n.copy;
  if (p.startsWith("/demo")) return n.demo;
  if (p.startsWith("/tools")) return n.tools;
  if (p.startsWith("/pricing")) return n.pricing;
  if (p.startsWith("/login")) return n.login;
  if (p.startsWith("/signup")) return n.signup;
  if (p.startsWith("/app")) return n.dashboard;
  return "Dexoryn";
}

/**
 * Holds on to the location that is on screen while a transition plays.
 * Every phase change runs on a timer, so the overlay can never get stuck waiting for an animation callback.
 * `keyOf(location)` decides when a move needs the full transition (different key) or swaps in place (same key).
 */
export function useStagedLocation(keyOf, onSwap) {
  const location = useLocation();
  const [shown, setShown] = useState(location);
  const [phase, setPhase] = useState("idle"); // idle | cover | reveal
  const [run, setRun] = useState(0);
  const shownRef = useRef(location);
  const phaseRef = useRef("idle");
  const go = (p) => { phaseRef.current = p; setPhase(p); };
  const show = (l) => { shownRef.current = l; setShown(l); };

  useEffect(() => {
    const timers = [];
    const later = (ms, f) => timers.push(setTimeout(f, ms));
    if (keyOf(location) === keyOf(shownRef.current)) {
      show(location);
      if (phaseRef.current !== "idle") { go("reveal"); later(REVEAL, () => go("idle")); }
    } else {
      if (phaseRef.current !== "cover") { setRun((r) => r + 1); go("cover"); }
      later(COVER + HOLD, () => { show(location); onSwap?.(); go("reveal"); });
      later(COVER + HOLD + REVEAL, () => go("idle"));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  return { shown, phase, run, target: location };
}

/** Full-screen panel: wipes up, shows where you're going, then lifts away. */
export function Curtain({ phase, run, to }) {
  const name = useRouteLabel(to);
  if (phase === "idle") return null;
  const covering = phase === "cover";
  return (
    <div key={run} className="pointer-events-auto fixed inset-0 z-[100]" aria-hidden="true">
      <motion.div
        initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
        animate={covering ? { clipPath: "inset(0% 0% 0% 0%)" } : { clipPath: "inset(0% 0% 100% 0%)" }}
        transition={{ duration: covering ? COVER / 1000 : (REVEAL - 150) / 1000, ease: EASE_IN_OUT }}
        className="absolute inset-0 overflow-hidden bg-[hsl(240_5%_6%)] text-white"
      >
        {/* faint scan grid gives the panel some depth */}
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_70%)]" />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={covering ? { opacity: 1, y: 0 } : { opacity: 0, y: -40 }}
          transition={{ duration: covering ? 0.55 : 0.35, ease: EASE, delay: covering ? 0.22 : 0 }}
          className="absolute inset-0 grid place-items-center"
        >
          <div className="flex flex-col items-center gap-5">
            <div className="relative h-10 w-10">
              <motion.span initial={{ x: -18, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE, delay: 0.25 }} className="absolute inset-0 [clip-path:inset(0_50%_0_0)]"><LogoMark size={40} /></motion.span>
              <motion.span initial={{ x: 18, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE, delay: 0.3 }} className="absolute inset-0 [clip-path:inset(0_0_0_50%)]"><LogoMark size={40} /></motion.span>
            </div>
            <div className="overflow-hidden">
              <motion.div initial={{ y: "100%" }} animate={{ y: "0%" }} transition={{ duration: 0.6, ease: EASE, delay: 0.32 }} className="font-display text-2xl font-semibold tracking-[-0.03em] md:text-3xl">{name}</motion.div>
            </div>
            <div className="h-px w-40 overflow-hidden bg-white/10">
              <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: (COVER + HOLD) / 1000, ease: [0.65, 0, 0.35, 1] }} className="h-full origin-left bg-[hsl(var(--primary))]" />
            </div>
          </div>
        </motion.div>
      </motion.div>
      {/* accent edge that rides the top of the panel */}
      <motion.div
        initial={{ top: "100%" }}
        animate={covering ? { top: "0%" } : { top: "0%", opacity: 0 }}
        transition={{ duration: covering ? COVER / 1000 : 0.2, ease: EASE_IN_OUT }}
        className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[hsl(var(--primary))] to-transparent"
      />
    </div>
  );
}

/** Wraps the page on screen; a new key rises in under the lifting panel. */
export function Stage({ k, first, children }) {
  return (
    <motion.div
      key={k}
      initial={first ? false : { opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: EASE, delay: 0.12 }}
    >
      {children}
    </motion.div>
  );
}

/** Dashboard tab content: swaps instantly and fades up. No exit phase, so nothing can wait on it. */
export function SoftOutlet({ className = "" }) {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <motion.div key={pathname} className={className} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
      {outlet}
    </motion.div>
  );
}
