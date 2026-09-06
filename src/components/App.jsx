import { useCallback, useEffect, useRef, useState } from 'react';
import '../App.css';

import { useLiveValidation } from '../hooks/useLiveValidation.js';
import { warmValidator } from '../lib/validatorClient.js';
import { useIdleClear } from '../hooks/useIdleClear.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { Toast } from './Toast.jsx';
import { PasswordInput } from './PasswordInput.jsx';
import { EmptyState } from './EmptyState.jsx';
import { ScoreDisplay } from './ScoreDisplay.jsx';
import { ThreatGauge } from './ThreatGauge.jsx';
import { RuleAnalysis } from './RuleAnalysis.jsx';
import { Recommendations } from './Recommendations.jsx';
import { AttackBreakdown } from './AttackBreakdown.jsx';
import { PolicyCompliance } from './PolicyCompliance.jsx';
import { ShareCard } from './ShareCard.jsx';
import { GeneratorPanel } from './GeneratorPanel.jsx';
import { SafetyTips } from './SafetyTips.jsx';
import { ScoringExplainer } from './ScoringExplainer.jsx';
import { SettingsBar } from './SettingsBar.jsx';

export default function App() {
  const [password, setPassword] = useState('');
  const { result, phase, isEmpty, retry } = useLiveValidation(password);

  // Walk-away defense: wipe the field after 2 minutes without activity.
  const [notice, setNotice] = useState(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  useIdleClear(!isEmpty, () => {
    setPassword('');
    setNotice('Cleared after 2 minutes of inactivity.');
  });

  // Example chips and the generator's "test it" live away from the score, so
  // a pick scrolls + focuses the results once they render. Typing never jumps.
  const reduced = useReducedMotion();
  const resultsRef = useRef(null);
  const jumpRef = useRef(false);
  const pick = useCallback((value) => { jumpRef.current = true; setPassword(value); }, []);
  useEffect(() => {
    const el = resultsRef.current;
    if (!result || !jumpRef.current || !el) return;
    jumpRef.current = false;
    el.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
  }, [result, reduced]);

  // One-time reveal when transitioning empty -> active.
  const [revealed, setRevealed] = useState(false);
  const wasEmpty = useRef(true);
  useEffect(() => {
    const prev = wasEmpty.current;
    wasEmpty.current = isEmpty;
    if (prev && !isEmpty) setTimeout(() => { setRevealed(true); }, 0);
    if (isEmpty) setTimeout(() => setRevealed(false), 0);
  }, [isEmpty]);

  // Warm the analyzer worker once the browser is idle so the first keystroke
  // doesn't wait on the zxcvbn download.
  useEffect(() => {
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(warmValidator, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warmValidator, 3000);
    return () => clearTimeout(id);
  }, []);

  return (
    <main className="container">
      <SettingsBar />
      <header className="app-header">
        <h1 className="app-title">How strong is your <span className="app-title-accent">password</span>?</h1>
        <p className="app-tagline">An audit against 850M breached passwords and modern cracking benchmarks. Type your real password — it never leaves this page, and the breach check sends only a 5-character hash prefix shared by hundreds of passwords. No accounts, no logging, no storage.</p>
      </header>

      {notice && <Toast message={notice} onDismiss={dismissNotice} />}

      <PasswordInput value={password} onChange={setPassword} />

      {isEmpty && <EmptyState onPick={pick} />}

      {result && (
        <div
          ref={resultsRef}
          tabIndex={-1}
          className={revealed ? 'results results-reveal' : 'results'}
          aria-busy={phase === 'checking'}
          aria-label="Results"
        >
          <ScoreDisplay result={result} phase={phase} />

          {result.hibpUnavailable && (
            <div className="hibp-warning">
              The breach database check could not be completed. This password has NOT been
              verified against known breaches. Retry when you have network connectivity.
              <button type="button" className="copy-btn hibp-retry" onClick={retry}>
                Retry breach check
              </button>
            </div>
          )}

          <ThreatGauge crackSeconds={result.crackSeconds} crackTime={result.crackTime} />
          <RuleAnalysis result={result} phase={phase} />
          <Recommendations result={result} />

          <div className="deep-divider"><span>Deep analysis</span></div>

          <AttackBreakdown sequence={result.attackSequence} />
          <PolicyCompliance result={result} />
          <ShareCard result={result} />
        </div>
      )}

      <GeneratorPanel onUse={pick} />

      <ScoringExplainer />
      <SafetyTips />

      <footer className="app-footer">
        BUILT BY BEN MICKENS ·{' '}
        <a href="https://github.com/cyberpsyon/pw-validator" target="_blank" rel="noreferrer">
          [ SOURCE: GITHUB ]
        </a>
      </footer>
    </main>
  );
}
