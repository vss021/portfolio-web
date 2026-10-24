/**
 * Preferences feature: applies the signed-in user's panel preferences to the
 * dashboard (theme, accent, density, …) and saves them. Kept apart from the
 * settings pages so the dashboard shell does not load those pages eagerly.
 */
export { useResetPreferencesMutation } from "./api";
export { usePanelPreferencesContext } from "./panel-preferences-context";
export { PanelPreferencesProvider } from "./panel-preferences-provider";
