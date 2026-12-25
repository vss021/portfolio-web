import type { PublicProfile } from "../api";

/**
 * Titles and descriptions from the profile. Pure (no hooks, no `@/` imports):
 * build/link-preview.ts also runs this in Node.
 */

/** The main title under the name: first title, else the first part of the headline. */
export const roleOf = (profile: PublicProfile | undefined): string | undefined =>
  profile?.titles?.find(Boolean) ?? profile?.headline?.split(",")[0]?.trim() ?? undefined;

/** The short pitch under the name: the SEO description is written for exactly this. */
export const pitchOf = (profile: PublicProfile | undefined): string | undefined =>
  profile?.seo?.description?.trim() || undefined;

export const siteTitle = (profile: PublicProfile): string =>
  profile.seo?.title?.trim() || [profile.fullName, roleOf(profile)].filter(Boolean).join(" · ");

export const siteDescription = (profile: PublicProfile): string => {
  const role = roleOf(profile);
  return (
    pitchOf(profile) ??
    (role
      ? `${profile.fullName}, ${role}. Projects, experience and contact.`
      : `${profile.fullName}’s portfolio.`)
  );
};

/** One line of at most ~160 characters, cut at a word: what search results show. */
export const summarize = (text: string, max = 160): string => {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  return `${line.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};
