// Runs axe-core + visual screenshots against a running preview server, with
// the production CSP from public/_headers injected so violations surface.
//   npm run build && npm run preview   (in another shell)
//   npm run a11y
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173';
const OUT = process.env.SHOT_DIR ?? path.join(process.cwd(), '.superpowers', 'shots');
mkdirSync(OUT, { recursive: true });

const csp = readFileSync('public/_headers', 'utf8')
  .split('\n').find(l => l.trim().startsWith('Content-Security-Policy:'))
  .split(':').slice(1).join(':').trim();

const browser = await chromium.launch();
const problems = [];

for (const theme of ['dark', 'light']) {
  for (const width of [1280, 360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
    await ctx.addInitScript(t => localStorage.setItem('pv-theme', JSON.stringify(t)), theme);
    const page = await ctx.newPage();
    const tag = `${theme}-${width}`;

    // Inject the production CSP on the document response.
    await page.route(BASE + '/', async route => {
      const res = await route.fetch();
      const headers = { ...res.headers(), 'content-security-policy': csp };
      await route.fulfill({ response: res, headers });
    });
    page.on('console', msg => {
      if (msg.type() === 'error') problems.push(`[${tag}] console: ${msg.text()}`);
    });
    page.on('pageerror', err => problems.push(`[${tag}] pageerror: ${err.message}`));

    await page.goto(BASE + '/');
    await page.waitForSelector('#pw');
    await page.screenshot({ path: path.join(OUT, `${tag}-empty.png`), fullPage: true });
    await audit(page, `${tag}-empty`);

    await page.fill('#pw', 'correct-horse-battery-staple');
    await page.waitForSelector('.results');
    await page.waitForFunction(() => document.querySelector('.results')?.getAttribute('aria-busy') === 'false', null, { timeout: 15000 })
      .catch(() => problems.push(`[${tag}] breach check never completed (network?)`));
    await page.screenshot({ path: path.join(OUT, `${tag}-results.png`), fullPage: true });
    await audit(page, `${tag}-results`);

    if (width === 1280) {
      // PNG export exercises html-to-image under the CSP.
      const dl = page.waitForEvent('download', { timeout: 10000 }).catch(() => null);
      await page.getByRole('button', { name: /download png/i }).click();
      if (!(await dl)) problems.push(`[${tag}] download png produced no download`);
    }
    await ctx.close();
  }
}

async function audit(page, label) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter(v => ['serious', 'critical'].includes(v.impact));
  for (const v of serious) {

    problems.push(`[${label}] axe ${v.impact}: ${v.id} — ${v.help} (${v.nodes.length} nodes: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')})`);
  }
  const minor = violations.length - serious.length;
  console.log(`${label}: ${serious.length} serious/critical, ${minor} minor/moderate`);
}

await browser.close();
if (problems.length) { console.log('\nProblems:'); for (const p of problems) console.log(' -', p); }
console.log(`\nScreenshots in ${OUT}`);
process.exit(problems.length ? 1 : 0);
