import { rand, pick } from "./format";

export const reduceMotion = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = typeof matchMedia !== "undefined" && matchMedia("(pointer: fine)").matches;

export function toast(msg) {
  window.dispatchEvent(new CustomEvent("dx:toast", { detail: msg }));
}

// Confetti burst from an element
export function burst(el) {
  if (reduceMotion || !el) return;
  const r = el.getBoundingClientRect();
  const colors = ["#d7ff3a", "#3dffa2", "#9b7bff", "#ff4f8b", "#ffffff"];
  for (let i = 0; i < 32; i++) {
    const s = document.createElement("span");
    const size = rand(4, 9);
    Object.assign(s.style, {
      position: "fixed", left: r.left + r.width / 2 + "px", top: r.top + r.height / 2 + "px",
      width: size + "px", height: size * rand(0.4, 1) + "px", background: pick(colors),
      borderRadius: Math.random() < 0.5 ? "50%" : "2px", zIndex: 300, pointerEvents: "none",
    });
    document.body.appendChild(s);
    const a = rand(-Math.PI, 0), v = rand(100, 280);
    s.animate([
      { transform: "translate(-50%,-50%) rotate(0)", opacity: 1 },
      { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v + 160}px) rotate(${rand(-540, 540)}deg)`, opacity: 0 },
    ], { duration: rand(900, 1300), easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = () => s.remove();
  }
}

// Page-wide pointer effects: spotlight, .tilt and .magnetic (delegated, so they work for any rendered element)
export function installPointerFx() {
  if (!finePointer) return () => {};
  const root = document.documentElement;
  let tiltEl = null, magEl = null;

  const resetTilt = () => {
    if (!tiltEl) return;
    tiltEl.style.transition = "transform .8s cubic-bezier(.16,1,.3,1), border-color .4s";
    tiltEl.style.transform = "";
    tiltEl = null;
  };
  const resetMag = () => { if (magEl) { magEl.style.transform = ""; magEl = null; } };

  const onMove = (e) => {
    root.style.setProperty("--mx", e.clientX + "px");
    root.style.setProperty("--my", e.clientY + "px");
    if (reduceMotion) return;

    const t = e.target.closest?.(".tilt");
    if (t !== tiltEl) { resetTilt(); if (t) { tiltEl = t; t.style.transition = "transform .18s ease-out, border-color .4s"; } }
    if (tiltEl) {
      const r = tiltEl.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const max = tiltEl.dataset.tilt ? +tiltEl.dataset.tilt : 6;
      tiltEl.style.transform = `perspective(1000px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg)`;
      tiltEl.style.setProperty("--sx", x * 100 + "%");
      tiltEl.style.setProperty("--sy", y * 100 + "%");
    }

    const m = e.target.closest?.(".magnetic");
    if (m !== magEl) { resetMag(); magEl = m; }
    if (magEl) {
      const r = magEl.getBoundingClientRect();
      magEl.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.16}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
    }
  };
  const onLeave = () => { resetTilt(); resetMag(); };

  addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  return () => { removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", onLeave); };
}
