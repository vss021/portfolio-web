import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { SiteFooter, SiteHeader } from "@/features/portfolio";

/** Shell for every public page: portfolio, project pages and booking. */
export const PublicLayout = () => {
  const { pathname, hash } = useLocation();

  // Public-site design tokens (index.css → html.site), also reaching portals such as the menu sheet.
  useEffect(() => {
    document.documentElement.classList.add("site");
    return () => document.documentElement.classList.remove("site");
  }, []);

  // Scroll to top on navigation, or to the #section in the URL. Sections above the target load
  // their data at different times and push it down, so re-align a few times while the page
  // settles, and stop as soon as the visitor scrolls themselves.
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    const id = hash.slice(1);
    let userScrolled = false;
    const stop = () => {
      userScrolled = true;
    };
    const align = () => {
      if (!userScrolled) document.getElementById(id)?.scrollIntoView({ behavior: "auto" });
    };
    const timers = [0, 300, 800, 1600].map((ms) => window.setTimeout(align, ms));
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [pathname, hash]);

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
