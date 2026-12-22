import { Github, Linkedin, Mail } from "lucide-react";
import { Link } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { env } from "@/shared/config/env";
import { Button } from "@/shared/ui/button";

import { useProfileQuery } from "../api";

/** Footer shared by every public page. Links come from the profile. */
export const SiteFooter = () => {
  const { data: profile } = useProfileQuery(undefined, { skip: !env.portfolioKey });
  const links = [
    { label: "GitHub", href: profile?.githubURL, Icon: Github },
    { label: "LinkedIn", href: profile?.linkedInURL, Icon: Linkedin },
    { label: "Email", href: profile?.contactEmail && `mailto:${profile.contactEmail}`, Icon: Mail },
  ].filter((l): l is { label: string; href: string; Icon: typeof Github } => Boolean(l.href));

  return (
    <footer className="border-t">
      <Container className="flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} <span translate="no">{profile?.fullName ?? "Portfolio"}</span>
          </p>
          <p>
            Built on my own multi-tenant portfolio platform.{" "}
            <Link
              to="/booking"
              className="text-foreground underline decoration-border underline-offset-4 hover:decoration-primary"
            >
              Get a portfolio like this
            </Link>
          </p>
        </div>
        {links.length > 0 && (
          <ul className="-ml-3 flex gap-1 sm:ml-0">
            {links.map(({ label, href, Icon }) => (
              <li key={label}>
                <Button asChild variant="ghost" size="icon" className="h-11 w-11">
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    aria-label={label}
                  >
                    <Icon aria-hidden />
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </footer>
  );
};
