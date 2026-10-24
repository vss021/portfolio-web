import { type ReactNode, useEffect, useMemo, useState } from "react";

import { type Theme, ThemeContext, type ThemeContextValue } from "@/shared/hooks/use-theme";

const readStored = (key: string, fallback: Theme): Theme => {
  try {
    const value = localStorage.getItem(key);
    return value === "dark" || value === "light" || value === "system" ? value : fallback;
  } catch {
    return fallback;
  }
};

export const ThemeProvider = ({
  children,
  defaultTheme = "dark",
  storageKey = "ui-theme",
}: {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}) => {
  const [theme, setThemeState] = useState<Theme>(() => readStored(storageKey, defaultTheme));

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    const resolved =
      theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : theme;
    root.classList.add(resolved);
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: (next) => {
        try {
          localStorage.setItem(storageKey, next);
        } catch {
          // storage unavailable (private mode): theme still applies for this session
        }
        setThemeState(next);
      },
    }),
    [theme, storageKey],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
