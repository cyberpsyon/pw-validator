import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkHIBP } from './hibp.js';

// sha1('password') = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
const SUFFIX = '1E4C9B93F3F0682250B6CF8331B7EE68FD8';

beforeEach(() => { vi.restoreAllMocks(); });
afterEach(() => { vi.useRealTimers(); });

describe('checkHIBP', () => {
  it('sends a hardened request and parses a hit', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(`AAAA:1\r\n${SUFFIX}:42\r\n`, { status: 200 }),
    );
    const r = await checkHIBP('password');
    expect(r).toEqual({ count: 42, prefix: '5BAA6', rangeSize: 2 });
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.pwnedpasswords.com/range/5BAA6');
    expect(opts.headers['Add-Padding']).toBe('true');
    expect(opts.referrerPolicy).toBe('no-referrer');
    expect(opts.cache).toBe('no-store');
    expect(opts.credentials).toBe('omit');
    expect(opts.signal).toBeInstanceOf(AbortSignal);
  });

  it('reports a miss with the prefix and how many suffixes came back', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('AAAA:1\r\nBBBB:0\r\nCCCC:3\r\n', { status: 200 }),
    );
    expect(await checkHIBP('password')).toEqual({ count: 0, prefix: '5BAA6', rangeSize: 3 });
  });

  it('reports an error when the request exceeds the timeout', async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, { signal }) =>
      new Promise((_resolve, reject) => {
        const abort = () => reject(new DOMException('aborted', 'AbortError'));
        if (signal.aborted) abort(); else signal.addEventListener('abort', abort);
      }),
    );
    const p = checkHIBP('password', { timeoutMs: 8000 });
    await vi.advanceTimersByTimeAsync(8000);
    expect(await p).toEqual({ count: null, error: true });
  });
});
