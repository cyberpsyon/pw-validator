import { useEffect, useRef, useState } from 'react';
import { ruleSegments, ratingTone } from '../../lib/reactor.js';
import { useTween } from '../../hooks/useTween.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import Burst from '../fx/Burst.jsx';

const SIZE = 300;
const C = SIZE / 2;
const R_OUT = 122; // score arc
const R_IN = 94; // rule segments
const GAP = 2.2; // degrees between rule segments

function polar(r, deg) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function arcPath(r, a0, a1) {
  if (a1 - a0 <= 0.01) return '';
  const [x0, y0] = polar(r, a0);
  const [x1, y1] = polar(r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

// Damped spring toward `target` (overshoots, then settles): the needle feel
// of an analog meter. Snaps when motion is reduced.
function useSpring(target, enabled) {
  const [v, setV] = useState(enabled ? 0 : target);
  const st = useRef({ x: enabled ? 0 : target, vel: 0, raf: 0 });
  useEffect(() => {
    if (!enabled) {
      st.current.x = target;
      return undefined;
    }
    const s = st.current;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const force = (target - s.x) * 120 - s.vel * 13;
      s.vel += force * dt;
      s.x += s.vel * dt;
      setV(s.x);
      if (Math.abs(target - s.x) > 0.05 || Math.abs(s.vel) > 0.05) s.raf = requestAnimationFrame(tick);
      else {
        s.x = target;
        setV(target);
      }
    };
    cancelAnimationFrame(s.raf);
    s.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(s.raf);
  }, [target, enabled]);
  return enabled ? v : target;
}

// The Strength Reactor: an instrument dial. Outer ring = the 0-100 score with
// a glowing comet head on a spring; inner ring = the seven scoring rules,
// each segment sized by its real weight and lit when earned. Decorative;
// ScoreDisplay announces the score in text.
export function Reactor({ result, idle = false }) {
  const reduced = useReducedMotion();
  const score = idle ? 0 : result?.score ?? 0;
  const shown = Math.round(useTween(score, 900, !reduced));
  const needle = useSpring(score, !reduced && !idle);
  const tone = idle ? 'idle' : ratingTone(result?.rating);
  const segs = ruleSegments(idle ? null : result);

  // Fire the burst when the rating climbs into STRONG or EXCELLENT.
  const [burst, setBurst] = useState(0);
  const prevTone = useRef(tone);
  useEffect(() => {
    if (tone === 'good' && prevTone.current !== 'good') setBurst((b) => b + 1);
    prevTone.current = tone;
  }, [tone]);

  const head = Math.max(0, Math.min(100, needle)) * 3.6;
  const [hx, hy] = polar(R_OUT, Math.max(head, 0.5));
  // Segment geometry: each rule spans weight * 3.6 degrees, in order.
  const geo = [];
  let start = 0;
  for (const s of segs) {
    const a0 = start + GAP / 2;
    const a1 = start + s.weight * 3.6 - GAP / 2;
    const fillTo = a0 + (a1 - a0) * (s.state === 'partial' ? s.earned / s.weight : 1);
    geo.push({ ...s, a0, a1, fillTo });
    start += s.weight * 3.6;
  }

  return (
    <div className={`reactor tone-${tone}${idle ? ' is-idle' : ''}${result?.hardFail && !idle ? ' is-fail' : ''}`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="reactor-svg" aria-hidden="true">
        <defs>
          <linearGradient id="rx-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--tone-a)" />
            <stop offset="100%" stopColor="var(--tone-b)" />
          </linearGradient>
          <radialGradient id="rx-core" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="var(--tone-b)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--tone-b)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R_IN - 14} fill="url(#rx-core)" className="rx-core" />
        {/* 100 ticks; every tenth is long. Ticks under the score light up. */}
        <g className="rx-ticks">
          {Array.from({ length: 100 }, (_, i) => {
            const long = i % 10 === 0;
            const [x0, y0] = polar(R_OUT + 12, i * 3.6);
            const [x1, y1] = polar(R_OUT + (long ? 22 : 17), i * 3.6);
            return (
              <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} className={`${long ? 'is-long' : ''}${i < shown ? ' is-lit' : ''}`} />
            );
          })}
        </g>
        <circle cx={C} cy={C} r={R_OUT} className="rx-track" />
        <path d={arcPath(R_OUT, 0, head)} className="rx-arc" />
        {!idle && head > 0.6 && (
          <g className="rx-head">
            <circle cx={hx} cy={hy} r="11" className="rx-head-glow" />
            <circle cx={hx} cy={hy} r="5.5" className="rx-head-dot" />
          </g>
        )}
        <g className="rx-segs">
          {geo.map((s) => (
            <g key={s.key} className={`rx-seg is-${s.state}`}>
              <path d={arcPath(R_IN, s.a0, s.a1)} className="rx-seg-track" />
              {(s.state === 'earned' || s.state === 'partial') && <path d={arcPath(R_IN, s.a0, s.fillTo)} className="rx-seg-fill" />}
              {s.state === 'pending' && <path d={arcPath(R_IN, s.a0, s.a1)} className="rx-seg-scan" pathLength="1" />}
            </g>
          ))}
        </g>
      </svg>
      <div className="reactor-center">
        <span className="rx-score">{idle ? '00' : shown}</span>
        <span className="rx-of">/ 100</span>
        <span className="rx-rating" key={idle ? 'idle' : result?.rating}>
          {idle ? 'Awaiting' : result?.rating}
        </span>
      </div>
      <Burst fire={burst} />
    </div>
  );
}
