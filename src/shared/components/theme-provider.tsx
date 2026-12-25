import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";

import {
  type ResolvedTheme,
  type Theme,
  THEME_STORAGE_KEYS,
  ThemeContext,
  type ThemeContextValue,
  type ThemeScope,
} from "@/shared/hooks/use-theme";
import { syncThemeColor } from "@/shared/lib/theme-color";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const readStored = (key: string, fallback: Theme): Theme => {
  try {
    const value = localStorage.getItem(key);
    return value === "dark" || value === "light" || value === "system" ? value : fallback;
  } catch {
    return fallback;
  }
};

/** Same rule as the pre-paint script: everything outside the dashboard and auth pages is the public site. */
const scopeForPath = (pathname: string): ThemeScope =>
  pathname.startsWith("/dashboard") || /^\/(login|password)(\/|$)/.test(pathname) ? "dashboard" : "site";

const systemPrefersDark = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(DARK_QUERY).matches
    : false;

export const ThemeProvider = ({
  children,
  defaultTheme = "system",
}: {
  children: ReactNode;
  defaultTheme?: Theme;
}) => {
  const [scope, setScope] = useState<ThemeScope>(() => scopeForPath(window.location.pathname));
  const [themes, setThemes] = useState<Record<ThemeScope, Theme>>(() => ({
    dashboard: readStored(THEME_STORAGE_KEYS.dashboard, defaultTheme),
    site: readStored(THEME_STORAGE_KEYS.site, "system"),
  }));
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  // "System" follows OS changes live, not only on load.
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const theme = themes[scope];
  const resolvedTheme: ResolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    const root = document.documentElement;
    // Suppress colour transitions for one frame so the switch is instant everywhere.
    root.classList.add("theme-switching");
    root.classList.remove("light", "dark");
    root.classList.add(resolvedTheme);
    root.style.colorScheme = resolvedTheme;
    syncThemeColor();
    const frame = window.requestAnimationFrame(() => root.classList.remove("theme-switching"));
    return () => window.cancelAnimationFrame(frame);
  }, [resolvedTheme]);

  const setTheme = useCallback(
    (next: Theme) => {
      try {
        localStorage.setItem(THEME_STORAGE_KEYS[scope], next);
      } catch {
        // storage unavailable (private mode): theme still applies for this session
      }
      setThemes((prev) => (prev[scope] === next ? prev : { ...prev, [scope]: next }));
    },
    [scope],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme, setTheme, scope, setScope }),
    [theme, resolvedTheme, setTheme, scope],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
