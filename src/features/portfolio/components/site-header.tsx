import { FileText, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { env } from "@/shared/config/env";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/shared/ui/sheet";

import { useProfileQuery } from "../api";
import { useSiteSections } from "../lib/site-profile";
import { SiteMonogram } from "./site-monogram";
import { ThemeToggle } from "./theme-toggle";

// Page order (home-page.tsx). Coding practice lives inside About; Work is the #projects section.
const SECTIONS = [
  { id: "experience", label: "Experience", key: "experience" },
  { id: "projects", label: "Work", key: "projects" },
  { id: "skills", label: "Skills", key: "skills" },
  { id: "about", label: "About", key: "about" },
  { id: "services", label: "Services", key: "services" },
  { id: "contact", label: "Contact", key: "about" },
] as const;

/**
 * The section under a line at 35% of the viewport. Sections are sorted by
 * where they actually are (not by list order), and the last one wins once the
 * page can't scroll further, so a short final section still gets highlighted.
 */
const useActiveSection = (ids: string[], enabled: boolean) => {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      const placed = key
        .split(",")
        .map((id) => ({ id, top: document.getElementById(id)?.getBoundingClientRect().top }))
        .filter((s): s is { id: string; top: number } => s.top !== undefined)
        .sort((a, b) => a.top - b.top);
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const current = atBottom ? placed.at(-1) : placed.filter((s) => s.top <= line).at(-1);
      setActive(current?.id ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    // Sections load their data at different times and change height; re-check when they do.
    const resize = new ResizeObserver(onScroll);
    resize.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [key, enabled]);

  return active;
};

/** Sticky top bar shared by every public page (portfolio, project, booking, 404). */
export const SiteHeader = () => {
  const { data: profile } = useProfileQuery(undefined, { skip: !env.portfolioKey });
  const { pathname } = useLocation();
  const onBooking = pathname.startsWith("/booking");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Only link to sections that have something in them.
  const present = useSiteSections();
  const sections = SECTIONS.filter((s) => present[s.key]);
  const active = useActiveSection(
    sections.map((s) => s.id),
    pathname === "/",
  );
  const resume = profile?.resume?.url;

  // The bottom rule appears once the page has scrolled, so the hero starts clean.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLink = (s: (typeof sections)[number], mobile = false) => (
    <Link
      key={s.id}
      to={`/#${s.id}`}
      onClick={mobile ? () => setMenuOpen(false) : undefined}
      aria-current={active === s.id ? "true" : undefined}
      className={
        mobile
          ? // Hover fill only on devices that hover, so a tapped item doesn't stay "selected".
            "relative flex min-h-11 items-center rounded-md px-3 text-base text-muted-foreground [@media(hover:hover)]:hover:bg-muted [@media(hover:hover)]:hover:text-foreground aria-[current]:font-medium aria-[current]:text-foreground aria-[current]:before:absolute aria-[current]:before:inset-y-2.5 aria-[current]:before:left-0 aria-[current]:before:w-0.5 aria-[current]:before:rounded-full aria-[current]:before:bg-primary"
          : "flex items-center border-b-2 border-transparent px-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground aria-[current]:border-primary aria-[current]:text-foreground"
      }
    >
      {s.label}
    </Link>
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-background/85 backdrop-blur transition-colors duration-150 supports-[backdrop-filter]:bg-background/80",
        !scrolled && "border-transparent",
      )}
    >
      <Container className="flex h-16 items-center gap-6">
        <SiteMonogram name={profile?.fullName} />

        {/* The current section is underlined in the accent colour */}
        <nav aria-label="Sections" className="hidden h-full items-stretch md:flex">
          {sections.map((s) => navLink(s))}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {resume && !onBooking && (
            <a
              href={resume}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden px-2 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground md:inline"
            >
              Résumé<span className="sr-only"> (PDF, opens in a new tab)</span>
            </a>
          )}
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
            <SheetContent side="right" className="flex w-72 max-w-[85vw] flex-col">
              <SheetTitle className="text-left text-lg">{profile?.fullName ?? "Menu"}</SheetTitle>
              <nav aria-label="Sections" className="grid gap-1">
                {sections.map((s) => navLink(s, true))}
                {resume && (
                  <a
                    href={resume}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center gap-2 rounded-md px-3 text-base text-muted-foreground [@media(hover:hover)]:hover:bg-muted"
                  >
                    <FileText aria-hidden className="h-4 w-4" /> Résumé
                    <span className="sr-only"> (PDF, opens in a new tab)</span>
                  </a>
                )}
              </nav>
              {/* The main action stays pinned at the bottom of the drawer */}
              <Button asChild size="lg" className="mt-auto">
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
