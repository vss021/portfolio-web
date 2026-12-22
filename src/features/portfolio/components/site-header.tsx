import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { env } from "@/shared/config/env";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/shared/ui/sheet";

import { useProfileQuery } from "../api";

// Contact is reached through the "Get in touch" button, so it is not repeated as a link.
// Tools live inside the Skills section (#tools still resolves there).
const SECTIONS = [
  { href: "/#about", label: "About" },
  { href: "/#experience", label: "Experience" },
  { href: "/#projects", label: "Projects" },
  { href: "/#skills", label: "Skills" },
  { href: "/#coding", label: "Coding" },
];

/**
 * Id of the section currently under the header (the last one whose top has passed 40% of
 * the viewport), so the nav can show where the reader is. Sections load at different
 * times, so they are looked up on every scroll rather than observed once.
 */
const useActiveSection = (enabled: boolean) => {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current: string | null = null;
      // "contact" has no nav link, but must stop "Coding" staying highlighted below it.
      for (const id of [...SECTIONS.map((s) => s.href.slice(2)), "contact"]) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [enabled]);

  return active;
};

/**
 * Sticky top bar shared by every public page (portfolio, project, booking).
 * The portfolio pages stay free of platform links; the dashboard sign-in is
 * offered only on the booking page.
 */
export const SiteHeader = () => {
  const { data: profile } = useProfileQuery(undefined, { skip: !env.portfolioKey });
  const { pathname } = useLocation();
  const onBooking = pathname.startsWith("/booking");
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useActiveSection(pathname === "/");

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <Container className="flex h-16 items-center gap-6">
        <Link to="/" translate="no" className="shrink-0 font-semibold tracking-[-0.01em]">
          {profile?.fullName ?? "Portfolio"}
        </Link>

        {/* The current section is underlined in the signal colour */}
        <nav aria-label="Sections" className="hidden h-full items-stretch md:flex">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              to={s.href}
              aria-current={active === s.href.slice(2) ? "location" : undefined}
              className="flex items-center border-b-2 border-transparent px-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current]:border-primary aria-[current]:text-foreground"
            >
              {s.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {onBooking ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
          ) : (
            <Button asChild size="sm" className="hidden md:inline-flex">
              <Link to="/#contact">Get in touch</Link>
            </Button>
          )}

          {/* Phones: the section links move into a slide-out menu */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-11 w-11 md:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 max-w-[85vw]">
              <SheetTitle className="text-left text-lg">{profile?.fullName ?? "Menu"}</SheetTitle>
              <nav aria-label="Sections" className="grid gap-1">
                {SECTIONS.map((s) => (
                  <Link
                    key={s.href}
                    to={s.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active === s.href.slice(2) ? "location" : undefined}
                    className="rounded-md px-3 py-2.5 text-base text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current]:bg-muted aria-[current]:font-medium aria-[current]:text-foreground"
                  >
                    {s.label}
                  </Link>
                ))}
              </nav>
              <Button asChild className="mt-2">
                <Link to="/#contact" onClick={() => setMenuOpen(false)}>
                  Get in touch
                </Link>
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
};
