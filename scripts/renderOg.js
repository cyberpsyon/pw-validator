// Renders public/og.png (1200x630) for link previews. Run: npm run og
// Blueprint Glass look: dark grid, teal aurora, corner brackets, the lock
// tile and wordmark, and the Strength Reactor dial.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFileSync } from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Inlined as data URLs: setContent pages cannot load file:// fonts.
const font = (file) => 'data:font/woff2;base64,' + readFileSync(path.join(root, 'public/fonts', file)).toString('base64');

const SIZE = 300, C = 150, R = 122;
const score = 84;
const polar = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
const arc = (r, a0, a1) => { const [x0, y0] = polar(r, a0); const [x1, y1] = polar(r, a1); return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
const ticks = Array.from({ length: 100 }, (_, i) => {
  const [x0, y0] = polar(R + 12, i * 3.6); const [x1, y1] = polar(R + (i % 10 ? 17 : 22), i * 3.6);
  return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${i < score ? '#25c2a0' : 'rgba(226,232,240,0.18)'}" stroke-width="${i % 10 ? 1.2 : 1.8}"/>`;
}).join('');
const weights = [10, 5, 5, 5, 5, 20, 50];
const earned = [10, 5, 5, 5, 5, 20, 34];
let a = 0;
const segs = weights.map((w, i) => {
  const a0 = a + 1.1, a1 = a + w * 3.6 - 1.1, f = a0 + (a1 - a0) * (earned[i] / w);
  a += w * 3.6;
  return `<path d="${arc(94, a0, a1)}" stroke="rgba(226,232,240,0.08)" stroke-width="14" fill="none"/><path d="${arc(94, a0, f)}" stroke="#25c2a0" stroke-opacity="0.85" stroke-width="14" fill="none"/>`;
}).join('');
const [hx, hy] = polar(R, score * 3.6);
const lock = (fill, hole) => `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="${fill}" stroke-width="2.4" stroke-linecap="round"/><rect x="4.5" y="10.5" width="15" height="11" rx="2.6" fill="${fill}"/><circle cx="12" cy="15.2" r="1.7" fill="${hole}"/><rect x="11.15" y="15.4" width="1.7" height="3.4" rx="0.85" fill="${hole}"/></svg>`;

const html = `<!doctype html><html><head><style>
@font-face{font-family:'Mona Sans';font-weight:200 900;font-stretch:75% 125%;src:url(${font('mona-sans-var.woff2')}) format('woff2')}
@font-face{font-family:'Martian Mono';font-weight:100 800;font-stretch:75% 112.5%;src:url(${font('martian-mono-var.woff2')}) format('woff2')}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;position:relative;overflow:hidden;color:#e2e8f0;font-family:'Mona Sans',sans-serif;display:flex;align-items:center;padding:0 90px;gap:60px;
background:radial-gradient(700px 420px at 8% -10%,rgba(37,194,160,0.22),transparent 60%),radial-gradient(600px 400px at 100% 40%,rgba(96,165,250,0.12),transparent 60%),linear-gradient(rgba(226,232,240,0.035) 1px,transparent 1px) 0 0/60px 60px,linear-gradient(90deg,rgba(226,232,240,0.035) 1px,transparent 1px) 0 0/60px 60px,#070c14}
.b{position:absolute;background:#25c2a0}
.brand{display:flex;align-items:center;gap:12px;margin-bottom:34px}
.tile{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,#4fddbf,#25c2a0 55%,#1a8870);box-shadow:0 8px 24px -8px rgba(37,194,160,.9)}
.word{font-weight:750;font-stretch:118%;font-size:26px;letter-spacing:-0.03em}
h1{font-size:74px;line-height:1;font-weight:780;font-stretch:118%;letter-spacing:-0.015em}
h1 span{background:linear-gradient(100deg,#e2fff8,#4fddbf 45%,#25c2a0 80%);-webkit-background-clip:text;color:transparent}
p{font-size:22px;color:#8892a4;margin-top:26px;line-height:1.5;max-width:600px}
.url{font-family:'Martian Mono',monospace;font-stretch:87.5%;font-size:17px;color:#25c2a0;margin-top:34px;letter-spacing:0.12em;text-transform:uppercase}
.dial{position:relative;width:330px;height:330px;flex:none;display:grid;place-items:center;filter:drop-shadow(0 0 40px rgba(37,194,160,.35))}
.dial svg{position:absolute;inset:0}
.num{font-weight:800;font-stretch:120%;font-size:84px;line-height:1;background:linear-gradient(180deg,#fff,#4fddbf 130%);-webkit-background-clip:text;color:transparent;text-align:center}
.rt{margin-top:10px;font-weight:750;font-stretch:120%;font-size:14px;letter-spacing:.16em;color:#25c2a0;border:1px solid rgba(37,194,160,.5);border-radius:999px;padding:5px 14px;display:inline-block}
.c{text-align:center}
</style></head><body>
<div class="b" style="left:0;top:0;width:150px;height:14px"></div><div class="b" style="left:0;top:0;width:14px;height:150px"></div>
<div class="b" style="right:0;bottom:0;width:150px;height:14px"></div><div class="b" style="right:0;bottom:0;width:14px;height:150px"></div>
<div><div class="brand"><span class="tile">${lock('#04140f', '#25c2a0')}</span><span class="word">Password Validator</span></div>
<h1>How strong is your <span>password</span>?</h1>
<p>Audit against 850M+ breached passwords and modern cracking benchmarks. Runs in your browser. Nothing stored.</p>
<div class="url">password.cyberpsyon.com</div></div>
<div class="dial"><svg viewBox="0 0 ${SIZE} ${SIZE}" width="330" height="330">${ticks}
<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="rgba(226,232,240,0.07)" stroke-width="12"/>
<path d="${arc(R, 0, score * 3.6)}" fill="none" stroke="#4fddbf" stroke-width="12" stroke-linecap="round"/>
<circle cx="${hx}" cy="${hy}" r="5.5" fill="#fff"/>${segs}</svg>
<div class="c"><div class="num">${score}</div><div class="rt">STRONG</div></div></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, 'public/og.png') });
await browser.close();
console.log('wrote public/og.png');
