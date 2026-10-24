import { ArrowRight, ExternalLink, Facebook, Github, Instagram, Linkedin, Twitter } from "lucide-react";
import { Link } from "react-router-dom";
import { Typewriter } from "react-simple-typewriter";

import { Container } from "@/shared/components/layout";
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
  const words = profile?.headline
    ? [profile.headline, ...personal.typewriterWords]
    : [...personal.typewriterWords];
  const socials = SOCIALS.filter((s) => profile?.[s.key]);

  return (
    <section aria-label="Introduction" className="relative isolate overflow-hidden">
      {/* Soft brand glow behind the heading */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[420px] w-[720px] max-w-full -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
      />
      <Container className="py-20 sm:py-28">
        {loading ? (
          <div className="max-w-3xl space-y-5">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-14 w-3/4" />
            <Skeleton className="h-8 w-1/2" />
          </div>
        ) : (
          <div className="max-w-3xl space-y-6">
            <Badge variant="outline" className="gap-2 py-1 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available for work
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Hi, I&apos;m <span className="text-gradient">{profile?.fullName ?? "…"}</span>
            </h1>
            <p className="min-h-[2rem] text-xl font-medium text-muted-foreground sm:text-2xl">
              <Typewriter words={words} loop={0} cursor typeSpeed={70} deleteSpeed={45} delaySpeed={1400} />
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link to="/#projects">
                  View my work <ArrowRight />
                </Link>
              </Button>
              {profile?.resume?.url && (
                <Button asChild size="lg" variant="outline">
                  <a href={profile.resume.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> Resume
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
        )}
      </Container>
    </section>
  );
};
