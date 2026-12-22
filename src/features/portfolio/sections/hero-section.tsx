import { FileText, Github, Linkedin, Mail } from "lucide-react";
import { Link } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/misc";

import type { PublicProfile } from "../api";
import { personal } from "../config/personal";

/**
 * The portrait as a staff-badge style card: a 3:4 photo (the source is a
 * 451×601 portrait, so the frame is capped at 22rem to keep it sharp) with a
 * caption strip for name, role and availability attached underneath.
 */
const PortraitCard = ({ profile, role }: { profile: PublicProfile; role: string }) => (
  <figure className="mx-auto w-full max-w-[18rem] overflow-hidden rounded-lg border bg-card sm:max-w-[20rem] lg:ml-auto lg:mr-0 lg:max-w-[22rem]">
    <img
      src={profile.avatar?.url ?? personal.fallbackPortrait}
      alt={`Portrait of ${profile.fullName}`}
      width={451}
      height={601}
      // React 18 only passes the lowercase HTML attribute through.
      {...{ fetchpriority: "high" }}
      className="aspect-[3/4] w-full bg-muted object-cover object-top"
    />
    <figcaption className="flex items-center justify-between gap-3 border-t border-l-[3px] border-l-primary px-4 py-3">
      <span className="min-w-0">
        <span translate="no" className="block truncate font-semibold">
          {profile.fullName}
        </span>
        <span className="block text-sm text-muted-foreground">
          {role}, {personal.location}
        </span>
      </span>
      {personal.openToWork && (
        <span className="shrink-0 rounded-md border px-2 py-1 text-xs font-medium text-primary">
          Open to work
        </span>
      )}
    </figcaption>
  </figure>
);

export const HeroSection = ({
  profile,
  loading,
}: {
  profile?: PublicProfile | undefined;
  loading: boolean;
}) => {
  const role = profile?.titles?.[0] ?? personal.typewriterWords[0];
  const links = [
    { href: profile?.githubURL, label: "GitHub", Icon: Github },
    { href: profile?.linkedInURL, label: "LinkedIn", Icon: Linkedin },
    { href: profile?.contactEmail && `mailto:${profile.contactEmail}`, label: "Email", Icon: Mail },
  ].filter((l): l is { href: string; label: string; Icon: typeof Github } => Boolean(l.href));

  return (
    <section aria-label="Introduction">
      <Container className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:py-24">
        {loading || !profile ? (
          <>
            <div className="space-y-5 lg:col-span-7">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-16 w-4/5" />
              <Skeleton className="h-7 w-3/5" />
            </div>
            <Skeleton className="mx-auto aspect-[3/4] w-full max-w-[20rem] lg:col-span-5" />
          </>
        ) : (
          <>
            <div className="lg:col-span-7">
              <p className="text-lg text-muted-foreground">{role}</p>
              <h1 className="mt-3 text-[clamp(2.75rem,1.8rem+4vw,5rem)] font-semibold leading-[1.02] tracking-[-0.03em]">
                {profile.fullName}
              </h1>
              <p className="mt-6 max-w-[36rem] text-lg leading-relaxed text-muted-foreground sm:text-xl">
                {personal.heroStatement}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link to="/#projects">See my work</Link>
                </Button>
                {profile.resume?.url && (
                  <Button asChild size="lg" variant="outline">
                    <a href={profile.resume.url} target="_blank" rel="noopener noreferrer">
                      <FileText aria-hidden /> View resume
                    </a>
                  </Button>
                )}
              </div>

              {links.length > 0 && (
                <ul className="-ml-3 mt-6 flex items-center gap-1">
                  {links.map(({ href, label, Icon }) => (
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
            </div>

            <div className="lg:col-span-5">
              <PortraitCard profile={profile} role={role} />
            </div>
          </>
        )}
      </Container>
    </section>
  );
};
