import { useState } from 'react';
import { warmValidator } from '../lib/validatorClient.js';
import { LockMark } from './brand/LockMark.jsx';
import { Icon } from './ui/Icon.jsx';

// The vault field. `lock` drives the living padlock beside it:
// { open: 0..1, mood: '' | 'snap' | 'breach' }. Reveal can be controlled by
// the parent (so other views can honour it) or left internal.
export function PasswordInput({ value, onChange, reveal: revealProp, onRevealChange, lock }) {
  const [revealState, setRevealState] = useState(false);
  const reveal = revealProp ?? revealState;
  const setReveal = (v) => (onRevealChange ? onRevealChange(v) : setRevealState(v));
  const open = lock ? lock.open : value ? 0.6 : 1;

  return (
    <div className={`password-input${value ? ' has-value' : ''}`}>
      <label className="field-label" htmlFor="pw">Password</label>

      <div className="input-row">
        <span className="vault-lock" aria-hidden="true">
          <LockMark size={30} open={open} mood={lock?.mood || ''} />
        </span>
        <input
          id="pw"
          type={reveal ? 'text' : 'password'}
          className="pw-field"
          value={value}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck="false"
          data-1p-ignore=""
          data-lpignore="true"
          data-bwignore=""
          data-form-type="other"
          placeholder="Type a password to audit it"
          onFocus={warmValidator}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') onChange(''); }}
        />
        <div className="input-actions">
          {value && (
            <button
              type="button"
              className="icon-btn clear-btn"
              aria-label="Clear password"
              onClick={() => onChange('')}
            >
              <Icon name="x" size={18} />
            </button>
          )}
          <button
            type="button"
            className="reveal-btn"
            aria-pressed={reveal}
            onClick={() => setReveal(!reveal)}
          >
            <Icon name={reveal ? 'eyeOff' : 'eye'} size={17} />
            {reveal ? 'hide' : 'show'}
          </button>
        </div>
      </div>

      <div className="disclaimer-wrap">
        <span className="pv-left">Your password is never sent to any server or stored.</span>
        <span className="pv-right">Check your surroundings before revealing your password.</span>
      </div>
    </div>
  );
}
