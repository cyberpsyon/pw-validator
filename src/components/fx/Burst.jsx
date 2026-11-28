import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../../lib/fx.js";

// One celebratory particle burst (teal and mint sparks with gravity) on a
// strong session. Canvas, aria-hidden, skipped for reduced motion.
export default function Burst({ fire }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!fire || !canvas || prefersReducedMotion()) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const colors = ["#25c2a0", "#4fddbf", "#e2fff8", "#60a5fa", "#34d399"];
    const parts = Array.from({ length: 90 }, () => {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 6;
      return {
        x: w / 2,
        y: h * 0.45,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 3,
        r: 1 + Math.random() * 2.6,
        c: colors[(Math.random() * colors.length) | 0],
        life: 1,
        decay: 0.008 + Math.random() * 0.012,
      };
    });
    let raf;
    const step = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (const p of parts) {
        if (p.life <= 0) continue;
        alive++;
        p.vy += 0.12;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.c;
        ctx.shadowColor = p.c;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (alive) raf = requestAnimationFrame(step);
    };
    const start = setTimeout(() => (raf = requestAnimationFrame(step)), 700);
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(raf);
    };
  }, [fire]);
  return <canvas ref={ref} className="burst" aria-hidden="true" />;
}
