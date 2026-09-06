# Hardening & polish — design spec (2026-09-06)

Scope: security hardening plus UX polish for the live React app at
password.cyberpsyon.com. Scoring logic (`validator.js`, `validator-core.js`,
`generator.js`) is frozen and must not change. zxcvbn stays (no zxcvbn-ts).

## Decisions (from brainstorm)

Security: security headers, self-hosted fonts, hardened HIBP fetch + retry,
password-manager ignore attrs, 2-minute idle auto-clear, 30-second clipboard
auto-clear.

UX: page meta/OG, no theme flash, preload analyzer, clear button + Esc,
jump-to-results, mobile/typography pass, a11y pass.

Declined: PWA/offline, generator inline strength preview, sticky mini score,
zxcvbn-ts migration.

## 1. Security headers — `public/_headers`

Cloudflare Pages reads `_headers` from the build output; Vite copies `public/`
verbatim. Applied to `/*`:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://api.pwnedpasswords.com; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

`/assets/*` additionally: `Cache-Control: public, max-age=31536000, immutable`.

Why `style-src 'unsafe-inline'`: React `style={}` props (ThreatGauge colours,
EnsoCircle transition) are style attributes; CSP blocks them without it. No
inline `<script>` anywhere — the theme init is an external file so
`script-src 'self'` holds.

Why `img-src data: blob:`: html-to-image renders through an SVG data URL and
canvas. `connect-src 'self'` also covers its stylesheet fetch.

## 2. Self-hosted fonts

Add `@fontsource/inter` (400/500/600/700) and `@fontsource/jetbrains-mono`
(400, 700, 400 italic). Import the CSS files in `src/main.jsx`; delete the
Google Fonts `@import` from `App.css`. Font-family names are unchanged so no
other CSS/SVG edits are needed. This makes the README's "only network request
is HIBP" statement true and lets the PNG export embed fonts under the CSP.

## 3. HIBP fetch hardening + retry

`checkHIBP` gains an `AbortController` with an 8 s timeout and passes
`referrerPolicy: 'no-referrer'`, `cache: 'no-store'`, `credentials: 'omit'`.
Error paths unchanged (`{count:null, error:true}`).

`useLiveValidation` returns `retry()`: bumps a state counter that is an effect
dependency, so the full run (local + HIBP) re-executes for the same password.
The `.hibp-warning` block gets a "Retry breach check" button wired to it.

## 4. Idle auto-clear (2 min)

New hook `useIdleClear(active, onIdle, ms = 120_000)`. While `active`
(password non-empty) it arms a timer; any `keydown`, `pointerdown`,
`pointermove`, `scroll`, `touchstart` on `window` (throttled to once per
second) resets it. On expiry it calls `onIdle`. Cleans up on unmount and when
`active` goes false.

App wires `onIdle` to clear the password and show a toast:
"Cleared after 2 minutes of inactivity." Toast is a `role="status"`
`aria-live="polite"` element, dismissible, auto-hides after 8 s. Password
field is not refocused (user has walked away).

## 5. Clipboard auto-clear (30 s)

In `GeneratorPanel.copy()`: after a successful `writeText`, start a 30 s
countdown shown on the button ("copied · clears in 30s" → counts down each
second). On expiry call `navigator.clipboard.writeText('')`. If that rejects
(document not focused), attach a one-shot `window` `focus` listener that
retries once. Regenerating, switching mode, copying again, or unmounting
cancels the pending clear. Unconditional overwrite by design: reading the
clipboard to check ownership would trigger a permission prompt.

The share-card "copy summary" is not sensitive and is unchanged.

## 6. Password-manager ignore attributes

`PasswordInput` field gets `data-1p-ignore`, `data-lpignore="true"`,
`data-bwignore`, `data-form-type="other"`. `autoComplete="off"` stays.

## 7. Theme init without flash

`public/theme-init.js` (plain script, no module):

```js
(function () {
  try {
    var t = JSON.parse(localStorage.getItem('pv-theme'));
    if (t !== 'light' && t !== 'dark') {
      t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.documentElement.dataset.theme = t;
  } catch (e) { /* default dark via CSS */ }
})();
```

