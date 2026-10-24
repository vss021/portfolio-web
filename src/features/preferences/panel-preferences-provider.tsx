import { type ReactNode, useEffect, useLayoutEffect, useMemo, useState } from "react";

import {
  applyPanelPreferences,
  clearPanelPreferences,
  type PanelPreferences,
} from "@/shared/config/panel-preferences";
import { useTheme } from "@/shared/hooks/use-theme";
import { configureDateDisplay } from "@/shared/lib/format";

import { PanelPreferencesContext } from "./panel-preferences-context";
import { usePanelPreferences } from "./use-panel-preferences";

/**
 * Applies the user's panel preferences to the dashboard: theme, accent,
 * radius, text size, density, motion and date display. Wraps the dashboard
 * shell; leaving it restores the defaults for the public site.
 */
export const PanelPreferencesProvider = ({ children }: { children: ReactNode }) => {
  const { preferences: saved, timeZone, save, saving } = usePanelPreferences();
  const [preview, setPreview] = useState<Partial<PanelPreferences>>({});
  const effective = useMemo(() => ({ ...saved, ...preview }), [saved, preview]);
  const { theme, setTheme } = useTheme();

  // During render (idempotent), so dates in this very render already use the user's zone and clock.
  configureDateDisplay({ timeZone: timeZone ?? undefined, hourCycle: effective.hourCycle });

  useLayoutEffect(() => applyPanelPreferences(effective, timeZone), [effective, timeZone]);
  useEffect(() => {
    if (theme !== effective.theme) setTheme(effective.theme);
  }, [effective.theme, theme, setTheme]);
  useEffect(() => clearPanelPreferences, []);

  const value = useMemo(
    () => ({ effective, saved, save, saving, setPreview }),
    [effective, saved, save, saving],
  );
  return <PanelPreferencesContext.Provider value={value}>{children}</PanelPreferencesContext.Provider>;
};
