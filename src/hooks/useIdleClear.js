import { useEffect, useRef } from 'react';

const ACTIVITY_EVENTS = ['keydown', 'pointerdown', 'pointermove', 'scroll', 'touchstart'];
const THROTTLE_MS = 1000;

// Calls `onIdle` after `ms` of no user activity while `active` is true.
// Any keyboard/pointer/scroll activity on the window resets the countdown
// (throttled so pointermove doesn't churn timers).
export function useIdleClear(active, onIdle, ms = 120_000) {
  const onIdleRef = useRef(onIdle);
  useEffect(() => { onIdleRef.current = onIdle; }, [onIdle]);

  useEffect(() => {
    if (!active) return undefined;

    let timer = null;
    let lastReset = 0;

    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => onIdleRef.current(), ms);
    };
    const onActivity = () => {
      const now = Date.now();
      if (now - lastReset < THROTTLE_MS) return;
      lastReset = now;
      arm();
    };

    arm();
    for (const ev of ACTIVITY_EVENTS) window.addEventListener(ev, onActivity, { passive: true });
    return () => {
      clearTimeout(timer);
      for (const ev of ACTIVITY_EVENTS) window.removeEventListener(ev, onActivity);
    };
  }, [active, ms]);
}
