import { useEffect } from "react";

import { env } from "@/shared/config/env";

import {
  type PublicProfile,
  useCodingPlatformsQuery,
  useProfileQuery,
  useProjectsQuery,
  useSkillsQuery,
  useTimelinesQuery,
  useToolsQuery,
} from "../api";
import { siteDescription, siteTitle, summarize } from "./site-meta";

/**
 * Everything on the public site comes from the owner's profile and content.
 * Nothing here is about a particular person: empty fields simply hide what
 * they would have filled.
 */

/** "Asha Rao" → "AR"; with max 3, "Vijay Singh Saud" → "VSS" (header monogram). */
export const initialsOf = (name: string | undefined, max = 2): string =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";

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

/** Page title and description: the page's own when given, else the profile's. */
export const useDocumentMeta = (
  profile: PublicProfile | undefined,
  page?: { title: string; description: string },
) => {
  const title = page?.title;
  const description = page?.description;
  useEffect(() => {
    if (!profile) return;
    document.title = title ? `${title} · ${profile.fullName}` : siteTitle(profile);
    setMeta("description", summarize(description || siteDescription(profile)));
  }, [profile, title, description]);
};

/**
 * Which sections have something to show, so navigation never links to an
 * empty section. While loading, a section counts as present (no flicker).
 */
export const useSiteSections = () => {
  const skip = { skip: !env.portfolioKey };
  const { data: profile } = useProfileQuery(undefined, skip);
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
    // Optional extra, so it counts only once it's known to be there.
    services: (profile?.services?.length ?? 0) > 0,
  };
};
