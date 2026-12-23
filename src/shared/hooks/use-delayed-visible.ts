import { useEffect, useState } from "react";

/**
 * Shows a loading indicator only if loading lasts longer than `delay`, so
 * fast responses don't flash a spinner. Once visible it stays for at least
 * `minDuration`, so it doesn't blink on and off.
 */
export const useDelayedVisible = (active: boolean, { delay = 300, minDuration = 400 } = {}): boolean => {
  const [visible, setVisible] = useState(false);
  const [shownAt, setShownAt] = useState<number | null>(null);

  useEffect(() => {
    if (active) {
      if (visible) return;
      const timer = window.setTimeout(() => {
        setVisible(true);
        setShownAt(Date.now());
      }, delay);
      return () => window.clearTimeout(timer);
    }
    if (!visible) return;
    const remaining = Math.max(0, minDuration - (Date.now() - (shownAt ?? 0)));
    const timer = window.setTimeout(() => setVisible(false), remaining);
    return () => window.clearTimeout(timer);
  }, [active, visible, shownAt, delay, minDuration]);

  return visible;
};
