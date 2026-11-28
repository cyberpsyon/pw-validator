import { SPECIAL_CHARS } from './validator-core.js';

// Character class per position, for the length strip (shown only while the
// password is revealed; masked cells stay neutral).
export function classOf(ch) {
  if (/[A-Z]/.test(ch)) return 'upper';
  if (/[a-z]/.test(ch)) return 'lower';
  if (/[0-9]/.test(ch)) return 'digit';
  if (SPECIAL_CHARS.includes(ch)) return 'special';
  return 'other';
}
