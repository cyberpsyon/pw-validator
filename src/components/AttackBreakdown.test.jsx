import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AttackBreakdown } from './AttackBreakdown.jsx';

const seq = [
  { tag: 'DICT', token: 'hunter', description: 'common password', severity: 'critical' },
  { tag: 'SEQ', token: '789', description: 'sequential characters (abc, 123)', severity: 'moderate' },
];

describe('AttackBreakdown (pattern X-ray)', () => {
  it('never shows token text while the password is masked', () => {
    const { container } = render(<AttackBreakdown sequence={seq} revealed={false} />);
    expect(container.textContent).not.toMatch(/hunter|789/);
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(2);
  });

  it('shows tokens once revealed', () => {
    const { container } = render(<AttackBreakdown sequence={seq} revealed />);
    expect(container.textContent).toMatch(/hunter/);
  });
});
