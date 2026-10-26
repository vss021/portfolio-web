import { Link, useLocation } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { env } from "@/shared/config/env";
import { Button } from "@/shared/ui/button";

import { useProfileQuery } from "../api";

const SECTIONS = [
  { href: "/#about", label: "About" },
  { href: "/#projects", label: "Projects" },
  { href: "/#skills", label: "Skills" },
  { href: "/#contact", label: "Contact" },
];

const initials = (name?: string) =>
  (name ?? "P")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

/**
 * Sticky top bar shared by every public page (portfolio, project, booking).
 * The portfolio pages stay free of platform links; the dashboard sign-in is
 * offered only on the booking page.
 */
export const SiteHeader = () => {
  const { data: profile } = useProfileQuery(undefined, { skip: !env.portfolioKey });
  const onBooking = useLocation().pathname.startsWith("/booking");

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <Container className="flex h-16 items-center gap-6">
        <Link to="/" className="flex items-center gap-2.5 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
            {initials(profile?.fullName)}
          </span>
          <span className="hidden sm:inline">{profile?.fullName ?? "Portfolio"}</span>
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              to={s.href}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {s.label}
            </Link>
          ))}
        </nav>

        {onBooking && (
          <div className="ml-auto">
            <Button asChild variant="outline" size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
          </div>
        )}
      </Container>
    </header>
  );
};
