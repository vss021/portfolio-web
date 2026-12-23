import { ArrowUpRight, Github, Linkedin, Mail } from "lucide-react";
import { Link } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { env } from "@/shared/config/env";

import { useProfileQuery } from "../api";
import { ThemeToggle } from "./theme-toggle";

/** Footer shared by every public page. Links come from the profile and carry visible labels. */
export const SiteFooter = () => {
  const { data: profile } = useProfileQuery(undefined, { skip: !env.portfolioKey });
  const links = [
    { label: "GitHub", href: profile?.githubURL, Icon: Github },
    { label: "LinkedIn", href: profile?.linkedInURL, Icon: Linkedin },
    { label: "Email", href: profile?.contactEmail && `mailto:${profile.contactEmail}`, Icon: Mail },
  ].filter((l): l is { label: string; href: string; Icon: typeof Github } => Boolean(l.href));

  return (
    <footer className="border-t">
      <Container className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} <span translate="no">{profile?.fullName ?? "Portfolio"}</span>
          </p>
          <p>
            Built on the Multi-tenant Portfolio Platform.{" "}
            <Link
              to="/booking"
              className="inline-flex items-center gap-0.5 text-foreground underline decoration-border underline-offset-4 hover:decoration-primary"
            >
              Request your own <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {links.length > 0 && (
            <ul className="flex flex-wrap items-center gap-x-5">
              {links.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
                  >
                    <Icon aria-hidden className="h-4 w-4" />
                    {label}
                    {href.startsWith("http") && (
                      <span className="sr-only"> profile (opens in a new tab)</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <ThemeToggle className="-mr-2" />
        </div>
      </Container>
    </footer>
  );
};
