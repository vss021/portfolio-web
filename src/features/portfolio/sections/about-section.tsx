import { Section } from "@/shared/components/layout";

import type { PublicProfile } from "../api";
import { personal } from "../config/personal";

export const AboutSection = ({ profile }: { profile?: PublicProfile | undefined }) => {
  const paragraphs = (profile?.aboutMe ?? "").split(/\n{2,}/).filter(Boolean);

  return (
    <Section id="about" eyebrow="About" title="A little about me">
      <div className="grid items-center gap-10 md:grid-cols-[minmax(0,320px)_1fr] lg:gap-16">
        <div className="mx-auto w-full max-w-xs overflow-hidden rounded-2xl border bg-muted md:max-w-none">
          <img
            src={profile?.avatar?.url ?? personal.fallbackPortrait}
            alt={profile?.fullName ?? "Portrait"}
            className="aspect-[4/5] w-full object-cover"
          />
        </div>
        <div className="space-y-4 text-lg leading-relaxed text-muted-foreground">
          {paragraphs.length > 0 ? (
            paragraphs.map((p, i) => <p key={i}>{p}</p>)
          ) : (
            <p>The about section will appear here once it is filled in from the dashboard.</p>
          )}
        </div>
      </div>
    </Section>
  );
};
