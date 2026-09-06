// Renders public/og.png (1200x630) for link previews. Run: npm run og
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = (pkg, file) => 'file://' + path.join(root, 'node_modules/@fontsource', pkg, 'files', file);

const C = 2 * Math.PI * 90;
const score = 0.84;
const html = `<!doctype html><html><head><style>
@font-face{font-family:Inter;font-weight:700;src:url(${font('inter','inter-latin-700-normal.woff2')}) format('woff2')}
@font-face{font-family:'JetBrains Mono';font-weight:400;src:url(${font('jetbrains-mono','jetbrains-mono-latin-400-normal.woff2')}) format('woff2')}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background-color:#0A1220;background-image:linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px);background-size:52px 52px;color:#E8EDF4;font-family:Inter,sans-serif;display:flex;align-items:center;padding:0 96px;gap:72px}
h1{font-size:72px;line-height:1.05;font-weight:700;letter-spacing:-0.01em}
h1 span{color:#25C2A0}
p{font-family:'JetBrains Mono',monospace;font-size:22px;color:#8A93A6;margin-top:28px;line-height:1.5;max-width:620px}
.url{font-family:'JetBrains Mono',monospace;font-size:20px;color:#25C2A0;margin-top:40px;letter-spacing:0.08em}
</style></head><body>
<div><h1>How strong is your <span>password</span>?</h1>
<p>Audit against 850M+ breached passwords and modern cracking benchmarks. Runs in your browser. Nothing stored.</p>
<div class="url">password.cyberpsyon.com</div></div>
<svg viewBox="0 0 260 260" width="300" height="300">
<circle cx="130" cy="130" r="90" fill="none" stroke="#1A2238" stroke-width="32"/>
<circle cx="130" cy="130" r="90" fill="none" stroke="#25C2A0" stroke-width="28" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - score)}" transform="rotate(-90 130 130)"/>
<text x="130" y="122" text-anchor="middle" font-family="Inter" font-size="44" font-weight="700" fill="#E8EDF4">84</text>
<text x="130" y="148" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="#25C2A0" letter-spacing="4">STRONG</text>
</svg></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, 'public/og.png') });
await browser.close();
console.log('wrote public/og.png');
