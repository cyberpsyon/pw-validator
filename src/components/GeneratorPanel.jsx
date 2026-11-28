import { useEffect, useRef, useState } from 'react';
import { generatePassword, generatePassphrase } from '../lib/generator.js';
import { MIN_LENGTH, MAX_LENGTH } from '../lib/validator-core.js';
import { useSegmentThumb } from './ui/useSegmentThumb.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';

const PW_TOGGLES = [
  { key: 'useUpper',   label: 'Uppercase' },
  { key: 'useLower',   label: 'Lowercase' },
  { key: 'useDigits',  label: 'Digits' },
  { key: 'useSpecial', label: 'Symbols' },
];

const PP_TOGGLES = [
  { key: 'useUpper',   label: 'Capitalize' },
  { key: 'useLeet',    label: 'Leetspeak' },
  { key: 'useDigits',  label: 'Append digits' },
  { key: 'useSpecial', label: 'Append symbol' },
];

// Generated secrets shouldn't linger on the clipboard.
const CLIPBOARD_CLEAR_SECONDS = 30;

function clearClipboard() {
  const wipe = () => navigator.clipboard.writeText('');
  // writeText rejects when the document isn't focused; retry once on focus.
  return wipe().catch(() => {
    window.addEventListener('focus', () => { wipe().catch(() => {}); }, { once: true });
  });
}

const SEPARATORS = [
  { value: '-', label: 'Hyphen (-)' },
  { value: ' ', label: 'Space' },
  { value: '.', label: 'Period (.)' },
  { value: '_', label: 'Underscore (_)' },
  { value: '', label: 'None' },
];

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';

// "Decrypt" reveal: random glyphs settle into the real value left to right.
// Display only (Math.random is fine here); the value itself comes from the
// CSPRNG generator and is always the real text in .gen-value underneath.
function useScramble(value, enabled) {
  // { of: the value being revealed, text: current frame, done }
  const [frame, setFrame] = useState(null);
  useEffect(() => {
    if (!value || !enabled) return undefined;
    let raf;
    const start = performance.now();
    const dur = 650;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const settled = Math.floor(value.length * t);
      let out = value.slice(0, settled);
      for (let i = settled; i < value.length; i++) {
        out += value[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setFrame({ of: value, text: out, done: t >= 1 });
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, enabled]);
  return enabled && frame && frame.of === value && !frame.done ? frame.text : null;
}

function Switch({ checked, onChange, label }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="switch-track" aria-hidden="true"><span className="switch-knob" /></span>
      {label}
    </label>
  );
}

function Range({ label, min, max, value, onChange }) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <label className="gen-length">
      <span className="gen-length-lbl">{label}</span>
      <input type="range" min={min} max={max} value={value} style={{ '--fill': `${fill}%` }} onChange={onChange} />
      <span className="gen-length-val">{value}</span>
    </label>
  );
}

