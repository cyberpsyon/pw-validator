# Password Validator

A real-time password strength auditor that scores your password against 850M+ breached passwords and modern cracking benchmarks — entirely in your browser. Type the password you actually use: it never leaves the page. The breach check sends only the first 5 characters of its SHA-1 hash, which match hundreds of unrelated passwords, so nothing identifying is transmitted. No accounts, no logging, no storage.

**Live at [password.cyberpsyon.com](https://password.cyberpsyon.com)**

## Features

- **Live scoring as you type**: a 0 to 100 score on the Strength Reactor, an instrument dial whose outer ring sweeps to the score and whose inner ring shows all seven scoring rules, each segment sized by its real point weight and lit when earned. Rated WEAK, FAIR, GOOD, STRONG or EXCELLENT
- **The page hardens**: a WebGL lattice behind the page reacts to the live result, broken and red for weak passwords, dense and calm teal for strong ones (desktop; a static grid on phones or with reduced motion)
- **Living lock**: the padlock beside the field hangs open while the password is weak, closes as it strengthens, snaps shut at STRONG, and shakes when the password is breached
- **Breach check, made visible**: queries the [Have I Been Pwned](https://haveibeenpwned.com/Passwords) Pwned Passwords API using k-anonymity, and shows the exchange as it happens: the SHA-1 is computed in your browser, only its first 5 characters are sent, HIBP returns every matching suffix, and the match is made on your device. The rest of the hash is never shown or sent
- **Crack-time timeline**: powered by [zxcvbn](https://github.com/dropbox/zxcvbn), modeling an offline attack against bcrypt at 10,000 guesses/second, plotted on a log scale from one second to the age of the universe, with entropy (bits) and raw guess counts
- **Pattern X-ray**: shows how a cracker would decompose your password (dictionary words, keyboard patterns, dates, sequences, l33t substitutions) and which step of an attacker's playbook breaks it. Matched fragments are shown only while the password is revealed
- **Rule analysis & recommendations**: pass/fail on each scoring rule with the points it earned and concrete suggestions
- **Policy compliance**: a typical legacy corporate policy versus NIST SP 800-63B, side by side
- **Password & passphrase generator**: CSPRNG-backed (rejection sampling, no modulo bias). Random passwords (length and character sets) or EFF-wordlist passphrases (word count, separator, l33t). Generated locally and never transmitted
- **Shareable score card**: export a PNG of your results (score only, never the password)
- **Scoring explainer & safety tips**: full transparency on how every point is earned
- **Dark interface** matching cyberpsyon.com and CertRx, with `prefers-reduced-motion` support throughout
- **Walk-away protection**: the field clears itself after 2 minutes of inactivity, and a copied generated password is wiped from the clipboard after 30 seconds

## How to use

1. Type or paste a password into the input field. Analysis runs locally and updates as you type.
2. Character-level scoring appears instantly; the breach check and crack-time analysis resolve a moment later.
3. Review the deep analysis: how an attacker would break the password down, and which policies it passes.
4. Not strong enough? Use the built-in generator to mint a random password or passphrase, then click **test it** to audit it.
5. Optionally download the share card to compare scores with friends — it contains your score and rating, never the password.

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
| Crack-time resistance | 0–50 |

Crack-time resistance is the single largest factor: from 0 points (cracked in under a second) up to 50 points (100+ years).

## Privacy & security

- All analysis runs client-side (zxcvbn runs in a Web Worker to keep the UI responsive). Fonts (Mona Sans and Martian Mono) are self-hosted in `public/fonts`, so the page makes no third-party requests.
- The only network request is the k-anonymized HIBP range query — 5 hash characters, sent with no referrer, no cookies, no caching, and response padding enabled. Your password never leaves the browser.
- Nothing is stored, logged, or sent anywhere else. If the HIBP API is unreachable (or takes longer than 8 seconds), the app says so explicitly and offers a retry rather than silently skipping the check.
- The site ships a strict Content Security Policy (scripts and workers from its own origin only, connections only to the HIBP API), HSTS, and `frame-ancestors 'none'` so it can't be embedded in another page. See `public/_headers`.
- The password field opts out of password-manager autofill, clears after 2 minutes of inactivity, and a generated password copied to the clipboard is overwritten after 30 seconds.

## Development

```bash
npm install
npm run dev        # Vite dev server
npm test           # Vitest
npm run lint       # ESLint
npm run build      # production build to dist/
npm run deploy     # build + deploy to Cloudflare Pages
npm run a11y       # axe + CSP + screenshot check against `npm run preview`
npm run og         # regenerate public/og.png
python3 scripts/make-icons.py   # regenerate favicon.ico / icon-192.png / apple-touch-icon.png
```

## Tech stack

React 19 + Vite, zxcvbn in a Web Worker, [html-to-image](https://github.com/bubkoo/html-to-image) for the share card, deployed on Cloudflare Pages.

---

Built by Ben Mickens · [github.com/cyberpsyon/pw-validator](https://github.com/cyberpsyon/pw-validator)
