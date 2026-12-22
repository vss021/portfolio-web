import { useEffect } from "react";

import { EmptyState } from "@/shared/components/states";
import { env } from "@/shared/config/env";

import { useProfileQuery } from "../api";
import { AboutSection } from "../sections/about-section";
import { ContactSection } from "../sections/contact-section";
import { CodingSection, ProjectsSection, SkillsSection, TimelineSection } from "../sections/content-sections";
import { HeroSection } from "../sections/hero-section";

/** "/": the tenant's public portfolio, identified by VITE_PUBLIC_PORTFOLIO_KEY. */
export const HomePage = () => {
  const { data: profile, isLoading } = useProfileQuery(undefined, { skip: !env.portfolioKey });

  useEffect(() => {
    if (profile?.fullName) document.title = `${profile.fullName} · Portfolio`;
  }, [profile?.fullName]);

  if (!env.portfolioKey) {
    return (
      <EmptyState
        className="m-8"
        title="Portfolio key not configured"
        description="Set VITE_PUBLIC_PORTFOLIO_KEY in frontend/.env (see .env.example) and restart the dev server."
      />
    );
  }

  // Sections own their spacing and width; a single top rule separates them. Tools render inside Skills.
  return (
    <>
      <HeroSection profile={profile} loading={isLoading} />
      <AboutSection profile={profile} />
      <TimelineSection />
      <ProjectsSection />
      <SkillsSection />
      <CodingSection />
      <ContactSection profile={profile} />
    </>
  );
};
