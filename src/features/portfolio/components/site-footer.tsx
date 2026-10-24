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
        <div className="space-y-1">
          <p className="font-semibold">{profile?.fullName ?? "Portfolio"}</p>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} · All rights reserved ·{" "}
            <Link to="/booking" className="underline-offset-4 hover:text-foreground hover:underline">
              Get a portfolio like this
            </Link>
          </p>
        </div>
        {links.length > 0 && (
          <div className="flex gap-1">
            {links.map(({ label, href, Icon }) => (
              <Button key={label} asChild variant="ghost" size="icon" aria-label={label}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <Icon />
                </a>
              </Button>
            ))}
          </div>
        )}
      </Container>
    </footer>
  );
};
