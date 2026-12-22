import { ArrowRight, ExternalLink, Facebook, Github, Instagram, Linkedin, Twitter } from "lucide-react";
import { Link } from "react-router-dom";
import { Typewriter } from "react-simple-typewriter";

import { Container } from "@/shared/components/layout";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/misc";

import type { PublicProfile } from "../api";
import { personal } from "../config/personal";

const SOCIALS = [
  { key: "githubURL", label: "GitHub", Icon: Github },
  { key: "linkedInURL", label: "LinkedIn", Icon: Linkedin },
  { key: "twitterURL", label: "Twitter", Icon: Twitter },
  { key: "instagramURL", label: "Instagram", Icon: Instagram },
  { key: "facebookURL", label: "Facebook", Icon: Facebook },
] as const;

export const HeroSection = ({
  profile,
  loading,
}: {
  profile?: PublicProfile | undefined;
  loading: boolean;
}) => {
  // Dashboard titles first; older profiles fall back to the comma-separated headline.
  const fromProfile = profile?.titles?.length
    ? profile.titles
    : (profile?.headline ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
  const words = fromProfile.length > 0 ? fromProfile : [...personal.typewriterWords];
  const socials = SOCIALS.filter((s) => profile?.[s.key]);
  // An endlessly looping animation is distracting for motion-sensitive visitors (WCAG 2.2.2).
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  return (
    <section aria-label="Introduction" className="relative isolate overflow-hidden">
      {/* Soft brand glow behind the heading */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[420px] w-[720px] max-w-full -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
      />
      <Container className="grid items-center gap-14 py-16 sm:py-24 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-20">
        {loading ? (
          <>
            <div className="space-y-5">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-14 w-3/4" />
              <Skeleton className="h-8 w-1/2" />
            </div>
            <Skeleton className="mx-auto aspect-square w-full max-w-[260px] rounded-full sm:max-w-[320px] lg:max-w-[380px]" />
          </>
        ) : (
          <>
            <div className="space-y-6 text-center md:text-left">
              <Badge variant="outline" className="gap-2 py-1 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available for work
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Hi, I&apos;m <span className="text-gradient">{profile?.fullName ?? "…"}</span>
              </h1>
              {/* One title at a time, typed in a terminal-style line */}
              <p className="flex min-h-[2.5rem] items-center justify-center gap-3 font-mono text-lg font-semibold sm:text-xl md:justify-start lg:text-2xl">
                <span aria-hidden className="text-muted-foreground">
                  &gt;
                </span>
                {/* Screen readers get every title once, not a stream of half-typed words */}
                <span className="sr-only">{words.join(", ")}</span>
                <span aria-hidden className="text-primary">
                  {reduceMotion ? (
                    words[0]
                  ) : (
                    <Typewriter
                      words={words}
                      loop={0}
                      cursor
                      cursorStyle="▌"
                      typeSpeed={70}
                      deleteSpeed={40}
                      delaySpeed={1600}
                    />
                  )}
                </span>
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 md:justify-start">
                <Button asChild size="lg">
                  <Link to="/#projects">
                    View my work <ArrowRight />
                  </Link>
                </Button>
                {profile?.resume?.url && (
                  <Button asChild size="lg" variant="outline">
                    <a href={profile.resume.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink /> View resume
                    </a>
                  </Button>
                )}
                {socials.length > 0 && (
                  <div className="flex items-center gap-1 sm:ml-2">
                    {socials.map(({ key, label, Icon }) => (
                      <Button key={key} asChild variant="ghost" size="icon" aria-label={label}>
                        <a href={profile?.[key]} target="_blank" rel="noopener noreferrer">
                          <Icon />
                        </a>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Circular portrait: gradient ring, soft glow, and an offset outline ring */}
            <div className="relative mx-auto w-full max-w-[200px] sm:max-w-[320px] lg:max-w-[380px] order-first md:order-last">
              <div
                aria-hidden
                className="absolute inset-0 -z-10 scale-110 rounded-full bg-gradient-to-tr from-primary/40 via-fuchsia-500/25 to-sky-500/30 blur-3xl"
              />
              <div
                aria-hidden
                className="absolute -inset-4 rounded-full border border-dashed border-primary/30"
              />
              <div className="rounded-full bg-gradient-to-tr from-primary via-fuchsia-500 to-sky-500 p-1 shadow-2xl shadow-primary/20">
                <img
                  src={profile?.avatar?.url ?? personal.fallbackPortrait}
                  alt={profile?.fullName ?? "Portrait"}
                  className="aspect-square w-full rounded-full border-4 border-background bg-muted object-cover"
                />
              </div>
            </div>
          </>
        )}
      </Container>
    </section>
  );
};
