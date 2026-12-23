import type { PublicProfile } from "../api";
import { ProfileResponse } from "../components/profile-response";
import { SiteSection } from "../components/site-section";
import { CodingLinks, SkillsBlock } from "./content-sections";

/**
 * "How I work": the owner's own words beside the live API response this page
 * is built from, then the toolset. Coding-practice profiles are one line here;
 * their total is already in the hero's proof strip.
 */
export const AboutSection = ({
  profile,
  eyebrow,
}: {
  profile?: PublicProfile | undefined;
  eyebrow?: string;
}) => {
  const paragraphs = (profile?.aboutMe ?? "").split(/\n{2,}/).filter(Boolean);

  return (
    <SiteSection id="about" title="How I work" {...(eyebrow && { eyebrow })}>
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="max-w-[68ch] space-y-5 lg:col-span-7">
          {paragraphs.map((p, i) => (
            <p
              key={i}
              className={
                i === 0 ? "text-lg leading-[1.6] text-foreground" : "leading-[1.65] text-muted-foreground"
              }
            >
              {p}
            </p>
          ))}
          <CodingLinks />
        </div>
        {profile && (
          <aside aria-label="Profile summary" className="lg:col-span-5">
            <ProfileResponse profile={profile} />
          </aside>
        )}
      </div>
      <SkillsBlock />
    </SiteSection>
  );
};
