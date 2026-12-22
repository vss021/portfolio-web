import { ArrowRight, Briefcase, Code2, ExternalLink, FolderGit2, Quote, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import {
  type PublicProfile,
  useCodingPlatformsQuery,
  useProjectsQuery,
  useSkillsQuery,
  useTimelinesQuery,
} from "../api";

const HEADING = "Let me introduce myself";
const TYPE_MS = 55;

/**
 * Types the heading once the section scrolls into view, then reveals the
 * "about me" text as a quote. Reduced-motion users get everything at once.
 */
const useIntroAnimation = () => {
  const ref = useRef<HTMLElement>(null);
  const [typed, setTyped] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(HEADING.length);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    const timer = window.setInterval(() => {
      setTyped((n) => {
        if (n >= HEADING.length) window.clearInterval(timer);
        return Math.min(n + 1, HEADING.length);
      });
    }, TYPE_MS);
    return () => window.clearInterval(timer);
  }, [started]);

  return { ref, typed, started, done: typed >= HEADING.length };
};

const COUNT_MS = 1600;

/** Counts from 0 up to `to` (ease-out) once `start` turns true; instant for reduced motion. */
const CountUp = ({ to, start }: { to: number; start: boolean }) => {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(to);
      return;
    }
    let frame = 0;
    const begin = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - begin) / COUNT_MS, 1);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, start]);

  return <>{value}</>;
};

/** Recruiter-facing numbers, derived only from real portfolio data; empty ones are hidden. */
const useQuickFacts = () => {
  const { data: timelines } = useTimelinesQuery();
  const { data: projects } = useProjectsQuery();
  const { data: skills } = useSkillsQuery();
  const { data: platforms } = useCodingPlatformsQuery();

  const startYears = (timelines?.items ?? [])
    .filter((t) => (t.kind ?? "experience") === "experience")
    .map((t) => Number(/\d{4}/.exec(t.timeline.from)?.[0]))
    .filter((y) => y > 1900);
  const years = startYears.length ? new Date().getFullYear() - Math.min(...startYears) : 0;
  const solved = (platforms?.items ?? []).reduce(
    // "700+ problems solved" → 700; platforms without a number add nothing.
    (sum, p) => sum + (Number(/\d+/.exec(p.highlight ?? "")?.[0]) || 0),
    0,
  );

  return [
    { icon: Briefcase, value: years, label: "Years of experience" },
    { icon: FolderGit2, value: projects?.items.length ?? 0, label: "Projects built" },
    { icon: Code2, value: solved, label: "Problems solved" },
    { icon: Sparkles, value: skills?.items.length ?? 0, label: "Core skills" },
  ].filter((f) => f.value > 0);
};

export const AboutSection = ({ profile }: { profile?: PublicProfile | undefined }) => {
  const paragraphs = (profile?.aboutMe ?? "").split(/\n{2,}/).filter(Boolean);
  const { ref, typed, started, done } = useIntroAnimation();
  const facts = useQuickFacts();
  // Reveal the content as soon as the section is in view; don't make readers wait for the typing.
  const reveal = cn(
    "transition-all duration-700 ease-out",
    started || done ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
  );

  return (
    <section ref={ref} id="about" aria-labelledby="about-title" className="scroll-mt-20 py-16 sm:py-20">
      <Container>
        {/* Same heading layout as the other sections, with the title typed in */}
        <header className="mb-10 max-w-2xl space-y-2">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">About</p>
          <h2
            id="about-title"
            aria-label={HEADING}
            className="min-h-[1.25em] text-3xl font-bold tracking-tight sm:text-4xl"
          >
            <span aria-hidden>{HEADING.slice(0, typed)}</span>
            <span
              aria-hidden
              className={cn(
                "ml-1 inline-block h-[0.9em] w-[3px] translate-y-[0.1em] bg-primary align-baseline",
                done && "animate-pulse",
              )}
            />
          </h2>
        </header>

        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10">
          <figure
            className={cn(
              "relative rounded-3xl border bg-card/60 px-6 py-10 shadow-xl shadow-primary/5 sm:px-10",
              reveal,
            )}
          >
            <Quote
              aria-hidden
              className="absolute -top-5 left-6 h-10 w-10 rotate-180 rounded-full bg-primary p-2.5 text-primary-foreground shadow-lg sm:left-10"
            />
            <blockquote className="space-y-5 text-lg leading-relaxed text-foreground/85">
              {paragraphs.length > 0 ? (
                paragraphs.map((p, i) => <p key={i}>{p}</p>)
              ) : (
                <p>The about section will appear here once it is filled in from the dashboard.</p>
              )}
            </blockquote>
            <Quote
              aria-hidden
              className="absolute -bottom-5 right-6 h-10 w-10 rounded-full bg-primary p-2.5 text-primary-foreground shadow-lg sm:right-10"
            />
          </figure>

          <aside aria-label="At a glance" className={cn("space-y-4 delay-200", reveal)}>
            {facts.length > 0 && (
              <dl className="grid grid-cols-2 gap-4">
                {facts.map(({ icon: Icon, value, label }) => (
                  <div key={label} className="flex flex-col rounded-2xl border bg-card/60 p-5">
                    <Icon aria-hidden className="mb-3 h-5 w-5 text-primary" />
                    {/* dt must come first in markup; order-last puts the label under the number */}
                    <dt className="order-last mt-1 text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-3xl font-bold tabular-nums tracking-tight">
                      <CountUp to={value} start={done} />+
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="flex flex-wrap gap-3">
              {profile?.resume?.url && (
                <Button asChild className="flex-1">
                  <a href={profile.resume.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> View resume
                  </a>
                </Button>
              )}
              <Button asChild variant="outline" className="flex-1">
                <Link to="/#contact">
                  Let&apos;s talk <ArrowRight />
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      </Container>
    </section>
  );
};
