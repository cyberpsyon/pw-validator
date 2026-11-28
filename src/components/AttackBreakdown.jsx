// Pattern X-ray: the password as zxcvbn sees it, split into tokens. Block
// width follows token length; colour follows the pattern an attacker would
// exploit. Token text appears only while the password is revealed: masked,
// each block shows dots, so nothing readable is ever on screen.
const PLAYBOOK = [
  { tags: ['DICT'], label: 'Dictionary and leaked-password lists' },
  { tags: ['KEY'], label: 'Keyboard walks' },
  { tags: ['DATE'], label: 'Dates and years' },
  { tags: ['SEQ', 'RPT'], label: 'Sequences and repeats' },
  { tags: ['BRUTE'], label: 'Brute force, every combination' },
];

export function AttackBreakdown({ sequence, revealed = false }) {
  if (!sequence) return null;
  const nonBrute = sequence.filter((s) => s.tag !== 'BRUTE');
  const present = new Set(sequence.map((s) => s.tag));
  const onlyBrute = nonBrute.length === 0;

  return (
    <section className="attack-breakdown card" data-spotlight>
      <div className="panel-head">
        <span className="panel-title">Pattern X-ray</span>
        <span className="panel-sub">How an attacker would break it down</span>
      </div>

      <div className="xray" role="list" aria-label="Password patterns">
        {sequence.map((item, i) => (
          <div
            key={i}
            role="listitem"
            className={`xray-block tag-${item.tag} severity-${item.severity}`}
            style={{ '--len': Math.max(1, item.token.length), '--i': i }}
            aria-label={`${item.tag}: ${item.description}${revealed ? `, "${item.token}"` : `, ${item.token.length} characters`}`}
          >
            <span className="xray-token">{revealed ? item.token : '●'.repeat(Math.min(item.token.length, 12))}</span>
            <span className="xray-tag">{item.tag === 'BRUTE' ? 'RANDOM' : item.tag}</span>
          </div>
        ))}
      </div>

      {nonBrute.length > 0 && (
        <ul className="attack-list">
          {nonBrute.map((item, i) => (
            <li key={i} className="attack-row">
              <span className={`attack-tag severity-${item.severity}`}>{item.tag}</span>
              <span className="attack-desc">{item.description}</span>
              {revealed && <span className="attack-token">&quot;{item.token}&quot;</span>}
            </li>
          ))}
        </ul>
      )}

      <div className="playbook">
        <span className="playbook-title">Attacker&apos;s playbook, in order</span>
        <ol>
          {PLAYBOOK.map((p) => {
            const hit = p.tags.some((t) => present.has(t)) && (p.tags[0] !== 'BRUTE' || onlyBrute);
            return (
              <li key={p.label} className={hit ? (p.tags[0] === 'BRUTE' ? 'is-brute' : 'is-hit') : ''}>
                {p.label}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="panel-foot">
        {onlyBrute
          ? 'No exploitable patterns detected. An attacker falls back to pure brute force.'
          : 'Automated tools try dictionary words, dates and keyboard patterns long before brute force. Every highlighted step above is a shortcut into this password.'}
      </div>
    </section>
  );
}
