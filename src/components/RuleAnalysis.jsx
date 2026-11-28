// Failed entries carry a leading marker that determines their badge:
//   ✗ -> FAIL   ⚠ -> WARN   ○ -> OPTIONAL
function badgeFor(rule) {
  if (rule.startsWith('⚠')) return { cls: 'warn', text: 'Warn' };
  if (rule.startsWith('○')) return { cls: 'opt', text: 'Optional' };
  return { cls: 'fail', text: 'Fail' };
}

// Points a passed rule earned, read from its text (scoring lives in
// validator.js; this only labels it).
function pointsFor(rule) {
  const crack = /(\d+)\/50/.exec(rule);
  if (crack) return Number(crack[1]);
  if (/Length requirement/.test(rule)) return 10;
  if (/breach databases/.test(rule)) return 20;
  if (/uppercase|lowercase|numbers|special/.test(rule)) return 5;
  return null;
}

const strip = (rule) => rule.replace(/^[✓✗⚠○]\s*/, '');

export function RuleAnalysis({ result, phase }) {
  if (!result) return null;
  const passed = result.passed;
  const failed = result.failed;
  const checking = phase === 'checking' || result.hibpPending;

  const optCount = failed.filter(r => r.startsWith('○')).length;
  const failCount = failed.length - optCount;

  return (
    <section className="rule-analysis card" data-spotlight>
      <div className="panel-head">
        <span className="panel-title">Rule analysis</span>
        <div className="rule-counts">
          <span className="c-pass">{passed.length} passed</span>
          <span className="c-fail">{failCount} failed</span>
          <span className="c-opt">{optCount} optional</span>
        </div>
      </div>

      <ul className="rule-list">
        {passed.map((rule, i) => {
          const pts = pointsFor(rule);
          return (
            <li key={`p${i}`} className="rule-row is-ok" style={{ '--i': i }}>
              <span className="rule-mark" aria-hidden="true">
                <svg viewBox="0 0 16 16"><path d="M4 8.5l2.5 2.5L12 5.5" pathLength="1" /></svg>
              </span>
              <span className="sr-only">Passed: </span>
              <span className="rule-text">{strip(rule)}</span>
              {pts != null && <span className="rule-pts">+{pts}</span>}
            </li>
          );
        })}

        {checking && (
          <li className="rule-row is-pending">
            <span className="rule-mark" aria-hidden="true" />
            <span className="rule-text rule-pending">Checking the Have I Been Pwned breach database</span>
          </li>
        )}

        {failed.map((rule, i) => {
          const b = badgeFor(rule);
          return (
            <li key={`f${i}`} className={`rule-row is-${b.cls}`} style={{ '--i': passed.length + i }}>
              <span className="rule-mark" aria-hidden="true">{b.cls === 'opt' ? '' : '!'}</span>
              <span className={`badge badge-${b.cls}`}>{b.text}</span>
              <span className="rule-text">{strip(rule)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
