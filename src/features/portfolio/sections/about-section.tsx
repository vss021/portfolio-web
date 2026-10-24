import type { PublicProfile } from "../api";
import { personal } from "../config/personal";
import { SectionTitle } from "./section-title";

export const AboutSection = ({ profile }: { profile?: PublicProfile | undefined }) => {
  const paragraphs = (profile?.aboutMe ?? "").split(/\n{2,}/).filter(Boolean);

  return (
    <section id="about" aria-label="About me" className="w-full overflow-x-hidden">
      <SectionTitle subtitle="Allow me to introduce myself.">ABOUT ME</SectionTitle>
      <div className="grid items-center gap-14 px-4 sm:px-8 md:grid-cols-2">
        <div className="flex justify-center">
          <img
            src={profile?.avatar?.url ?? personal.fallbackPortrait}
            alt={profile?.fullName ?? "Portrait"}
            className="h-[240px] object-cover p-2 shadow-lg sm:h-[340px] lg:h-[450px]"
          />
        </div>
        <div className="flex flex-col gap-5 text-xl tracking-[1px]">
          {paragraphs.length > 0 ? (
            paragraphs.map((p, i) => <p key={i}>{p}</p>)
          ) : (
            <p className="text-muted-foreground">The about section will appear here once it is filled in.</p>
          )}
        </div>
      </div>
    </section>
  );
};
