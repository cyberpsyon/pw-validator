import { describe, it, expect } from 'vitest';
import { fullValidate } from './validator.js';
import { RULES, ruleSegments } from './reactor.js';

const sum = (segs) => segs.reduce((n, s) => n + s.earned, 0);

describe('reactor segments', () => {
  it('weights add up to the 100-point model', () => {
    expect(RULES.reduce((n, r) => n + r.weight, 0)).toBe(100);
  });

  it('earned points equal the validator score once the breach check is done', () => {
    for (const pw of ['password123', 'correct-horse-battery-staple', 'Xy7!Qw9@Lm3#Zt5%Vb']) {
      for (const hibp of [{ count: 0 }, { count: 42 }]) {
        const r = fullValidate(pw, hibp);
        expect(sum(ruleSegments(r))).toBe(r.score);
      }
    }
  });

  it('marks the breach segment pending while the check runs', () => {
    const r = fullValidate('Xy7!Qw9@Lm3#Zt5%Vb', { pending: true });
    expect(ruleSegments(r).find((s) => s.key === 'breach').state).toBe('pending');
  });
});
