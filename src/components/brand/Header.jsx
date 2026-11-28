import { LockMark } from './LockMark.jsx';

const GITHUB = 'https://github.com/cyberpsyon/pw-validator';

// Glass top bar: the lock tile and wordmark (same treatment as the CertRx
// "Rx" and CyberPsyon "CP" tiles), the maker link and source.
export function Header() {
  return (
    <header className="app-header">
      <a className="brand" href="/" aria-label="Password Validator home">
        <span className="brand-tile" aria-hidden="true">
          <LockMark size={20} />
        </span>
        <span className="brand-word">Password Validator</span>
      </a>
      <nav className="header-right" aria-label="About this site">
        <a className="brand-sub" href="https://www.cyberpsyon.com" target="_blank" rel="noreferrer">
          by CyberPsyon
        </a>
        <a className="gh-pill" href={GITHUB} target="_blank" rel="noreferrer" aria-label="Source code on GitHub">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
            <path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.62-2.81 5.64-5.49 5.94.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58C20.56 22.29 24 17.8 24 12.5 24 5.87 18.63.5 12 .5z" />
          </svg>
          <span>Source</span>
        </a>
      </nav>
    </header>
  );
}
