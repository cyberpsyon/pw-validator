import { useTween } from '../../hooks/useTween.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { formatBreachCount } from '../../lib/validator-core.js';

// The k-anonymity exchange, shown as it happens: the hash is computed here,
// only its first 5 characters are sent, HIBP answers with every suffix that
// shares them, and the match is made on this device. The rest of the hash is
// never displayed.
export function BreachScan({ result, phase, meta, onRetry }) {
  const reduced = useReducedMotion();
  const checking = phase === 'checking' || result.hibpPending;
  const unavailable = !checking && result.hibpUnavailable;
  const found = !checking && !unavailable && result.breachFound;
  const range = useTween(meta?.rangeSize ?? 0, 900, !reduced);
  const step = checking ? 1 : unavailable ? 2 : 4;

  const verdict = checking
    ? 'Scanning'
    : unavailable
      ? 'Check incomplete'
      : found
        ? `${formatBreachCount(result.hibpCount)} in real breaches`
        : 'Not found in any breach';

  return (
    <section className={`breach-scan card${found ? ' is-found' : ''}${checking ? ' is-checking' : ''}${unavailable ? ' is-unavailable' : ''}`} aria-label="Breach check">
      <div className="bs-head">
        <span className="eyebrow">Breach check / k-anonymity</span>
        <span className="bs-verdict">{verdict}</span>
      </div>
      <ol className="bs-steps">
        <li className={step >= 1 ? 'is-on' : ''}>
          <span className="bs-n">01</span>
          <span className="bs-title">SHA-1 hashed in your browser</span>
          <code className="bs-hash">
            {meta?.prefix ? <b>{meta.prefix}</b> : <b className="bs-wait">·····</b>}
            <span className="bs-mask">●●●●●●●●●●</span>
          </code>
        </li>
        <li className={step >= 2 ? 'is-on' : ''}>
          <span className="bs-n">02</span>
          <span className="bs-title">Only 5 characters leave this page</span>
          <span className="bs-packet" aria-hidden="true">{meta?.prefix || '·····'}</span>
        </li>
        <li className={step >= 3 || (!checking && !unavailable) ? 'is-on' : ''}>
          <span className="bs-n">03</span>
          <span className="bs-title">HIBP answers with every match for that prefix</span>
          <span className="bs-range">
            {meta?.rangeSize ? `${Math.round(range).toLocaleString()} suffixes` : checking ? 'waiting' : '—'}
          </span>
        </li>
        <li className={step >= 4 ? 'is-on' : ''}>
          <span className="bs-n">04</span>
          <span className="bs-title">Compared here, on your device</span>
          <span className={`bs-result${found ? ' is-bad' : step >= 4 ? ' is-good' : ''}`}>{verdict}</span>
        </li>
      </ol>
      {unavailable && (
        <div className="hibp-warning" role="alert">
          The breach database check could not be completed. This password has NOT been verified against known
          breaches. Retry when you have network connectivity.
          <button type="button" className="btn-ghost hibp-retry" onClick={onRetry}>
            Retry breach check
          </button>
        </div>
      )}
      {found && (
        <p className="bs-context">
          Passwords in breach databases are loaded into credential-stuffing tools and tried against millions of
          accounts. This exact password has been seen {result.hibpCount.toLocaleString()} times.
        </p>
      )}
    </section>
  );
}
