import { useEffect } from "react";

import { env } from "@/shared/config/env";

import {
  type PublicProfile,
  useCodingPlatformsQuery,
  useProjectsQuery,
  useSkillsQuery,
  useTimelinesQuery,
  useToolsQuery,
} from "../api";

/**
 * Everything on the public site comes from the owner's profile and content.
 * Nothing here is about a particular person: empty fields simply hide what
 * they would have filled.
 */

/** The main title under the name: first title, else the first part of the headline. */
export const roleOf = (profile: PublicProfile | undefined): string | undefined =>
  profile?.titles?.find(Boolean) ?? profile?.headline?.split(",")[0]?.trim() ?? undefined;

/** "Asha Rao" → "AR"; with max 3, "Vijay Singh Saud" → "VSS" (header monogram). */
export const initialsOf = (name: string | undefined, max = 2): string =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";

/** The short pitch under the name: the SEO description is written for exactly this. */
export const pitchOf = (profile: PublicProfile | undefined): string | undefined =>
  profile?.seo?.description?.trim() || undefined;

/** Contact form shown unless the owner turned it off (older APIs don't send the flag). */
export const contactFormEnabled = (profile: PublicProfile | undefined): boolean =>
  profile?.contactFormEnabled !== false;

const setMeta = (name: string, content: string) => {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.name = name;
    document.head.appendChild(tag);
  }
  tag.content = content;
};

/** Page title and description from the profile's SEO fields, falling back to name and role. */
export const useDocumentMeta = (profile: PublicProfile | undefined, pageTitle?: string) => {
  useEffect(() => {
    if (!profile) return;
    const role = roleOf(profile);
    const siteTitle = profile.seo?.title?.trim() || [profile.fullName, role].filter(Boolean).join(" · ");
    document.title = pageTitle ? `${pageTitle} · ${profile.fullName}` : siteTitle;
    const description =
      pitchOf(profile) ??
      (role
        ? `${profile.fullName}, ${role}. Projects, experience and contact.`
        : `${profile.fullName}'s portfolio.`);
    setMeta("description", description);
  }, [profile, pageTitle]);
};

/**
 * Which sections have something to show, so navigation never links to an
 * empty section. While loading, a section counts as present (no flicker).
 */
export const useSiteSections = () => {
  const skip = { skip: !env.portfolioKey };
  const timelines = useTimelinesQuery(undefined, skip);
  const projects = useProjectsQuery(undefined, skip);
  const skills = useSkillsQuery(undefined, skip);
  const tools = useToolsQuery(undefined, skip);
  const platforms = useCodingPlatformsQuery(undefined, skip);
  const has = (q: { isLoading: boolean; isError: boolean; data?: { items: unknown[] } }) =>
    q.isLoading || q.isError || (q.data?.items.length ?? 0) > 0;

  return {
    about: true,
    experience: has(timelines),
    projects: has(projects),
    skills: has(skills) || has(tools),
    coding: has(platforms),
  };
};
