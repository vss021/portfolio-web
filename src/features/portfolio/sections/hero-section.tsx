import { ExternalLink, Facebook, Github, Instagram, Linkedin, Twitter } from "lucide-react";
import { Typewriter } from "react-simple-typewriter";

import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/misc";

import type { PublicProfile } from "../api";
import { personal } from "../config/personal";

const SOCIALS = [
  { key: "instagramURL", label: "Instagram", Icon: Instagram, className: "text-pink-500" },
  { key: "facebookURL", label: "Facebook", Icon: Facebook, className: "text-blue-700" },
  { key: "linkedInURL", label: "LinkedIn", Icon: Linkedin, className: "text-sky-500" },
  { key: "twitterURL", label: "Twitter", Icon: Twitter, className: "text-sky-600" },
] as const;

export const HeroSection = ({
  profile,
  loading,
}: {
  profile?: PublicProfile | undefined;
  loading: boolean;
}) => {
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const words = profile?.headline
    ? [profile.headline, ...personal.typewriterWords]
    : [...personal.typewriterWords];
  const socials = SOCIALS.filter((s) => profile?.[s.key]);

  return (
    <section aria-label="Introduction" className="w-full overflow-x-hidden">
      <div className="mb-2 flex items-center gap-2 text-sm">
        <span className="h-2 w-2 rounded-full bg-green-400" />
        Available for work
      </div>
      <h1 className="mb-4 text-[1.3rem] tracking-[2px] sm:text-[1.75rem] md:text-[2.2rem] lg:text-[2.8rem]">
        Hey, I&apos;m {profile?.fullName ?? "…"}
      </h1>
      <p className="text-tubeLight-effect text-[1rem] uppercase tracking-[5px] sm:text-[1.5rem] md:text-[2rem] lg:text-[2.4rem]">
        <Typewriter words={words} loop={0} cursor typeSpeed={70} deleteSpeed={50} delaySpeed={1200} />
      </p>

      {socials.length > 0 && (
        <div className="mt-6 flex w-fit items-center gap-5 rounded-[20px] bg-slate-50 px-5 py-2 md:mt-8">
          {socials.map(({ key, label, Icon, className }) => (
            <a key={key} href={profile?.[key]} target="_blank" rel="noopener noreferrer" aria-label={label}>
              <Icon className={`h-7 w-7 ${className}`} />
            </a>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3 md:mt-8">
        {profile?.githubURL && (
          <Button asChild className="rounded-full">
            <a href={profile.githubURL} target="_blank" rel="noopener noreferrer">
              <Github /> GitHub
            </a>
          </Button>
        )}
        {profile?.resume?.url && (
          <Button asChild className="rounded-full">
            <a href={profile.resume.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink /> Resume
            </a>
          </Button>
        )}
      </div>

      <hr className="my-8 md:my-10" />
    </section>
  );
};
