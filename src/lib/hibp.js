async function sha1(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-1', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

// k-anonymity range query: only the first 5 hex chars of the SHA-1 leave the
// browser. Hardened: no referrer, no caching, no credentials, hard timeout.
// Besides `count` the result carries `prefix` (the 5 characters that were
// sent) and `rangeSize` (how many suffixes came back, padding included), so
// the UI can show the k-anonymity exchange. The rest of the hash never
// leaves this function.
export async function checkHIBP(password, { timeoutMs = 8000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const hash   = await sha1(password);
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);

    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { 'Add-Padding': 'true' },
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      credentials: 'omit',
      signal: ctrl.signal,
    });

    if (!res.ok) return { count: null, error: true, prefix };

    const text  = await res.text();
    const lines = text.split('\r\n').filter(Boolean);
    const match = lines.find(line => line.startsWith(suffix));
    const rangeSize = lines.length;

    if (!match) return { count: 0, prefix, rangeSize };
    const count = parseInt(match.split(':')[1], 10);
    return { count, prefix, rangeSize };

  } catch {
    return { count: null, error: true };
  } finally {
    clearTimeout(timer);
  }
}
