import { Reactor } from './checker/Reactor.jsx';
import { crackTimeTier, breachTier, lengthTier, formatBreachCount, MIN_LENGTH } from '../lib/validator-core.js';
import { Icon } from './ui/Icon.jsx';

function capitalize(s) {
  if (!s) return '—';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function bitsTier(bits) {
  if (bits < 40) return 'bad';
  if (bits < 60) return 'mid';
  return 'good';
}

// "≈ 10^13 guesses" with a real superscript.
function Guesses({ n }) {
  if (!n || !Number.isFinite(n)) return null;
  const exp = Math.floor(Math.log10(Math.max(n, 1)));
  return (
    <>
      ≈ 10<sup>{exp}</sup> guesses
    </>
  );
}

export function ScoreDisplay({ result, phase }) {
  if (!result) return null;
  const checking = phase === 'checking' || result.hibpPending;

  const breachVal = checking
    ? 'Scanning'
    : result.hibpUnavailable ? 'Unknown' : formatBreachCount(result.hibpCount);
  const breachT = checking ? 'unknown' : breachTier(result.hibpCount, result.hibpUnavailable);

  let breachAnnouncement = null;
  if (phase === 'done' && !result.hibpPending) {
    if (result.hibpUnavailable) breachAnnouncement = 'Breach check complete: database unavailable.';
    else if (result.hibpCount > 0) breachAnnouncement = `Breach check complete: found ${result.hibpCount.toLocaleString()} times.`;
    else breachAnnouncement = 'Breach check complete: not found.';
  }

  const tiles = [
    { key: 'crack', icon: 'clock', label: 'Crack time', value: capitalize(result.crackTime), tier: crackTimeTier(result.crackSeconds), sub: 'offline, bcrypt at 10k/s' },
    { key: 'breach', icon: 'shield', label: 'Breach check', value: breachVal, tier: breachT, sub: checking ? 'k-anonymity lookup' : result.breachFound ? 'seen in real breaches' : 'Have I Been Pwned', scanning: checking },
    { key: 'length', icon: 'ruler', label: 'Length', value: `${result.length} chars`, tier: lengthTier(result.length), sub: `target ${MIN_LENGTH}+` },
    { key: 'entropy', icon: 'dice', label: 'Entropy', value: `${result.entropyBits} bits`, tier: bitsTier(result.entropyBits), sub: <Guesses n={result.guesses} /> },
  ];

  return (
    <section className="score-display" aria-label="Score">
      <div className="reactor-holder">
        <Reactor result={result} />
      </div>

      <div className="score-breakdown">
        {tiles.map((t, i) => (
          <div key={t.key} className={`metric-tile tier-${t.tier}${t.scanning ? ' is-scanning' : ''}`} style={{ '--i': i }} data-spotlight>
            <span className="metric-icon"><Icon name={t.icon} size={18} /></span>
            <span className="metric-lbl">{t.label}</span>
            <span className={`metric-val tier-${t.tier}`}>{t.value}</span>
            <span className="metric-sub">{t.sub}</span>
          </div>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        Score {result.score} of {result.maxScore}, rating {result.rating}
      </span>
      <span className="sr-only" aria-live="polite">{breachAnnouncement}</span>
    </section>
  );
}
