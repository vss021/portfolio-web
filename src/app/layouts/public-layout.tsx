import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { SiteFooter } from "@/features/portfolio";

/** Shell for the public portfolio ("/", "/project/:slug"). */
export const PublicLayout = () => {
  const { pathname, hash } = useLocation();

  // Scroll to top on navigation, or to the #section in the URL.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    else window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
};
