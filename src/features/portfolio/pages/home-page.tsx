import { EmptyState } from "@/shared/components/states";
import { env } from "@/shared/config/env";

import { useProfileQuery } from "../api";
import { useDocumentMeta, useSiteSections } from "../lib/site-profile";
import { AboutSection } from "../sections/about-section";
import { ContactSection } from "../sections/contact-section";
import { ProjectsSection, TimelineSection } from "../sections/content-sections";
import { HeroSection } from "../sections/hero-section";

/** "01 / Work": numbered from what's actually on the page, so the sequence never skips. */
const eyebrows = (names: string[]) =>
  Object.fromEntries(names.map((name, i) => [name, `${String(i + 1).padStart(2, "0")} / ${name}`]));

/**
 * "/": the tenant's public portfolio, identified by VITE_PUBLIC_PORTFOLIO_KEY.
 * Order follows what a recruiter checks: who → what I've built → where →
 * how I work → contact.
 */
export const HomePage = () => {
  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useProfileQuery(undefined, { skip: !env.portfolioKey });
  const sections = useSiteSections();
  useDocumentMeta(profile);

  if (!env.portfolioKey) {
    return (
      <EmptyState
        className="m-8"
        title="Portfolio key not configured"
        description="Set VITE_PUBLIC_PORTFOLIO_KEY in frontend/.env (see .env.example) and restart the dev server."
      />
    );
  }

  // Without a profile there is no portfolio to show: one clear message instead of empty sections.
  if (!isLoading && (isError || !profile)) {
    return <HeroSection profile={undefined} loading={false} error onRetry={() => void refetch()} />;
  }

  const n = eyebrows(
    [sections.projects && "Work", sections.experience && "Experience", "About", "Contact"].filter(
      (s): s is string => Boolean(s),
    ),
  );

  return (
    <>
      <HeroSection profile={profile} loading={isLoading} />
      {/* After the hero, so they aren't pushed down as it loads. Their data is already being fetched (useSiteSections). */}
      {profile && (
        <>
          {sections.projects && <ProjectsSection eyebrow={n.Work} />}
          {sections.experience && <TimelineSection eyebrow={n.Experience} />}
          <AboutSection profile={profile} eyebrow={n.About} />
          <ContactSection profile={profile} eyebrow={n.Contact} />
        </>
      )}
    </>
  );
};
