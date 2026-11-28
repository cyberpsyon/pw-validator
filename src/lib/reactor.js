import { MIN_LENGTH, crackPoints } from './validator-core.js';

// The seven scoring rules as dial segments, sized by their real point
// weights (they sum to 100, so 1 point = 3.6 degrees). Reads the same
// result object the rest of the app renders; scoring itself stays in
// validator.js.
export const RULES = [
  { key: 'length', label: 'Length 15+', weight: 10 },
  { key: 'upper', label: 'Uppercase', weight: 5 },
  { key: 'lower', label: 'Lowercase', weight: 5 },
  { key: 'digit', label: 'Numbers', weight: 5 },
  { key: 'special', label: 'Symbols', weight: 5 },
  { key: 'breach', label: 'Not breached', weight: 20 },
  { key: 'crack', label: 'Crack resistance', weight: 50 },
];

// For each rule: points earned and a state for the dial
// ('earned' | 'partial' | 'missed' | 'pending' | 'unknown').
export function ruleSegments(result) {
  if (!result) return RULES.map(r => ({ ...r, earned: 0, state: 'missed' }));
  const c = result.chars || {};
  const pending = !!result.hibpPending;
  const unknown = !pending && !!result.hibpUnavailable;
  const crack = crackPoints(result.crackSeconds ?? 0);
  const flag = (ok, w) => (ok ? { earned: w, state: 'earned' } : { earned: 0, state: 'missed' });
  const out = {
    length: flag((result.length ?? 0) >= MIN_LENGTH, 10),
    upper: flag(c.hasUpper, 5),
    lower: flag(c.hasLower, 5),
    digit: flag(c.hasDigit, 5),
    special: flag(c.hasSpecial, 5),
    breach: pending ? { earned: 0, state: 'pending' }
      : unknown ? { earned: 0, state: 'unknown' }
      : flag(!result.breachFound, 20),
    crack: { earned: crack, state: crack === 50 ? 'earned' : crack > 0 ? 'partial' : 'missed' },
  };
  return RULES.map(r => ({ ...r, ...out[r.key] }));
}

export function ratingTone(rating) {
  return { EXCELLENT: 'good', STRONG: 'good', GOOD: 'mid', FAIR: 'mid', WEAK: 'bad' }[rating] ?? 'idle';
}
