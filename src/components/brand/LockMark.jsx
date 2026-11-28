// The padlock: brand tile, favicon glyph and the "living lock" beside the
// password field are the same drawing. `open` (0..1) lifts and swings the
// shackle about its right post; CSS animates the change. `mood` adds the
// reactions: "snap" (just locked, strong), "breach" (red shake).

export function LockMark({ open = 0, mood = '', size = 24, className = '' }) {
  return (
    <svg
      className={`lockmark ${mood ? `is-${mood}` : ''} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={{ '--open': open }}
    >
      <path className="lm-shackle" d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" strokeWidth="2.4" strokeLinecap="round" />
      <rect className="lm-body" x="4.5" y="10.5" width="15" height="11" rx="2.6" />
      <circle className="lm-hole" cx="12" cy="15.2" r="1.7" />
      <rect className="lm-hole" x="11.15" y="15.4" width="1.7" height="3.4" rx="0.85" />
    </svg>
  );
}
