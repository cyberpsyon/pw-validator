import { MIN_LENGTH } from '../../lib/validator-core.js';
import { classOf } from '../../lib/charClasses.js';

const MAX_CELLS = 32;
const CLASSES = [
  ['upper', 'Aa', 'hasUpper'],
  ['lower', 'a', 'hasLower'],
  ['digit', '0-9', 'hasDigit'],
  ['special', '#@', 'hasSpecial'],
];

// One cell per character filling toward the 15-character target (NIST and
// this app's minimum). Cells are neutral while the password is masked and
// coloured by character class only when it is revealed.
export function LengthStrip({ password, revealed, chars }) {
  const len = password.length;
  const cells = Math.max(MIN_LENGTH, Math.min(len, MAX_CELLS));
  const extra = len > MAX_CELLS ? len - MAX_CELLS : 0;
  return (
    <div className="length-strip">
      <div className="ls-cells" aria-hidden="true" style={{ '--target': MIN_LENGTH, '--cells': cells }}>
        {Array.from({ length: cells }, (_, i) => {
          const filled = i < len;
          const cls = filled && revealed ? classOf(password[i]) : filled ? 'fill' : 'empty';
          return <span key={i} className={`ls-cell is-${cls}${i === MIN_LENGTH - 1 ? ' is-target' : ''}`} />;
        })}
        <span className="ls-target" style={{ '--at': MIN_LENGTH / cells }}>
          <span>15</span>
        </span>
      </div>
      <div className="ls-meta">
        <span className={`ls-count${len >= MIN_LENGTH ? ' is-met' : ''}`}>
          {len} / {MIN_LENGTH}+ characters{extra ? ` (+${extra} beyond the strip)` : ''}
        </span>
        <span className="ls-classes">
          {CLASSES.map(([key, label, flag]) => (
            <span key={key} className={`ls-class is-${key}${chars && chars[flag] ? ' is-on' : ''}`}>
              {label}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
