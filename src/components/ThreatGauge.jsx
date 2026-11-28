import { LANDMARKS, timelinePosition, offTheScale, comparison } from '../lib/timeline.js';

// Crack-time timeline: a log axis from one second to the age of the universe
// with real-world landmarks. A marker glides to this password's estimate.
// Tier colours keep the old 8-band gauge's meaning.
const BANDS = [
  [60, 'var(--red)'],
  [3600, 'var(--red)'],
  [86400, 'var(--orange)'],
  [31536000, 'var(--yellow)'],
  [315360000, 'var(--yellow)'],
  [3153600000, 'var(--green)'],
];

function tierColor(s) {
  for (const [limit, c] of BANDS) if (s < limit) return c;
  return 'var(--teal)';
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '—';
}

export function ThreatGauge({ crackSeconds, crackTime }) {
  const pos = timelinePosition(crackSeconds);
  const off = offTheScale(crackSeconds);
  const color = tierColor(crackSeconds);
  return (
    <section className="threat-gauge card" style={{ '--pos': pos, '--tier': color }} data-spotlight>
      <div className="gauge-head">
        <div>
          <span className="gauge-title">Estimated crack time</span>
          <p className="gauge-compare">{comparison(crackSeconds)}</p>
        </div>
        <span className="gauge-display">{capitalize(crackTime)}</span>
      </div>

      <div className="tl" role="img" aria-label={`Estimated crack time: ${capitalize(crackTime)}`}>
        <div className="tl-track">
          <div className="tl-fill" />
          {LANDMARKS.map((l) => (
            <span key={l.label} className="tl-tick" style={{ '--at': timelinePosition(l.s) }} />
          ))}
        </div>
        <div className={`tl-marker${off ? ' is-off' : ''}`}>
          <span className="tl-marker-dot" />
          <span className="tl-marker-ring" />
        </div>
        <div className="tl-labels" aria-hidden="true">
          {LANDMARKS.map((l, i) => (
            <span key={l.label} className={`tl-label${i % 2 ? ' is-odd' : ''}`} style={{ '--at': timelinePosition(l.s) }}>
              {l.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
