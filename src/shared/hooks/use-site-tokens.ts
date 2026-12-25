import { useEffect } from "react";

import { syncThemeColor } from "@/shared/lib/theme-color";

import { useThemeScope } from "./use-theme";

/**
 * Applies the public site's look while the calling page is mounted: its
 * design tokens (index.css → html.site, which also reaches portals such as
 * sheets and dialogs) and its own theme preference. Used by the public layout
 * and the sign-in pages, so moving from the portfolio to sign-in doesn't
 * feel like switching products.
 */
export const useSiteTokens = (): void => {
  useThemeScope("site");
  useEffect(() => {
    const { classList } = document.documentElement;
    classList.add("site");
    syncThemeColor();
    return () => {
      classList.remove("site");
      syncThemeColor();
    };
  }, []);
};
