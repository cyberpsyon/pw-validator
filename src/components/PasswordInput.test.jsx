import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('../lib/validatorClient.js', () => ({ warmValidator: vi.fn() }));

import { PasswordInput } from './PasswordInput.jsx';
import { warmValidator } from '../lib/validatorClient.js';

describe('PasswordInput', () => {
  it('clear button empties the field', () => {
    const onChange = vi.fn();
    render(<PasswordInput value="abc" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /clear password/i }));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('Escape empties the field', () => {
    const onChange = vi.fn();
    render(<PasswordInput value="abc" onChange={onChange} />);
    fireEvent.keyDown(screen.getByLabelText('Password'), { key: 'Escape' });
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('hides the clear button when empty', () => {
    render(<PasswordInput value="" onChange={() => {}} />);
    expect(screen.queryByRole('button', { name: /clear password/i })).toBeNull();
  });

  it('warms the analyzer worker on focus', () => {
    render(<PasswordInput value="" onChange={() => {}} />);
    fireEvent.focus(screen.getByLabelText('Password'));
    expect(warmValidator).toHaveBeenCalled();
  });

  it('carries password-manager ignore attributes', () => {
    render(<PasswordInput value="" onChange={() => {}} />);
    const f = screen.getByLabelText('Password');
    expect(f).toHaveAttribute('data-1p-ignore');
    expect(f).toHaveAttribute('data-lpignore', 'true');
    expect(f).toHaveAttribute('data-bwignore');
  });
});
