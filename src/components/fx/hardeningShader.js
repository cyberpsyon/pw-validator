// "The page hardens": a lattice behind the whole page that reads the live
// result. Weak: sparse, broken, flickering red-amber lines. Strong: a dense,
// aligned, calm teal crystal with a slow shimmer. uIdle (no password) gives a
// neutral slow lattice. uPending sweeps a scan line while the breach check
// runs; uPulse ripples from the field on each keystroke.

export const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform float uStrength;  // 0..1, eased
uniform float uFail;      // 0..1, eased (hard-fail / breached)
uniform float uIdle;      // 0..1, eased
uniform float uPending;   // 0..1, eased
uniform float uPulse;     // seconds since last keystroke
uniform vec2 uOrigin;     // 0..1, where the field sits

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// Distance to the edges of a hex cell (pointy-top), plus the cell id.
vec4 hexCell(vec2 p) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 h = s * 0.5;
  vec2 a = mod(p, s) - h;
  vec2 b = mod(p - h, s) - h;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 id = p - g;
  vec2 q = abs(g);
  float edge = 0.5 - max(dot(q, normalize(vec2(1.0, 1.7320508))), q.x);
  return vec4(edge, id, 0.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float t = uTime;

  float strong = clamp(uStrength, 0.0, 1.0) * (1.0 - uIdle);
  float weak = (1.0 - strong) * (1.0 - uIdle);

  // Density rises with strength; weak lattices also wobble.
  float scale = mix(7.0, 16.0, strong) * mix(1.0, 0.8, uIdle);
  vec2 q = p * scale;
  q += weak * 0.18 * vec2(sin(q.y * 1.3 + t * 1.7), cos(q.x * 1.1 - t * 1.3));
  vec4 c = hexCell(q);
  float edge = c.x;
  float n = hash(c.yz);

  // Weak: many edges missing, and some flicker.
  float keep = step(mix(0.62, 0.0, strong) * (1.0 - uIdle * 0.6), n);
  float flick = mix(1.0, 0.45 + 0.55 * step(0.5, hash(c.yz + floor(t * 7.0))), weak * step(0.75, n));
  float line = smoothstep(0.045, 0.0, edge) * keep * flick;
  float glow = smoothstep(0.16, 0.0, edge) * 0.25 * keep;

  vec3 teal = vec3(0.145, 0.76, 0.627);
  vec3 mint = vec3(0.31, 0.87, 0.75);
  vec3 red = vec3(1.0, 0.33, 0.47);
  vec3 amber = vec3(1.0, 0.62, 0.2);
  vec3 idleTone = vec3(0.35, 0.45, 0.55);
  vec3 weakTone = mix(amber, red, clamp(uFail + weak * 0.4, 0.0, 1.0));
  vec3 tone = mix(weakTone, teal, strong);
  tone = mix(tone, idleTone, uIdle);

  // Strong crystals shimmer along a slow diagonal band.
  float band = smoothstep(0.35, 0.0, abs(fract((p.x + p.y) * 0.35 - t * 0.04) - 0.5));
  vec3 col = tone * (line * 0.55 + glow) + mint * line * band * strong * 0.55;

  // Breach scan line while the check is pending.
  float scanY = fract(t * 0.25);
  col += mint * uPending * smoothstep(0.012, 0.0, abs(uv.y - (1.0 - scanY))) * 0.6;

  // Keystroke ripple from the field.
  vec2 o = vec2(uOrigin.x * asp, uOrigin.y);
  float r = length(p - o);
  float front = uPulse * 1.1;
  col += tone * smoothstep(0.03, 0.0, abs(r - front)) * (1.0 - smoothstep(0.0, 1.2, uPulse)) * 0.8;

  float vig = smoothstep(1.35, 0.15, length((uv - vec2(0.5, 0.62)) * vec2(1.0, 1.15)));
  // Idle stays quiet so the page reads; the lattice speaks up once typing.
  col *= vig * mix(1.0, 0.45, uIdle);
  float a = clamp(max(col.r, max(col.g, col.b)) * 1.3, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}
`;
