import { FileText, Github, Linkedin, Mail } from "lucide-react";
import { Link } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/misc";

import type { PublicProfile } from "../api";
import { useCurrentJob, useFacts } from "../lib/content";
import { portrait } from "../lib/images";
import { pitchOf, roleOf } from "../lib/site-meta";
import { initialsOf } from "../lib/site-profile";

/**
 * A round portrait. Square crop, centred on the face, then clipped to a
 * circle: a round cut-out upload lines up exactly, and an ordinary
 * rectangular photo is cropped the same way. Initials when there's no photo.
 */
const Portrait = ({ profile }: { profile: PublicProfile }) => {
  const url = profile.avatar?.url;
  return (
    <div className="aspect-square w-full rounded-full bg-muted p-1 ring-1 ring-border">
      {url ? (
        <img
          src={portrait(url, 320)}
          srcSet={`${portrait(url, 320)} 320w, ${portrait(url, 640)} 640w`}
          sizes="(min-width: 1024px) 280px, (min-width: 640px) 144px, 104px"
          alt={`Portrait of ${profile.fullName}`}
          width={320}
          height={320}
          // React 18 only passes the lowercase HTML attribute through.
          {...{ fetchpriority: "high" }}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="flex h-full w-full items-center justify-center rounded-full text-2xl font-semibold text-muted-foreground lg:text-6xl"
        >
          {initialsOf(profile.fullName)}
        </div>
      )}
    </div>
  );
};

/** The evidence, in the first screen: figures derived from the portfolio's own data. */
const ProofStrip = () => {
  const { facts, loading } = useFacts();
  // Holds the strip's height, so the sections below don't jump when the figures arrive.
  if (loading) {
    return (
      <div
        aria-hidden
        className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 border-t pt-8 sm:grid-cols-4 lg:mt-16"
      >
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[3.25rem] w-24" />
        ))}
      </div>
    );
  }
  if (!facts.length) return null;
  return (
    <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 border-t pt-8 sm:grid-cols-4 lg:mt-16">
      {facts.map(({ value, label }) => (
        <div key={label} className="flex flex-col gap-1">
          <dt className="order-last text-sm text-muted-foreground">{label}</dt>
          <dd className="text-[1.375rem] font-semibold leading-tight tabular-nums tracking-[-0.01em]">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
};

/** Where they work now: the first thing a recruiter looks for. Holds its line while loading. */
const CurrentJob = () => {
  const job = useCurrentJob();
  if (job === null) return null;
  return (
    <p className="mb-3 min-h-6 font-medium">{job && `Now at ${job.organization}, since ${job.since}`}</p>
  );
};

const linkClass =
  "inline-flex min-h-11 items-center gap-2 text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline";

export const HeroSection = ({
  profile,
  loading,
  error = false,
  onRetry,
}: {
  profile?: PublicProfile | undefined;
  loading: boolean;
  /** The profile couldn't be loaded (key missing, revoked or the network failed). */
  error?: boolean;
  onRetry?: () => void;
}) => {
  const role = roleOf(profile);
  const pitch = pitchOf(profile);
  const links = [
    { href: profile?.githubURL, label: "GitHub", Icon: Github },
    { href: profile?.linkedInURL, label: "LinkedIn", Icon: Linkedin },
    { href: profile?.contactEmail && `mailto:${profile.contactEmail}`, label: "Email", Icon: Mail },
  ].filter((l): l is { href: string; label: string; Icon: typeof Github } => Boolean(l.href));

  if (!loading && (error || !profile)) {
    return (
      <section aria-label="Introduction">
        <Container className="py-16 sm:py-24">
          <div role="alert" className="max-w-xl rounded-surface border p-6">
            <h1 className="text-xl font-semibold">This portfolio isn’t available right now</h1>
            <p className="mt-2 text-muted-foreground">
              It may be temporarily offline. Please try again in a moment.
            </p>
            {onRetry && (
              <Button variant="outline" className="mt-5" onClick={onRetry}>
                Try again
              </Button>
            )}
          </div>
        </Container>
      </section>
    );
  }

  // Fills the screen, so nothing visible moves when the introduction arrives.
  if (loading || !profile) {
    return (
      <section aria-label="Introduction" className="min-h-screen">
        <Container className="grid gap-10 pb-12 pt-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:pt-20">
          <div className="space-y-5" aria-busy="true" aria-label="Loading">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-16 w-4/5" />
            <Skeleton className="h-7 w-3/5" />
          </div>
          <Skeleton className="hidden aspect-square w-full rounded-full lg:block" />
        </Container>
      </section>
    );
  }

  return (
    <section aria-label="Introduction">
      <Container className="pb-12 pt-10 lg:pb-16 lg:pt-20">
        {/* Phones: the photo sits beside the name; desktop: beside the whole introduction. */}
        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-x-5 gap-y-6 [grid-template-areas:'title_photo''body_body'] sm:grid-cols-[minmax(0,1fr)_9rem] lg:grid-cols-[minmax(0,1fr)_280px] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:[grid-template-areas:'title_photo''body_photo']">
          <div className="self-end [grid-area:title] lg:self-auto">
            {role && (
              <p className="font-code text-[0.8125rem] uppercase tracking-[0.08em] text-muted-foreground">
                {role}
              </p>
            )}
            <h1 className="mt-3 text-[clamp(2.75rem,1.6rem+4vw,4.25rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
              {profile.fullName}
            </h1>
          </div>

          <div className="self-center [grid-area:photo]">
            <Portrait profile={profile} />
          </div>

          <div className="[grid-area:body]">
            <CurrentJob />
            {pitch && <p className="max-w-[60ch] text-lg leading-relaxed text-muted-foreground">{pitch}</p>}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button asChild size="lg">
                <Link to="/#projects">See my work</Link>
              </Button>
              {profile.resume?.url && (
                <Button asChild size="lg" variant="outline">
                  <a href={profile.resume.url} target="_blank" rel="noopener noreferrer">
                    <FileText aria-hidden /> View résumé
                  </a>
                </Button>
              )}
              {links.length > 0 && (
                <ul className="flex flex-wrap items-center gap-x-5 sm:ml-4">
                  {links.map(({ href, label, Icon }) => (
                    <li key={label}>
                      <a
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        className={linkClass}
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
            </div>
          </div>
        </div>

        <ProofStrip />
      </Container>
    </section>
  );
};
