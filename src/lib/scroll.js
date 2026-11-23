import { useEffect } from "react";
import Lenis from "lenis";

let lenis = null;

// Smooth wheel scrolling on the public site (native scroll underneath, so sticky + useScroll keep working).
export function useSmoothScroll(enabled) {
  useEffect(() => {
    if (!enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis = new Lenis({ duration: 1.25, easing: (t) => 1 - Math.pow(1 - t, 4), wheelMultiplier: 0.95 });
    let raf;
    const loop = (time) => { lenis?.raf(time); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const onClick = (e) => {
      const a = e.target.closest?.('a[href*="#"]');
      if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      const el = document.querySelector(url.hash);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -96 });
    };
    document.addEventListener("click", onClick);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("click", onClick); lenis.destroy(); lenis = null; };
  }, [enabled]);
}

export const scrollToY = (y) => (lenis ? lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: "smooth" }));
export const pauseScroll = (on) => (on ? lenis?.stop() : lenis?.start());

/** Called by the page transition once the old page is covered: jump to the top (or to #hash). */
export function resetScroll() {
  const go = () => {
    const el = location.hash && document.querySelector(location.hash);
    const y = el ? el.getBoundingClientRect().top + scrollY - 96 : 0;
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  };
  go();
  if (location.hash) setTimeout(go, 120);
}
