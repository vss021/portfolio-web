import { Outlet } from "react-router-dom";

import { SiteFooter, SiteHeader } from "@/features/portfolio";
import { useSiteTokens } from "@/shared/hooks/use-site-tokens";

import { useSiteScroll } from "../hooks/use-site-scroll";

/** Shell for every public page: portfolio, project pages and booking. */
export const PublicLayout = () => {
  // Public-site tokens and its own theme preference (defaults to the OS), separate from the dashboard.
  useSiteTokens();

  useSiteScroll();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Keyboard users can jump past the header navigation */}
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
};
