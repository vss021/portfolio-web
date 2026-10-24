import { configureDateDisplay } from "@/shared/lib/format";

/**
 * Dashboard ("panel") preferences. Mirrors
 * backend/src/modules/users/user.preferences.ts; the API validates every value.
 */
export type PanelTheme = "light" | "dark" | "system";
export type PanelAccent = "violet" | "blue" | "emerald" | "rose" | "amber" | "slate";
export type PanelDensity = "comfortable" | "compact";
export type PanelRadius = "none" | "small" | "medium" | "large";
export type PanelFontSize = "small" | "default" | "large";
export type PanelSidebar = "expanded" | "collapsed";
export type PanelHourCycle = "auto" | "h12" | "h24";

export interface PanelPreferences {
  theme: PanelTheme;
  accent: PanelAccent;
  density: PanelDensity;
  radius: PanelRadius;
  fontSize: PanelFontSize;
  sidebar: PanelSidebar;
  hourCycle: PanelHourCycle;
  landingPage: string;
  reduceMotion: boolean;
}

export const DEFAULT_PREFERENCES: PanelPreferences = {
  theme: "dark",
  accent: "violet",
  density: "comfortable",
  radius: "medium",
  fontSize: "default",
  sidebar: "expanded",
  hourCycle: "auto",
  landingPage: "/dashboard",
  reduceMotion: false,
};

/** Swatch colours for the accent picker (the real tokens live in index.css). */
export const ACCENTS: { value: PanelAccent; label: string; swatch: string }[] = [
  { value: "violet", label: "Violet", swatch: "hsl(262 83% 58%)" },
  { value: "blue", label: "Blue", swatch: "hsl(221 83% 53%)" },
  { value: "emerald", label: "Emerald", swatch: "hsl(160 84% 39%)" },
  { value: "rose", label: "Rose", swatch: "hsl(347 77% 50%)" },
  { value: "amber", label: "Amber", swatch: "hsl(32 95% 44%)" },
  { value: "slate", label: "Slate", swatch: "hsl(215 25% 35%)" },
];

const ATTRIBUTES = ["data-accent", "data-density", "data-radius", "data-font-size", "data-motion"] as const;

/**
 * Applies everything except the theme (owned by ThemeProvider) to <html>, so
 * index.css can restyle the whole panel through CSS variables.
 */
export const applyPanelPreferences = (prefs: PanelPreferences, timeZone?: string | null): void => {
  const root = document.documentElement;
  root.setAttribute("data-accent", prefs.accent);
  root.setAttribute("data-density", prefs.density);
  root.setAttribute("data-radius", prefs.radius);
  root.setAttribute("data-font-size", prefs.fontSize);
  root.setAttribute("data-motion", prefs.reduceMotion ? "reduce" : "full");
  configureDateDisplay({ timeZone: timeZone ?? undefined, hourCycle: prefs.hourCycle });
};

/** Restores the defaults when leaving the dashboard (the public site keeps its own look). */
export const clearPanelPreferences = (): void => {
  for (const attr of ATTRIBUTES) document.documentElement.removeAttribute(attr);
  configureDateDisplay({});
};
