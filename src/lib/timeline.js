// Crack-time timeline: a log10 axis from 1 second to the age of the
// universe. Pure helpers so the view stays declarative and testable.

export const UNIVERSE_SECONDS = 4.35e17;
const MAX_LOG = Math.log10(UNIVERSE_SECONDS);

const YEAR = 31536000;
export const LANDMARKS = [
  { s: 1, label: '1 sec' },
  { s: 60, label: '1 min' },
  { s: 3600, label: '1 hour' },
  { s: 86400, label: '1 day' },
  { s: YEAR, label: '1 year' },
  { s: 80 * YEAR, label: 'Lifetime' },
  { s: 5000 * YEAR, label: 'History' },
  { s: UNIVERSE_SECONDS, label: 'Universe' },
];

// 0..1 along the axis. Anything under a second sits at 0; anything past the
// age of the universe clamps to 1 (the view flags it as off the scale).
export function timelinePosition(seconds) {
  if (!(seconds > 1)) return 0;
  return Math.min(1, Math.log10(seconds) / MAX_LOG);
}

export function offTheScale(seconds) {
  return seconds > UNIVERSE_SECONDS;
}

// A plain-language sense of scale for the crack time.
export function comparison(seconds) {
  if (seconds < 1) return 'Faster than a blink.';
  if (seconds < 60) return 'Before you finish reading this sentence.';
  if (seconds < 3600) return 'Before your coffee cools.';
  if (seconds < 86400) return 'Within a single working day.';
  if (seconds < YEAR) return 'Within a year of nonstop guessing.';
  if (seconds < 80 * YEAR) return 'Within a human lifetime.';
  if (seconds < 5000 * YEAR) return 'Longer than a human lifetime.';
  if (seconds < UNIVERSE_SECONDS) return 'Longer than recorded history.';
  return 'Longer than the universe has existed.';
}
