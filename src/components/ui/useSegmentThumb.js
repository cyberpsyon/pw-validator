import { useLayoutEffect, useState } from "react";

// Measures the active option inside a segmented container and positions the
// sliding thumb with CSS variables (port of cyberpsyon.com's Controls.jsx).
// Before it runs, the active option paints its own background.
export function useSegmentThumb(containerRef, activeKey) {
  const [live, setLive] = useState(false);
  useLayoutEffect(() => {
    const box = containerRef.current;
    if (!box) return undefined;
    const place = () => {
      const on = box.querySelector("[data-seg-on='true']");
      if (!on) return;
      box.style.setProperty("--t-x", `${on.offsetLeft}px`);
      box.style.setProperty("--t-y", `${on.offsetTop}px`);
      box.style.setProperty("--t-w", `${on.offsetWidth}px`);
      box.style.setProperty("--t-h", `${on.offsetHeight}px`);
      setLive(true);
    };
    place();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    ro?.observe(box);
    document.fonts?.ready?.then(place);
    return () => ro?.disconnect();
  }, [containerRef, activeKey]);
  return live;
}
