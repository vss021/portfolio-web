import { publicApi, unwrap, unwrapPage } from "@/shared/api/base-api";
import type { ApiSuccess, MediaFile, Paginated } from "@/shared/types/api";

/** Published, allowlisted shapes returned by /public/portfolio (no tenant ids, no drafts). */
export interface PublicProfile {
  fullName: string;
  headline?: string;
  titles?: string[];
  aboutMe?: string;
  /** What the owner offers clients, in display order. Missing until they add one. */
  services?: { title: string; description?: string }[];
  avatar?: MediaFile;
  resume?: MediaFile;
  portfolioURL?: string;
  githubURL?: string;
  instagramURL?: string;
  twitterURL?: string;
  linkedInURL?: string;
  facebookURL?: string;
  contactEmail?: string;
  phone?: string;
  seo?: { title?: string; description?: string };
  /** False when the owner turned the contact form off (the API then refuses messages). */
  contactFormEnabled?: boolean;
}

export interface PublicProject {
  _id: string;
  title: string;
  slug: string;
  description: string;
  gitRepoLink: string;
  projectLink?: string;
  technologies: string;
  stack: string;
  deployed: "Yes" | "No";
  /** The cover. */
  projectBanner?: MediaFile;
  /** More banner images shown after the cover. */
  banners?: { url: string }[];
  gallery?: { url: string }[];
}

export interface PublicSkill {
  _id: string;
  title: string;
  proficiency: number;
  svg?: MediaFile;
}

export interface PublicTimeline {
  _id: string;
  kind?: "experience" | "education";
  title: string;
  organization?: string;
  organizationUrl?: string;
  description: string;
  timeline: { from: string; to?: string };
}

export interface PublicTool {
  _id: string;
  name: string;
  svg?: MediaFile;
}

export interface PublicCodingPlatform {
  _id: string;
  name: string;
  profileUrl: string;
  highlight?: string;
  description?: string;
  icon?: MediaFile;
}

export interface ContactInput {
  senderName: string;
  senderEmail?: string;
  subject: string;
  message: string;
  /** Honeypot: hidden from people, so always empty unless a bot fills it. */
  website: string;
}

const list = { limit: 100 };

export const portfolioApi = publicApi.injectEndpoints({
  endpoints: (build) => ({
    profile: build.query<PublicProfile, void>({
      query: () => "/portfolio/profile",
      transformResponse: unwrap<PublicProfile>,
    }),
    projects: build.query<Paginated<PublicProject>, void>({
      query: () => ({ url: "/portfolio/projects", params: list }),
      transformResponse: unwrapPage<PublicProject>,
    }),
    project: build.query<PublicProject, string>({
      query: (slug) => `/portfolio/projects/${encodeURIComponent(slug)}`,
      transformResponse: unwrap<PublicProject>,
    }),
    skills: build.query<Paginated<PublicSkill>, void>({
      query: () => ({ url: "/portfolio/skills", params: list }),
      transformResponse: unwrapPage<PublicSkill>,
    }),
    timelines: build.query<Paginated<PublicTimeline>, void>({
      query: () => ({ url: "/portfolio/timelines", params: list }),
      transformResponse: unwrapPage<PublicTimeline>,
    }),
    tools: build.query<Paginated<PublicTool>, void>({
      query: () => ({ url: "/portfolio/software-applications", params: list }),
      transformResponse: unwrapPage<PublicTool>,
    }),
    codingPlatforms: build.query<Paginated<PublicCodingPlatform>, void>({
      query: () => ({ url: "/portfolio/coding-platforms", params: list }),
      transformResponse: unwrapPage<PublicCodingPlatform>,
    }),
    sendMessage: build.mutation<ApiSuccess<unknown>, ContactInput>({
      query: (body) => ({ url: "/contact-messages", method: "POST", body }),
    }),
  }),
});

export const {
  useProfileQuery,
  useProjectsQuery,
  useProjectQuery,
  useSkillsQuery,
  useTimelinesQuery,
  useToolsQuery,
  useCodingPlatformsQuery,
  useSendMessageMutation,
} = portfolioApi;
