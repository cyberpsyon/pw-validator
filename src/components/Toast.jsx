import { useEffect } from 'react';

const AUTO_DISMISS_MS = 8000;

// Polite status toast, auto-dismisses; dismiss button for early close.
export function Toast({ message, onDismiss }) {
  useEffect(() => {
    const id = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(id);
  }, [message, onDismiss]);

  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{message}</span>
      <button type="button" className="toast-close" aria-label="Dismiss" onClick={onDismiss}>×</button>
    </div>
  );
}
