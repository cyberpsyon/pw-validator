export function Footer() {
  return (
    <footer className="app-footer">
      <span className="footer-wordmark" aria-hidden="true">VALIDATOR</span>
      <p className="footer-line">
        Runs entirely in your browser. Nothing is stored, logged or sent, except a 5-character hash prefix for the
        breach check.
      </p>
      <p className="footer-credit">
        Built by Ben Mickens ·{' '}
        <a href="https://www.cyberpsyon.com" target="_blank" rel="noreferrer">CyberPsyon</a> ·{' '}
        <a href="https://github.com/cyberpsyon/pw-validator" target="_blank" rel="noreferrer">Source on GitHub</a>
      </p>
    </footer>
  );
}
