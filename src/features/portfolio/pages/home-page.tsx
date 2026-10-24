import { useEffect } from "react";

import { EmptyState } from "@/shared/components/states";
import { env } from "@/shared/config/env";

import { useProfileQuery } from "../api";
import { AboutSection } from "../sections/about-section";
import { ContactSection } from "../sections/contact-section";
import {
  CodingSection,
  ProjectsSection,
  SkillsSection,
  TimelineSection,
  ToolsSection,
} from "../sections/content-sections";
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

  return (
    <article className="mx-auto mt-10 flex w-full max-w-[1050px] flex-col gap-20 px-5 sm:mt-14 lg:mt-24">
      <HeroSection profile={profile} loading={isLoading} />
      <TimelineSection />
      <AboutSection profile={profile} />
      <SkillsSection />
      <ProjectsSection />
      <ToolsSection />
      <CodingSection />
      <ContactSection />
    </article>
  );
};
