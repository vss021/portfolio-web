import { useEffect, useLayoutEffect, useRef } from "react";
import { NavigationType, useLocation, useNavigationType } from "react-router-dom";

const STORAGE_KEY = "site-scroll";
/** How long content may keep moving the target, counted from when the target is first on the page. */
const SETTLE_MS = 5000;

/** Scroll position per history entry. Kept across a reload, not across a fresh visit. */
const readPositions = (): Record<string, number> => {
  try {
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (entry?.type === "navigate") return {};
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
};
const positions = readPositions();

/**
 * Scrolling and focus for the public pages:
 * - a new page starts at the top, a #section link goes to that section;
 * - Back, Forward and reload return to where the visitor was;
 * - keyboard and screen-reader focus follows.
 * Sections load at different times and push the target around, so it's
 * re-aligned whenever the page changes height, until the visitor takes over.
 * (The router's <ScrollRestoration> aligns only once, before content loads.)
 */
export const useSiteScroll = () => {
  const { key, hash } = useLocation();
  const navigationType = useNavigationType();
  const currentKey = useRef<string>();

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    const remember = () => {
      if (currentKey.current) positions[currentKey.current] = window.scrollY;
    };
    const persist = () => {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
      } catch {
        // Storage blocked: Back still works, a reload starts at the top.
      }
    };
    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("pagehide", persist);
    return () => {
      window.history.scrollRestoration = "auto";
      window.removeEventListener("scroll", remember);
      window.removeEventListener("pagehide", persist);
    };
  }, []);

  useLayoutEffect(() => {
    // Set before the browser reports any scroll caused by the new page's height.
    const navigated = currentKey.current !== undefined && currentKey.current !== key;
    currentKey.current = key;

    const saved = navigationType === NavigationType.Pop ? positions[key] : undefined;
    const id = saved === undefined ? hash.slice(1) : "";

    const align = () => {
      if (id) document.getElementById(id)?.scrollIntoView();
      else window.scrollTo({ top: saved ?? 0, behavior: "instant" });
    };
    align();

    const main = document.getElementById("main");
    if (navigated && !id) main?.focus({ preventScroll: true });
    if (!id && !saved) return;

    // The section heading takes focus once it exists, and after a closing menu has let go of it.
    let headingPending = false;
    const focusHeading = () => {
      const heading = document.getElementById(`${id}-title`) ?? document.getElementById(id);
      if (!headingPending || !heading) return;
      headingPending = false;
      heading.focus({ preventScroll: true });
    };

    let settleTimer: number | undefined;
    const targetExists = () =>
      id
        ? document.getElementById(id) !== null
        : document.documentElement.scrollHeight - window.innerHeight >= (saved ?? 0);

    const resize = new ResizeObserver(() => {
      align();
      focusHeading();
      if (settleTimer === undefined && targetExists()) settleTimer = window.setTimeout(stop, SETTLE_MS);
    });
    if (main) resize.observe(main);
    const focusTimer = window.setTimeout(() => {
      headingPending = Boolean(id);
      focusHeading();
    }, 350);

    const events = ["wheel", "touchmove", "pointerdown", "keydown"] as const;
    const stop = () => {
      resize.disconnect();
      window.clearTimeout(focusTimer);
      window.clearTimeout(settleTimer);
      events.forEach((e) => window.removeEventListener(e, stop));
    };
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    return stop;
  }, [key, hash, navigationType]);
};
