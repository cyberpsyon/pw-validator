// Motion layer (port of cyberpsyon.com's reveal client module, no framework).
//
// - Scroll reveals: [data-reveal] fade, rise and unblur into view. Elements
//   already on screen show at once; with reduced motion nothing is hidden.
// - Pointer: [data-spotlight] gets --mx/--my for a radial glow, [data-tilt]
//   gets --rx/--ry/--px/--py for a 3D lean and foil sheen, [data-magnetic]
//   leans a few px toward a fine pointer.
// - Scroll: --scroll (0..1) on <html> drives the header progress hairline.
// - Screen changes: withViewTransition() wraps a state update in the View
//   Transitions API when available.
import { flushSync } from "react-dom";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let observer;

// Call after a screen renders. Safe to call often: it only picks up
// [data-reveal] nodes that are not yet revealed.
export function scanReveals() {
  if (typeof document === "undefined") return;
  const els = document.querySelectorAll("[data-reveal]:not(.reveal-in)");
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("reveal-in"));
    return;
  }
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );
  }
  els.forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("reveal-in");
    else observer.observe(el);
  });
  document.documentElement.classList.add("reveal-ready");
}

let installed = false;

export function installFx() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(pointer: fine)");
  const root = document.documentElement;

  let scrollQueued = false;
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty("--scroll", max > 0 ? (window.scrollY / max).toFixed(4) : "0");
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  let magnet = null;
  let tilted = null;
  const releaseMagnet = () => {
    if (magnet) magnet.style.translate = "";
    magnet = null;
  };
  const releaseTilt = () => {
    if (tilted) {
      tilted.style.setProperty("--rx", "0deg");
      tilted.style.setProperty("--ry", "0deg");
      tilted.classList.remove("is-tilting");
    }
    tilted = null;
  };

  document.addEventListener(
    "pointermove",
    (e) => {
      if (!(e.target instanceof Element)) return;
      const spot = e.target.closest("[data-spotlight]");
      if (spot && fine.matches) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
      if (reduce.matches || !fine.matches) return;

      const t = e.target.closest("[data-tilt]");
      if (t !== tilted) releaseTilt();
      if (t && !t.disabled) {
        tilted = t;
        const r = t.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        t.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
        t.style.setProperty("--ry", `${((px - 0.5) * 11).toFixed(2)}deg`);
        t.style.setProperty("--px", `${(px * 100).toFixed(1)}%`);
        t.style.setProperty("--py", `${(py * 100).toFixed(1)}%`);
        t.classList.add("is-tilting");
      }

      const m = e.target.closest("[data-magnetic]");
      if (m !== magnet) releaseMagnet();
      if (m) {
        magnet = m;
        const r = m.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        m.style.translate = `${(dx * 5).toFixed(2)}px ${(dy * 4).toFixed(2)}px`;
      }
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", () => {
    releaseMagnet();
    releaseTilt();
  });
  window.addEventListener("blur", () => {
    releaseMagnet();
    releaseTilt();
  });
}

// Run a state update inside a view transition. React must commit inside the
// callback, so the update is flushed synchronously. `back` flips the slide
// direction. Falls back to a plain call without support or with reduced
// motion. Never throws: a failed transition still applies the update.
export function withViewTransition(update, { back = false } = {}) {
  if (typeof document === "undefined" || !document.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }
  const root = document.documentElement;
  root.classList.toggle("vt-back", back);
  try {
    const vt = document.startViewTransition(() => {
      flushSync(update);
    });
    // A skipped transition rejects these; the update itself still applied.
    vt.ready.catch(() => {});
    vt.updateCallbackDone.catch(() => {});
    vt.finished.then(
      () => root.classList.remove("vt-back"),
      () => root.classList.remove("vt-back")
    );
  } catch {
    update();
  }
}
