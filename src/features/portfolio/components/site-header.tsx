import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { env } from "@/shared/config/env";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/shared/ui/sheet";

import { useProfileQuery } from "../api";

// Contact is reached through the "Hire me" button, so it is not repeated as a link.
const SECTIONS = [
  { href: "/#about", label: "About" },
  { href: "/#experience", label: "Experience" },
  { href: "/#projects", label: "Projects" },
  { href: "/#skills", label: "Skills" },
  { href: "/#tools", label: "Toolbox" },
  { href: "/#coding", label: "Coding" },
];

const initials = (name?: string) =>
  (name ?? "P")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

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
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <Container className="flex h-16 items-center gap-6">
        <Link to="/" className="flex items-center gap-2.5 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
            {initials(profile?.fullName)}
          </span>
          <span className="md:hidden xl:inline">{profile?.fullName ?? "Portfolio"}</span>
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              to={s.href}
              aria-current={active === s.href.slice(2) ? "location" : undefined}
              className="rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current]:font-medium aria-[current]:text-foreground"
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
              <Link to="/#contact">Hire me</Link>
            </Button>
          )}

          {/* Phones: the section links move into a slide-out menu */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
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
                  Hire me
                </Link>
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
};
