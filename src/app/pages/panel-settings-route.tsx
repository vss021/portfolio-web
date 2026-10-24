import { PanelSettingsPage } from "../lazy-pages";
import { useLandingOptions } from "../navigation";

/** Panel settings with the start-page choices this user's navigation allows. */
export const PanelSettingsRoute = () => <PanelSettingsPage landingOptions={useLandingOptions()} />;
