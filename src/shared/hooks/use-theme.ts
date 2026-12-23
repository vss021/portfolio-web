import { createContext, useContext, useEffect } from "react";

export type Theme = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";
/** The dashboard and the public site keep separate theme preferences. */
export type ThemeScope = "dashboard" | "site";

/**
 * Storage keys per scope. Must match the pre-paint script in index.html, which
 * applies the class before React loads so there is no flash of the wrong theme.
 */
export const THEME_STORAGE_KEYS: Record<ThemeScope, string> = {
  dashboard: "ui-theme",
  site: "site-theme",
};

export interface ThemeContextValue {
  /** The stored choice for the active scope (may be "system"). */
  theme: Theme;
  /** What is actually applied right now. */
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  scope: ThemeScope;
  setScope: (scope: ThemeScope) => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/** Current theme and setter; must be used inside <ThemeProvider>. */
export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
};

/** Switches the theme scope while the calling layout is mounted (the public site uses "site"). */
export const useThemeScope = (scope: ThemeScope): void => {
  const { setScope } = useTheme();
  useEffect(() => {
    setScope(scope);
    return () => setScope("dashboard");
  }, [scope, setScope]);
};
