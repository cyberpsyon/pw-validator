import { useCallback, useEffect, useRef, useState } from 'react';

import { useLiveValidation } from '../hooks/useLiveValidation.js';
import { warmValidator } from '../lib/validatorClient.js';
import { useIdleClear } from '../hooks/useIdleClear.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { installFx, scanReveals } from '../lib/fx.js';
import { Header } from './brand/Header.jsx';
import { Footer } from './brand/Footer.jsx';
import Kinetic from './ui/Kinetic.jsx';
import { HardeningField } from './fx/HardeningField.jsx';
import { Toast } from './Toast.jsx';
import { PasswordInput } from './PasswordInput.jsx';
import { LengthStrip } from './checker/LengthStrip.jsx';
import { BreachScan } from './checker/BreachScan.jsx';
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
import { analyzeChars } from '../lib/validator-core.js';

const wideEnough = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(min-width: 760px)').matches;

// The living lock: open while weak, lowering as the score climbs, snapped
// shut at STRONG/EXCELLENT, shaking red when the password is breached.
function lockState(result, isEmpty) {
  if (isEmpty || !result) return { open: 1, mood: '' };
  if (result.breachFound) return { open: 0.85, mood: 'breach' };
  if (result.rating === 'STRONG' || result.rating === 'EXCELLENT') return { open: 0, mood: 'snap' };
  return { open: Math.max(0.15, 1 - result.score / 100), mood: '' };
}

export default function App() {
  const [password, setPassword] = useState('');
  const [revealed, setRevealedPw] = useState(false);
  const { result, phase, isEmpty, retry, hibpMeta } = useLiveValidation(password);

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

  // One-time staggered reveal when transitioning empty -> active.
  const [revealAnim, setRevealAnim] = useState(false);
  const wasEmpty = useRef(true);
  useEffect(() => {
    const prev = wasEmpty.current;
    wasEmpty.current = isEmpty;
    if (prev && !isEmpty) setTimeout(() => { setRevealAnim(true); }, 0);
    if (isEmpty) setTimeout(() => setRevealAnim(false), 0);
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

  // Motion layer: pointer effects once, scroll reveals after each render.
  useEffect(() => { installFx(); }, []);
  useEffect(() => {
    const id = requestAnimationFrame(scanReveals);
    return () => cancelAnimationFrame(id);
  });

  // Background: keystroke pulses and the live strength.
  const [pulse, setPulse] = useState(0);
  const onType = useCallback((v) => { setPassword(v); setPulse((p) => p + 1); }, []);
  const [field] = useState(wideEnough);
  const vaultRef = useRef(null);
  const chars = password ? analyzeChars(password) : null;
  const lock = lockState(result, isEmpty);

  return (
    <>
      {field && (
        <HardeningField
          strength={isEmpty || !result ? null : result.score / 100}
          fail={!!result?.hardFail && !isEmpty}
          pending={!isEmpty && phase === 'checking'}
          pulse={pulse}
          originRef={vaultRef}
        />
      )}
      <Header />
      <main className="container">
        <section className="hero">
          <p className="eyebrow">01 / Live audit</p>
          <Kinetic as="h1" className="app-title display" text="How strong is your password?" highlight="password" />
          <p className="app-tagline">
            An audit against 850M breached passwords and modern cracking benchmarks. Type your real password: it
            never leaves this page, and the breach check sends only a 5-character hash prefix shared by hundreds of
            passwords. No accounts, no logging, no storage.
          </p>
          <p className="bracket-tags">
            <span>runs in your browser</span>
            <span>5-character hash prefix only</span>
            <span>nothing stored</span>
          </p>
        </section>

        {notice && <Toast message={notice} onDismiss={dismissNotice} />}

        <section className={`vault card glass-edge${isEmpty ? '' : ' is-active'} tone-${lock.mood || 'open'}`} ref={vaultRef} data-spotlight>
          <PasswordInput
            value={password}
            onChange={onType}
            reveal={revealed}
            onRevealChange={setRevealedPw}
            lock={lock}
          />
          {!isEmpty && <LengthStrip password={password} revealed={revealed} chars={chars} />}
        </section>

        {isEmpty && <EmptyState onPick={pick} />}

        {result && (
          <div
            ref={resultsRef}
            tabIndex={-1}
            className={revealAnim ? 'results results-reveal' : 'results'}
            aria-busy={phase === 'checking'}
            aria-label="Results"
          >
            <ScoreDisplay result={result} phase={phase} />
            <ThreatGauge crackSeconds={result.crackSeconds} crackTime={result.crackTime} />
            <BreachScan result={result} phase={phase} meta={hibpMeta} onRetry={retry} />

            <div className="results-pair">
              <RuleAnalysis result={result} phase={phase} />
              <Recommendations result={result} />
            </div>

            <div className="deep-divider"><span>Deep analysis</span></div>

            <AttackBreakdown sequence={result.attackSequence} revealed={revealed} />
            <div className="results-pair">
              <PolicyCompliance result={result} />
              <ShareCard result={result} />
            </div>
          </div>
        )}

        <GeneratorPanel onUse={pick} />

        <div className="learn">
          <p className="eyebrow">03 / Learn</p>
          <ScoringExplainer />
          <SafetyTips />
        </div>
      </main>
      <Footer />
    </>
  );
}