export function GeneratorPanel({ onUse }) {
  const [mode, setMode] = useState('password'); // 'password' | 'passphrase'
  const reduced = useReducedMotion();

  // Password-mode settings.
  const [length, setLength] = useState(20);
  const [pwOpts, setPwOpts] = useState({
    useUpper: true, useLower: true, useDigits: true, useSpecial: true,
  });

  // Passphrase-mode settings.
  const [wordCount, setWordCount] = useState(4);
  const [separator, setSeparator] = useState('-');
  const [ppOpts, setPpOpts] = useState({
    useUpper: true, useLeet: false, useDigits: false, useSpecial: false,
  });

  const [output, setOutput] = useState('');
  // Seconds left until the clipboard is wiped; null when nothing is pending.
  const [countdown, setCountdown] = useState(null);
  const intervalRef = useRef(null);
  const segRef = useRef(null);
  const thumbLive = useSegmentThumb(segRef, mode);
  const scrambled = useScramble(output, !reduced);

  function cancelClear() {
    clearInterval(intervalRef.current);
    intervalRef.current = null;
    setCountdown(null);
  }
  useEffect(() => () => clearInterval(intervalRef.current), []);

  const noneSelected = mode === 'password' && !Object.values(pwOpts).some(Boolean);

  // Switching modes clears the output but preserves each mode's settings.
  function switchMode(next) {
    if (next === mode) return;
    setMode(next);
    setOutput('');
    cancelClear();
  }

  function regenerate() {
    const value = mode === 'password'
      ? generatePassword({ length, ...pwOpts })
      : generatePassphrase({ wordCount, separator, ...ppOpts });
    setOutput(value ?? '');
    cancelClear();
  }

  async function copy() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
    } catch { return; /* clipboard unavailable */ }
    cancelClear();
    setCountdown(CLIPBOARD_CLEAR_SECONDS);
    intervalRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          clearClipboard();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }

  return (
    <section className="generator-panel card glass-edge" data-spotlight>
      <div className="gen-head">
        <p className="eyebrow">02 / Forge</p>
        <h2 className="section-heading">Generate a strong password</h2>
        <p className="section-note">
          Made on this device with a cryptographic random source. Nothing is sent anywhere, so it is safe to
          audit and then use.
        </p>
      </div>

      <div ref={segRef} className={`seg gen-mode${thumbLive ? ' is-live' : ''}`} role="tablist" aria-label="Generator mode">
        <span aria-hidden="true" className={`seg-thumb${thumbLive ? ' is-on' : ''}`} />
        {['password', 'passphrase'].map((m) => (
          <button
            key={m}
            type="button" role="tab" aria-selected={mode === m}
            data-seg-on={mode === m ? 'true' : 'false'}
            className={`seg-btn gen-mode-btn${mode === m ? ' is-on' : ''}`}
            onClick={() => switchMode(m)}
          >
            {m === 'password' ? 'Password' : 'Passphrase'}
          </button>
        ))}
      </div>

      {mode === 'password' ? (
        <div className="gen-controls">
          <Range label="Length" min={MIN_LENGTH} max={MAX_LENGTH} value={length} onChange={e => setLength(Number(e.target.value))} />
          <div className="gen-toggles">
            {PW_TOGGLES.map(t => (
              <Switch key={t.key} label={t.label} checked={pwOpts[t.key]}
                onChange={e => setPwOpts(o => ({ ...o, [t.key]: e.target.checked }))} />
            ))}
          </div>
        </div>
      ) : (
        <div className="gen-controls">
          <p className="section-note">Diceware words from the EFF large wordlist.</p>
          <Range label="Words" min={3} max={8} value={wordCount} onChange={e => setWordCount(Number(e.target.value))} />
          <label className="gen-sep">
            <span className="gen-length-lbl">Separator</span>
            <select value={separator} onChange={e => setSeparator(e.target.value)}>
              {SEPARATORS.map(s => (
                <option key={s.label} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          <div className="gen-toggles">
            {PP_TOGGLES.map(t => (
              <Switch key={t.key} label={t.label} checked={ppOpts[t.key]}
                onChange={e => setPpOpts(o => ({ ...o, [t.key]: e.target.checked }))} />
            ))}
          </div>
        </div>
      )}

      {output && (
        <div className={`gen-output${scrambled != null ? ' is-scrambling' : ''}`}>
          <code className="gen-value">{output}</code>
          {scrambled != null && <code className="gen-scramble" aria-hidden="true">{scrambled}</code>}
        </div>
      )}

      <div className="gen-actions">
        <button type="button" className="btn-primary btn-compact validate-btn" onClick={regenerate} disabled={noneSelected}>
          Generate
        </button>
        {output && (
          <>
            <button type="button" className={`btn-ghost copy-btn${countdown !== null ? ' is-counting' : ''}`} onClick={copy}
              style={countdown !== null ? { '--left': countdown / CLIPBOARD_CLEAR_SECONDS } : undefined}>
              {countdown !== null && <span className="cd-ring" aria-hidden="true" />}
              {countdown === null ? 'copy' : `copied · clears in ${countdown}s`}
            </button>
            {onUse && (
              <button type="button" className="btn-ghost" onClick={() => onUse(output)}>
                test it
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
