import { useEffect, useRef } from 'react';
import { VERT, FRAG } from './hardeningShader.js';
import { prefersReducedMotion } from '../../lib/fx.js';

// Fixed full-page WebGL lattice that hardens with the password (pattern from
// CertRx's ReasoningField and cyberpsyon.com's HeroScene).
// - aria-hidden decoration; the CSS grid and aurora stay underneath, so a
//   missing GPU, a failed shader or a lost context changes nothing else.
// - Wide screens only; renders while the tab is visible; resolution adapts.
// - Reduced motion: one still frame whenever the inputs change.
// Props: strength (0..1, or null when the field is empty), fail, pending,
// pulse (a counter bumped on each keystroke), origin (element to ripple from).

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('HardeningField shader:', gl.getShaderInfoLog(sh));
    return null;
  }
  return sh;
}

export function HardeningField({ strength, fail, pending, pulse, originRef }) {
  const canvasRef = useRef(null);
  const live = useRef({ strength, fail, pending });
  const api = useRef(null);

  useEffect(() => {
    live.current = { strength, fail, pending };
    api.current?.wake();
  }, [strength, fail, pending]);
  useEffect(() => { if (pulse) api.current?.pulse(); }, [pulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, alpha: true, powerPreference: 'low-power' });
    if (!gl) return undefined;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return undefined;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uRes', 'uTime', 'uStrength', 'uFail', 'uIdle', 'uPending', 'uPulse', 'uOrigin'].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

    const reduce = prefersReducedMotion();
    const s = { scale: Math.min(window.devicePixelRatio || 1, 1.25), cur: { strength: 0, fail: 0, idle: 1, pending: 0 }, pulseAt: -10, t0: performance.now(), raf: 0, visible: !document.hidden, slow: 0, settle: 0 };

    function resize() {
      const w = Math.max(1, Math.round(window.innerWidth * s.scale));
      const h = Math.max(1, Math.round(window.innerHeight * s.scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    function targets() {
      const l = live.current;
      return {
        strength: l.strength == null ? 0 : l.strength,
        fail: l.fail ? 1 : 0,
        idle: l.strength == null ? 1 : 0,
        pending: l.pending ? 1 : 0,
      };
    }

    function draw(now, k) {
      const tg = targets();
      let moving = false;
      for (const key of Object.keys(tg)) {
        const d = tg[key] - s.cur[key];
        s.cur[key] += d * k;
        if (Math.abs(d) > 0.002) moving = true;
      }
      const time = reduce ? 20 : (now - s.t0) / 1000;
      const o = originRef?.current?.getBoundingClientRect();
      const ox = o ? (o.left + o.width / 2) / window.innerWidth : 0.5;
      const oy = o ? 1 - (o.top + o.height / 2) / window.innerHeight : 0.6;
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uStrength, s.cur.strength);
      gl.uniform1f(U.uFail, s.cur.fail);
      gl.uniform1f(U.uIdle, s.cur.idle);
      gl.uniform1f(U.uPending, s.cur.pending);
      gl.uniform1f(U.uPulse, reduce ? 10 : (now - s.pulseAt) / 1000);
      gl.uniform2f(U.uOrigin, ox, oy);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return moving;
    }

    let last = performance.now();
    function loop(now) {
      s.raf = 0;
      if (!s.visible) return;
      const dt = now - last;
      last = now;
      if (dt > 40) s.slow += 1; else s.slow = Math.max(0, s.slow - 1);
      if (s.slow > 20 && s.scale > 0.5) { s.scale *= 0.8; s.slow = 0; resize(); }
      draw(now, 0.04);
      s.raf = requestAnimationFrame(loop);
    }
    function wake() {
      if (reduce) {
        resize();
        // Jump straight to the new state for the still frame.
        draw(performance.now(), 1);
        return;
      }
      if (!s.raf && s.visible) s.raf = requestAnimationFrame(loop);
    }

    resize();
    canvas.classList.add('is-ready');
    wake();

    const onResize = () => { resize(); if (reduce) draw(performance.now(), 1); };
    window.addEventListener('resize', onResize);
    const onVis = () => { s.visible = !document.hidden; wake(); };
    document.addEventListener('visibilitychange', onVis);
    const onLost = (e) => { e.preventDefault(); canvas.classList.remove('is-ready'); cancelAnimationFrame(s.raf); s.visible = false; };
    canvas.addEventListener('webglcontextlost', onLost);

    api.current = {
      wake,
      pulse() { s.pulseAt = performance.now(); wake(); },
    };

    return () => {
      api.current = null;
      cancelAnimationFrame(s.raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
    };
  }, [originRef]);

  return <canvas ref={canvasRef} className="hardening-field" aria-hidden="true" />;
}
