import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { GeneratorPanel } from './GeneratorPanel.jsx';

let writeText;
beforeEach(() => {
  vi.useFakeTimers();
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
afterEach(() => { vi.useRealTimers(); });

async function generateAndCopy() {
  render(<GeneratorPanel />);
  fireEvent.click(screen.getByRole('button', { name: /^generate$/i }));
  const output = screen.getByText((_, el) => el?.classList?.contains('gen-value')).textContent;
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^copy$/i })); });
  return output;
}

describe('GeneratorPanel clipboard auto-clear', () => {
  it('copies the password and shows a 30s countdown', async () => {
    const output = await generateAndCopy();
    expect(writeText).toHaveBeenLastCalledWith(output);
    expect(screen.getByRole('button', { name: /clears in 30s/i })).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(screen.getByRole('button', { name: /clears in 29s/i })).toBeInTheDocument();
  });

  it('overwrites the clipboard when the countdown ends', async () => {
    await generateAndCopy();
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(writeText).toHaveBeenLastCalledWith('');
    expect(screen.getByRole('button', { name: /^copy$/i })).toBeInTheDocument();
  });

  it('regenerating cancels a pending clear', async () => {
    await generateAndCopy();
    fireEvent.click(screen.getByRole('button', { name: /^generate$/i }));
    await act(async () => { await vi.advanceTimersByTimeAsync(31_000); });
    expect(writeText).toHaveBeenCalledTimes(1);
  });
});
