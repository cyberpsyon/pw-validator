# Blueprint Glass redesign: design spec (2026-11-28)

Scope: bring password.cyberpsyon.com onto Design System v2 "Blueprint Glass"
(shared with cyberpsyon.com and CertRx) and make the password check the
showpiece. Scoring logic (`validator.js`, `validator-core.js`,
`generator.js`) is frozen and unchanged; zxcvbn stays; the CSP in
`public/_headers` is unchanged.

## Decisions (Ben)
- Dark only: theme toggle, light palette and `theme-init.js` removed.
- Brand upper left: lock tile + "Password Validator" wordmark with the same
  hover treatment as CertRx's "Rx" and CyberPsyon's "CP" tiles.
- Favicon: same family as the other two (dark square, frame, pixel-exact
  teal corner brackets) with a padlock glyph; `scripts/make-icons.py`.

## Design references (Muzli)
- Codrops "Password Strength Visualization": the page itself reacts. Here:
  `HardeningField`, a WebGL lattice that is broken and red when weak, dense
  and teal when strong.
- Framer "Metal Meter" / "YOYO Speed Meter": a precise instrument dial.
  Here: the Strength Reactor (spring needle, 100 ticks, inner ring of the
  seven rules sized by real point weight).
- "Dachshund Password Strength": a character that reacts. Here: the living
  padlock beside the field (open when weak, snaps shut at STRONG, shakes
  when breached).

## Privacy
- Pattern X-ray shows token text only while the password is revealed
  (previously tokens were always printed).
- Length strip colours cells by character class only while revealed.
- Breach scan shows only the 5-character prefix that is sent anyway; the
  rest of the hash is masked. `hibp.js` now also returns `prefix` and
  `rangeSize`; `count`/`error` semantics are unchanged.

## Structure
- Styles: `src/styles/{tokens,base,ui,shell,checker,results,generator,explainer}.css`
  (tokens/base/ui ported from CertRx).
- Motion: `src/lib/fx.js` (CertRx port). Reduced motion disables every
  animation and gives the WebGL field a single still frame.
- Pure helpers with tests: `src/lib/{timeline,reactor,charClasses}.js`.