Loaded synchronously in `<head>` before the stylesheet. `ThemeToggle` is
unchanged (same `pv-theme` key via `usePref`).

## 8. Page meta

`index.html` head: `<title>Password Validator — How strong is your password?</title>`,
`meta description`, `link rel=canonical` → `https://password.cyberpsyon.com/`,
Open Graph (`og:title`, `og:description`, `og:url`, `og:type=website`,
`og:image` → `/og.png` 1200×630), Twitter `summary_large_image`, two
`theme-color` metas (dark `#0A1220`, light `#F0F4F8` via `media`).

`public/og.png` is rendered once by a Playwright script
(`scripts/renderOg.js`) from a small HTML template using the brand palette
and self-hosted fonts. The PNG is committed; the script is for regeneration.

## 9. Preload the analyzer

`validatorClient.js` exports `warmValidator()` (creates the worker, which
loads the zxcvbn chunk). Called from `PasswordInput` on `focus` and from
`App` via `requestIdleCallback` (fallback `setTimeout` 3 s) after mount.

## 10. Clear button + Esc

`PasswordInput`: when value is non-empty, render an `×` button
(`aria-label="Clear password"`) inside the input row before the show/hide
button. `Escape` in the field clears it. Focus remains in the field.

## 11. Jump to results

`App` keeps a `resultsRef` and a `jumpRequested` flag. `EmptyState` chips and
generator "test it" call `pick(value)` which sets the password and the flag.
An effect fires once `result` becomes non-null while the flag is set:
`scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })`
on the results container and `focus()` on it (`tabIndex=-1`), then clears the
flag. Typing never triggers a jump.

## 12. Mobile + typography pass

- Minimum text size ≥ 0.66rem (~10.5 px) on utility labels; nothing below
  0.62rem. Affected: `.share-stat-lbl` (0.5), `.gauge-end`, `.policy-colhead`,
  `.policy-sub`, `.share-bar-date`, `.share-footer` (0.56–0.58), `.disclaimer-wrap span` (0.6).
- `@media (max-width: 480px)`: ensō SVG scales to 200 px (`.enso-holder svg { width:200px; height:200px }`),
  `.pw-field` font-size 16 px (prevents iOS zoom), `.share-actions` and
  `.gen-actions` buttons full-width-friendly, `.input-row` keeps clear/show
  buttons tappable (min 40 px).
- Verify at 360 px and 768 px via Playwright screenshots, both themes.

## 13. Accessibility pass

- Global `:focus-visible { outline: 2px solid var(--mint); outline-offset: 2px; }`;
  `.pw-field:focus` keeps its border treatment but no longer suppresses the
  outline for keyboard users (`:focus:not(:focus-visible)` only).
- `ScoreDisplay` live region additionally announces breach result when the
  phase reaches `done` ("Breach check complete: not found" / "found N times" /
  "unavailable").
- `ThreatGauge` track gets `role="img"` and `aria-label="Estimated crack time: <value>"`;
  segment `title`s removed (noise).
- Toast (`role="status"`), clear button label, Retry button label.
- `scripts/a11yCheck.js`: Playwright + `@axe-core/playwright` against the
  preview server in the empty and results states; must report zero
  serious/critical violations. Run manually (`npm run a11y`), not in `npm test`.

## 14. README

Privacy section: fonts now self-hosted so HIBP is genuinely the only
request; mention security headers, idle auto-clear, clipboard auto-clear.

## Testing

Vitest: `hibp.test.js` (timeout → error, fetch options), `useIdleClear.test.jsx`
(fires after ms, activity resets, inactive when not active),
`PasswordInput.test.jsx` (clear button, Esc), `GeneratorPanel` clipboard clear
(fake timers, mocked clipboard), `useLiveValidation` retry. Existing 7 tests
stay green. `npm run lint`, `npm run build`, Playwright visual + axe check.

## Out of scope

Scoring changes, PWA, analytics, zxcvbn-ts, sticky score bar.
