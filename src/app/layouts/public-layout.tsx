import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { SiteFooter, SiteHeader } from "@/features/portfolio";

/** Shell for every public page: portfolio, project pages and booking. */
export const PublicLayout = () => {
  const { pathname, hash } = useLocation();

  // Scroll to top on navigation, or to the #section in the URL (after content renders).
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    const id = hash.slice(1);
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    scroll();
    const timer = setTimeout(scroll, 400);
    return () => clearTimeout(timer);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
};
