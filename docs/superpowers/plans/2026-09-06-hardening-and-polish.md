# Hardening & Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden the live password validator (CSP/headers, self-hosted fonts, HIBP timeout+retry, idle/clipboard auto-clear) and polish UX (meta, theme init, worker preload, clear/Esc, jump-to-results, mobile/type, a11y).

**Architecture:** Static React 19 + Vite app on Cloudflare Pages. Security headers ship as `public/_headers`. New behaviour lives in small hooks (`useIdleClear`) and existing components; scoring libs are frozen. Tests: Vitest + RTL; visual/a11y checks via Playwright scripts.

**Tech Stack:** React 19, Vite 8, Vitest 4, @fontsource, Playwright, @axe-core/playwright, wrangler.

**Spec:** `docs/superpowers/specs/2026-09-06-hardening-and-polish-design.md`

## Global Constraints

- Do NOT modify `src/lib/validator.js`, `src/lib/validator-core.js`, `src/lib/generator.js`, `src/lib/eff_wordlist.js`.
- No inline `<script>` in `index.html` (CSP `script-src 'self'`).
- Font-family names stay `'Inter'` and `'JetBrains Mono'`.
- The user writes commits. Each task ends with "Checkpoint" listing files; do not run `git commit`.
- `npm run lint`, `npm test`, `npm run build` must stay green after every task.

---

### Task 1: Security headers + self-hosted fonts

**Files:**
- Create: `public/_headers`
- Modify: `src/main.jsx`, `src/App.css:8` (remove `@import`), `package.json`

- [ ] Step 1: `npm i @fontsource/inter @fontsource/jetbrains-mono`
- [ ] Step 2: In `src/main.jsx` add before the App import:
```js
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/700.css'
import '@fontsource/jetbrains-mono/400-italic.css'
```
- [ ] Step 3: Delete the `@import url('https://fonts.googleapis.com/...')` line in `src/App.css`.
- [ ] Step 4: Create `public/_headers` with the exact block from spec §1 (plus `/assets/*` immutable cache).
- [ ] Step 5: `npm run build && grep -c googleapis dist/assets/*.css` → expect 0; `ls dist/_headers`; `ls dist/assets/*.woff2 | wc -l` > 0.
- [ ] Checkpoint: `public/_headers src/main.jsx src/App.css package.json package-lock.json`

### Task 2: HIBP fetch hardening + retry

**Files:**
- Modify: `src/lib/hibp.js`, `src/hooks/useLiveValidation.js`, `src/components/App.jsx`
- Test: `src/lib/hibp.test.js`, `src/hooks/useLiveValidation.test.jsx`

**Interfaces:** `useLiveValidation` returns `{ result, phase, isEmpty, retry }`.

