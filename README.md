# Password Validator

A real-time password strength auditor that scores a password against 850M+ breached passwords and modern cracking benchmarks, entirely in your browser. Type the password you actually use: it never leaves the page. The breach check sends only the first 5 characters of its SHA-1 hash, a prefix shared by hundreds of unrelated passwords, so nothing identifying is transmitted. No accounts, no logging, no storage.

**Live at [password.cyberpsyon.com](https://password.cyberpsyon.com)** · part of the [CyberPsyon](https://www.cyberpsyon.com) family, alongside CertRx.

## What you see

Type a password and the page comes alive:

- **The vault field and its living lock.** The padlock beside the field hangs open while the password is weak, closes as it strengthens, snaps shut at STRONG or EXCELLENT, and shakes red when the password has been breached. A strip under the field fills toward the 15-character target and lights the character classes in use.
- **The Strength Reactor.** An instrument dial for the 0 to 100 score. The outer ring sweeps to the score on a spring; the inner ring shows all seven scoring rules, each segment sized by its real point weight and lit when earned. The rating (WEAK, FAIR, GOOD, STRONG, EXCELLENT) sits in the centre, and reaching STRONG sets off a small burst.
- **Metric tiles.** Crack time, breach status, length against the target, and entropy in bits with an approximate guess count.
- **Crack-time timeline.** A log scale from one second to the age of the universe, with landmarks (a minute, a day, a lifetime, recorded history). A marker glides to the estimate, with a plain-language comparison.
- **Breach scan.** The k-anonymity exchange, step by step: the SHA-1 is computed in your browser, only its 5-character prefix is sent, Have I Been Pwned returns every hash suffix sharing that prefix, and the match is made on your device. Only the prefix is ever displayed.
- **Rule analysis and recommendations.** Each rule passed or failed, with the points it earned, plus concrete suggestions from zxcvbn.
- **Pattern X-ray.** The password split the way a cracker sees it (dictionary words, keyboard walks, dates, sequences, repeats, random runs) and which step of an attacker's playbook breaks it.
- **Policy compliance.** A typical legacy corporate policy versus NIST SP 800-63B, side by side.
- **Share card.** Copy a text summary or download a PNG of the score, rating and crack time. Never the password.
- **The page hardens.** A WebGL honeycomb lattice behind the whole page reacts to the live result: broken, flickering and red for weak passwords; dense, aligned and calm teal for strong ones.

Below the results:

- **Generator.** Random passwords (15 to 128 characters, chosen character sets) or EFF-wordlist passphrases (3 to 8 words, separator, capitalization, leetspeak, appended digits or symbol). Values come from `crypto.getRandomValues` with rejection sampling, so there is no modulo bias. A "decrypt" animation reveals the result; **test it** sends it straight to the checker.
- **How scoring works** and **Safety tips**, for full transparency on every point.

## How to use

1. Type or paste a password into the field. Analysis runs locally and updates as you type.
2. Character-level scoring appears almost instantly; the breach check resolves a moment later.
3. Press **show** to reveal the password, the per-character class colours and the matched fragments in the Pattern X-ray. They stay masked otherwise.
4. Not strong enough? Generate a password or passphrase and press **test it**.
5. Optionally share the score card. It contains the score and rating, never the password.

## Scoring model

100 points across 7 categories:

| Category | Points |
|---|---|
| Length (15+ characters) | 10 |
| Contains uppercase letters | 5 |
| Contains lowercase letters | 5 |
| Contains numbers | 5 |
| Contains special characters | 5 |
| Not found in breach databases | 20 |
| Crack-time resistance | 0 to 50 |

Crack-time resistance is the largest factor: from 0 points (cracked in under a second) to 50 (100+ years), using zxcvbn's estimate for an offline attack against bcrypt at 10,000 guesses per second.

Ratings: EXCELLENT 100, STRONG 80+, GOOD 60+, FAIR 40+, WEAK below 40. A password that cracks in under an hour, or appears in a breach, is rated WEAK regardless of its total.

## Privacy & security

- All analysis runs client-side; zxcvbn runs in a Web Worker so typing stays smooth. Fonts (Mona Sans and Martian Mono) are self-hosted in `public/fonts`, so the page makes no third-party requests.
- The only network request is the k-anonymized HIBP range query: 5 hash characters, sent with no referrer, no cookies, no caching, response padding enabled, and an 8-second timeout. If it fails, the app says so and offers a retry rather than silently skipping the check.
- Nothing readable is shown while the password is masked: the Pattern X-ray shows dots in place of matched fragments, and the length strip stays neutral until you press **show**.
- Nothing is stored, logged or sent anywhere else.
- A strict Content Security Policy (scripts and workers from its own origin only, connections only to the HIBP API), HSTS and `frame-ancestors 'none'`. See `public/_headers`.
- The field opts out of password-manager autofill and clears itself after 2 minutes of inactivity. A generated password copied to the clipboard is overwritten after 30 seconds, with a countdown ring on the button.

## Design

The site uses Design System v2 "Blueprint Glass", shared with [cyberpsyon.com](https://www.cyberpsyon.com) and CertRx: a dark blueprint grid with teal accents, glass panels, Mona Sans for headings and text, Martian Mono for small labels. It is dark only. Every animation respects `prefers-reduced-motion`; with reduced motion, or on phones, the WebGL lattice is replaced by a static grid. The favicon matches the family: a dark square with teal corner brackets around a padlock.

## Project structure

```
src/
  components/
    App.jsx               page layout and live state
    brand/                header (lock tile + wordmark), footer, LockMark padlock
    checker/              Reactor dial, BreachScan, LengthStrip
    fx/                   HardeningField (WebGL background) + shader, Burst
    ui/                   icons, kinetic headline, segmented-control thumb
    ...                   score tiles, timeline, rules, X-ray, policy, share card,
                          generator, explainer, safety tips
  hooks/                  useLiveValidation (local analysis + breach check),
                          useIdleClear, useReducedMotion, useTween
  lib/
    validator.js          scoring (zxcvbn; imported only by the worker)
    validator-core.js     zxcvbn-free scoring helpers
    validator.worker.js   Web Worker entry
    generator.js          CSPRNG password and passphrase generator
    hibp.js               k-anonymity breach check
    reactor.js, timeline.js, charClasses.js   pure helpers for the visuals
    fx.js                 scroll reveals, pointer spotlight, tilt, scroll progress
  styles/                 tokens, base, ui, shell, checker, results, generator, explainer
public/                   fonts, favicons, og.png, _headers (CSP and security headers)
scripts/                  a11y check, OG image renderer, favicon generator, wordlist builder
docs/superpowers/         design specs and plans
```

The scoring logic (`validator.js`, `validator-core.js`, `generator.js`) is deliberately stable; the interface reads its results but never changes how points are awarded.

## Development

```bash
npm install
npm run dev        # Vite dev server
npm test           # Vitest
npm run lint       # ESLint
npm run build      # production build to dist/
npm run preview    # serve the production build on :4173
npm run a11y       # axe audit + CSP + screenshots against `npm run preview`
npm run og         # regenerate public/og.png
npm run deploy     # build + deploy to Cloudflare Pages
python3 scripts/make-icons.py   # regenerate favicon.ico, icon-192.png, apple-touch-icon.png (needs Pillow)
```

`npm run a11y` injects the production CSP from `public/_headers`, runs axe at desktop and phone widths, checks for console or CSP errors, exercises the PNG export, and saves screenshots to `.superpowers/shots`.

## Tech stack

React 19 + Vite, zxcvbn in a Web Worker, WebGL for the background lattice, [html-to-image](https://github.com/bubkoo/html-to-image) for the share card, Vitest and Testing Library for tests, deployed on Cloudflare Pages.

---

Built by Ben Mickens · [github.com/cyberpsyon/pw-validator](https://github.com/cyberpsyon/pw-validator)
