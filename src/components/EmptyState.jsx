import { Reactor } from './checker/Reactor.jsx';

const EXAMPLES = [
  { label: 'password123', value: 'password123' },
  { label: 'a passphrase', value: 'correct-horse-battery-staple' },
  { label: 'a strong one', value: 'Xy7!Qw9@Lm3#Zt5%Vb' },
];

export function EmptyState({ onPick }) {
  return (
    <div className="empty-state">
      <div className="empty-reactor" aria-hidden="true">
        <Reactor idle />
      </div>
      <div className="empty-copy">
        <p className="empty-invite">Type a password to see it come alive.</p>
        <p className="empty-sub">The dial, the timeline and the whole page react as it gets stronger.</p>
        <div className="empty-examples">
          <span className="empty-examples-label">Try an example:</span>
          {EXAMPLES.map(ex => (
            <button key={ex.value} type="button" className="example-chip" onClick={() => onPick(ex.value)}>
              {ex.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