- [ ] Step 1: Write `src/lib/hibp.test.js`:
```js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkHIBP } from './hibp.js';

beforeEach(() => { vi.restoreAllMocks(); });

describe('checkHIBP', () => {
  it('passes hardened fetch options and parses a hit', async () => {
    // sha1('password') = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(
      'AAAA:1\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:42\r\n', { status: 200 }));
    const r = await checkHIBP('password');
    expect(r).toEqual({ count: 42 });
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.pwnedpasswords.com/range/5BAA6');
    expect(opts.referrerPolicy).toBe('no-referrer');
    expect(opts.cache).toBe('no-store');
    expect(opts.credentials).toBe('omit');
    expect(opts.signal).toBeInstanceOf(AbortSignal);
  });
  it('returns error when the request aborts', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((_u, { signal }) =>
      new Promise((_, rej) => signal.addEventListener('abort', () => rej(new DOMException('x', 'AbortError')))));
    vi.useFakeTimers();
    const p = checkHIBP('password');
    await vi.advanceTimersByTimeAsync(8000);
    expect(await p).toEqual({ count: null, error: true });
    vi.useRealTimers();
  });
});
```
- [ ] Step 2: `npx vitest run src/lib/hibp.test.js` → FAIL (opts undefined).
- [ ] Step 3: Implement in `hibp.js`: `const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), timeoutMs);` fetch with `{ headers:{'Add-Padding':'true'}, referrerPolicy:'no-referrer', cache:'no-store', credentials:'omit', signal: ctrl.signal }`; `finally { clearTimeout(t) }`. Signature `checkHIBP(password, { timeoutMs = 8000 } = {})`.
- [ ] Step 4: Test passes.
- [ ] Step 5: Add test to `useLiveValidation.test.jsx`: after done, `act(() => result.current.retry())`, advance timers, expect `checkHIBP` called twice.
- [ ] Step 6: Implement: `const [runKey, setRunKey] = useState(0)`; add `runKey` to effect deps; `const retry = useCallback(() => setRunKey(k => k + 1), [])`; return it.
- [ ] Step 7: In `App.jsx` `.hibp-warning` add `<button type="button" className="copy-btn" onClick={retry}>Retry breach check</button>`.
- [ ] Checkpoint: `src/lib/hibp.js src/lib/hibp.test.js src/hooks/useLiveValidation.js src/hooks/useLiveValidation.test.jsx src/components/App.jsx src/App.css`

### Task 3: Password input — clear button, Esc, PM-ignore attrs, warm worker

**Files:**
- Modify: `src/components/PasswordInput.jsx`, `src/lib/validatorClient.js`, `src/App.css`
- Test: `src/components/PasswordInput.test.jsx`

**Interfaces:** `validatorClient.warmValidator()`; `PasswordInput({ value, onChange })` unchanged.

- [ ] Step 1: Test:
```jsx
import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
vi.mock('../lib/validatorClient.js', () => ({ warmValidator: vi.fn() }));
import { PasswordInput } from './PasswordInput.jsx';
import { warmValidator } from '../lib/validatorClient.js';

it('clear button and Escape clear the field', () => {
  const onChange = vi.fn();
  render(<PasswordInput value="abc" onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: /clear password/i }));
  expect(onChange).toHaveBeenCalledWith('');
  fireEvent.keyDown(screen.getByLabelText('Password'), { key: 'Escape' });
  expect(onChange).toHaveBeenCalledTimes(2);
});
it('hides clear button when empty and warms the worker on focus', () => {
  render(<PasswordInput value="" onChange={() => {}} />);
  expect(screen.queryByRole('button', { name: /clear password/i })).toBeNull();
  fireEvent.focus(screen.getByLabelText('Password'));
  expect(warmValidator).toHaveBeenCalled();
});
it('carries password-manager ignore attributes', () => {
  render(<PasswordInput value="" onChange={() => {}} />);
  const f = screen.getByLabelText('Password');
  expect(f).toHaveAttribute('data-1p-ignore');
  expect(f).toHaveAttribute('data-lpignore', 'true');
  expect(f).toHaveAttribute('data-bwignore');
});
```
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement: export `warmValidator = () => { getWorker(); }` in validatorClient. In PasswordInput add `onFocus={warmValidator}`, `onKeyDown={e => { if (e.key === 'Escape') onChange(''); }}`, attrs, and `{value && <button type="button" className="clear-btn" aria-label="Clear password" onClick={() => onChange('')}>×</button>}` between input and reveal button. CSS: `.clear-btn` like `.reveal-btn` without right radius; `.reveal-btn` keeps rounded right.
- [ ] Step 4: Tests pass. Also in App.jsx: `useEffect(() => { const id = 'requestIdleCallback' in window ? requestIdleCallback(warmValidator) : setTimeout(warmValidator, 3000); return () => ('cancelIdleCallback' in window ? cancelIdleCallback(id) : clearTimeout(id)); }, [])`.
- [ ] Checkpoint: `src/components/PasswordInput.jsx src/components/PasswordInput.test.jsx src/lib/validatorClient.js src/components/App.jsx src/App.css`

