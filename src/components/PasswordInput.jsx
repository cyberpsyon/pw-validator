import { useState } from 'react';
import { warmValidator } from '../lib/validatorClient.js';

export function PasswordInput({ value, onChange }) {
  const [reveal, setReveal] = useState(false);

  return (
    <div className="password-input">
      <label className="field-label" htmlFor="pw">Password</label>

      <div className="input-row">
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
          placeholder="Enter a password to analyze"
          onFocus={warmValidator}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') onChange(''); }}
        />
        {value && (
          <button
            type="button"
            className="clear-btn"
            aria-label="Clear password"
            onClick={() => onChange('')}
          >
            ×
          </button>
        )}
        <button
          type="button"
          className="reveal-btn"
          aria-pressed={reveal}
          onClick={() => setReveal(r => !r)}
        >
          {reveal ? 'hide' : 'show'}
        </button>
      </div>

      <div className="disclaimer-wrap">
        <span className="pv-left">YOUR PASSWORD IS NEVER SENT TO ANY SERVER OR STORED.</span>
        <span className="pv-right">CHECK YOUR SURROUNDINGS BEFORE REVEALING YOUR PASSWORD.</span>
      </div>
    </div>
  );
}
