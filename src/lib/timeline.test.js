import { describe, it, expect } from 'vitest';
import { timelinePosition, offTheScale, comparison, UNIVERSE_SECONDS } from './timeline.js';

describe('timeline', () => {
  it('pins anything under a second to the start', () => {
    expect(timelinePosition(0)).toBe(0);
    expect(timelinePosition(0.5)).toBe(0);
  });
  it('is logarithmic between landmarks', () => {
    const minute = timelinePosition(60);
    const hour = timelinePosition(3600);
    expect(hour).toBeCloseTo(minute * 2, 5);
  });
  it('clamps past the age of the universe and flags it', () => {
    expect(timelinePosition(UNIVERSE_SECONDS * 1000)).toBe(1);
    expect(offTheScale(UNIVERSE_SECONDS * 1000)).toBe(true);
    expect(offTheScale(1e9)).toBe(false);
  });
  it('gives a sense of scale', () => {
    expect(comparison(0.1)).toMatch(/blink/);
    expect(comparison(1e12)).toMatch(/recorded history/);
  });
});