### Task 4: Idle auto-clear + toast

**Files:**
- Create: `src/hooks/useIdleClear.js`, `src/hooks/useIdleClear.test.jsx`, `src/components/Toast.jsx`
- Modify: `src/components/App.jsx`, `src/App.css`

**Interfaces:** `useIdleClear(active: boolean, onIdle: () => void, ms = 120000)`; `<Toast message onDismiss />`.

- [ ] Step 1: Test:
```jsx
import { renderHook, act } from '@testing-library/react';
import { vi } from 'vitest';
import { useIdleClear } from './useIdleClear.js';
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
it('fires after ms of inactivity', () => {
  const cb = vi.fn(); renderHook(() => useIdleClear(true, cb, 1000));
  act(() => { vi.advanceTimersByTime(1000); }); expect(cb).toHaveBeenCalledTimes(1);
});
it('activity resets the timer', () => {
  const cb = vi.fn(); renderHook(() => useIdleClear(true, cb, 1000));
  act(() => { vi.advanceTimersByTime(900); window.dispatchEvent(new Event('keydown')); vi.advanceTimersByTime(900); });
  expect(cb).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(200); }); expect(cb).toHaveBeenCalledTimes(1);
});
it('does nothing when inactive', () => {
  const cb = vi.fn(); renderHook(() => useIdleClear(false, cb, 1000));
  act(() => { vi.advanceTimersByTime(5000); }); expect(cb).not.toHaveBeenCalled();
});
```
- [ ] Step 2: FAIL. Step 3: Implement with `useRef` for latest `onIdle`, `useEffect` on `[active, ms]`: arm timer; listeners on `keydown pointerdown pointermove scroll touchstart` (passive) reset via throttle (ignore if <1000 ms since last reset); cleanup removes listeners + timer.
- [ ] Step 4: PASS. Step 5: `Toast.jsx`: `role="status" aria-live="polite"` div with message and `×` dismiss button; auto-dismiss via `setTimeout(onDismiss, 8000)` in effect. App: `const [notice, setNotice] = useState(null)`; `useIdleClear(!isEmpty, () => { setPassword(''); setNotice('Cleared after 2 minutes of inactivity.'); })`; render `{notice && <Toast message={notice} onDismiss={() => setNotice(null)} />}` above `PasswordInput`. CSS `.toast` fixed bottom-center pill, surface bg, mint border.
- [ ] Checkpoint: hook + test + Toast + App.jsx + App.css

### Task 5: Clipboard auto-clear in generator

**Files:**
- Modify: `src/components/GeneratorPanel.jsx`
- Test: `src/components/GeneratorPanel.test.jsx`

- [ ] Step 1: Test: mock `navigator.clipboard.writeText`, fake timers; render, click Generate, click copy → writeText called with output; button text matches `/clears in 30s/`; advance 30 s → writeText last called with `''`.
- [ ] Step 2: FAIL. Step 3: Implement `useClipboardClear` inline in the component: state `countdown` (null | seconds); interval every 1 s; at 0 call `clearClipboard()` = `navigator.clipboard.writeText('').catch(() => window.addEventListener('focus', () => navigator.clipboard.writeText('').catch(() => {}), { once: true }))`. Cancel on regenerate/mode switch/unmount. Button label: `copied · clears in ${countdown}s` while counting, `copy` otherwise.
- [ ] Step 4: PASS. Checkpoint: both files.

### Task 6: Theme init + page meta + OG image

**Files:**
- Create: `public/theme-init.js`, `scripts/renderOg.js`, `public/og.png`
- Modify: `index.html`, `package.json` (script `og`), `src/components/ThemeToggle.jsx` (read initial from `document.documentElement.dataset.theme` if set)

