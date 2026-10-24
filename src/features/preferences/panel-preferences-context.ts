import { createContext, useContext } from "react";

import type { PanelPreferences } from "@/shared/config/panel-preferences";

export interface PanelPreferencesContextValue {
  /** Saved preferences with any unsaved preview applied: what the panel shows now. */
  effective: PanelPreferences;
  saved: PanelPreferences;
  save: (changes: Partial<PanelPreferences>) => Promise<boolean>;
  saving: boolean;
  /** Unsaved changes shown live across the whole panel (the settings page sets these). */
  setPreview: (preview: Partial<PanelPreferences>) => void;
}

export const PanelPreferencesContext = createContext<PanelPreferencesContextValue | undefined>(undefined);

/** Panel preferences for the dashboard; must be used inside <PanelPreferencesProvider>. */
export const usePanelPreferencesContext = (): PanelPreferencesContextValue => {
  const ctx = useContext(PanelPreferencesContext);
  if (!ctx) throw new Error("usePanelPreferencesContext must be used inside <PanelPreferencesProvider>");
  return ctx;
};