- [ ] Step 1: Write `theme-init.js` per spec §7. Step 2: `index.html` head per spec §8, `<script src="/theme-init.js"></script>` as first element after charset.
- [ ] Step 3: `scripts/renderOg.js`: Playwright chromium, `setContent` of an HTML string 1200×630 (navy bg, grid, mint "How strong is your password?", ensō ring SVG, url line), `screenshot({ path: 'public/og.png' })`. Fonts: use `file://` paths to node_modules fontsource woff2 via `@font-face`. Add `"og": "node scripts/renderOg.js"`.
- [ ] Step 4: Run it; check `public/og.png` is 1200×630. Build; `curl`-free check: `grep og:image dist/index.html`.
- [ ] Checkpoint: files above.

### Task 7: Jump to results

**Files:**
- Modify: `src/components/App.jsx`, `src/components/EmptyState.jsx` (no change needed if App passes `pick`), `src/components/GeneratorPanel.jsx` (no change; `onUse`)

- [ ] Step 1: In App: `const resultsRef = useRef(null); const jumpRef = useRef(false); const reduced = useReducedMotion(); function pick(v) { jumpRef.current = true; setPassword(v); }`. Effect on `[result]`: if `result && jumpRef.current && resultsRef.current` → `jumpRef.current = false; el.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); el.focus({ preventScroll: true });`. Results div gets `ref={resultsRef} tabIndex={-1}`. Pass `onPick={pick}` and `onUse={pick}`.
- [ ] Step 2: Manual check via Playwright script later (Task 9). Checkpoint: `src/components/App.jsx`.

### Task 8: Mobile, typography, a11y CSS + live region + gauge label

**Files:**
- Modify: `src/App.css`, `src/components/ScoreDisplay.jsx`, `src/components/ThreatGauge.jsx`

- [ ] Step 1: CSS: raise sizes listed in spec §12 to ≥0.66rem (`.share-stat-lbl` 0.66, `.gauge-end` 0.66, `.policy-colhead` 0.66, `.policy-sub` 0.68, `.share-bar-date` 0.66, `.share-footer` 0.66, `.disclaimer-wrap span` 0.66, `.deep-divider span` 0.66, `.badge` 0.66). Add `:focus-visible` rule; change `.pw-field:focus { outline:none }` to `.pw-field:focus:not(:focus-visible)`. Mobile block: ensō 200 px, `.pw-field { font-size: 16px }`, `.clear-btn,.reveal-btn { min-width: 44px }`.
- [ ] Step 2: ScoreDisplay live region: add second sr-only `aria-live="polite"` span rendered only when `phase === 'done'`: text from `hibpUnavailable` → "Breach check complete: database unavailable"; `hibpCount > 0` → `Breach check complete: found ${n} times`; else "Breach check complete: not found".
- [ ] Step 3: ThreatGauge: `.gauge-track` gets `role="img" aria-label={`Estimated crack time: ${capitalize(crackTime)}`}`; drop `title` on segments.
- [ ] Checkpoint: three files.

### Task 9: Playwright visual + axe check; README

**Files:**
- Create: `scripts/a11yCheck.js`; Modify: `package.json` (`"a11y": "node scripts/a11yCheck.js"`), `README.md`

- [ ] Step 1: `npm i -D @axe-core/playwright`.
- [ ] Step 2: Script: start `vite preview --port 4173` (child process), open chromium at 1280 and 360 widths, both themes (set `localStorage pv-theme` via `addInitScript`), states: empty, after typing `correct-horse-battery-staple` (wait for `.results`). Run `new AxeBuilder({ page }).analyze()`; print violations with impact serious/critical; save screenshots to scratch dir; exit 1 on violations.
- [ ] Step 3: Run, fix anything found.
- [ ] Step 4: README privacy + features bullets per spec §14.
- [ ] Checkpoint: script, package.json, README.

### Final verification
`npm run lint && npm test && npm run build && npm run a11y`. Then user commits and runs `npm run deploy`; verify headers with `curl -sI https://password.cyberpsyon.com | grep -i content-security`.
