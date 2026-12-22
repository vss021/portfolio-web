import { baseApi, cleanParams, unwrap, unwrapPage } from "@/shared/api/base-api";
import type { ContentStatus, ListParams, MediaFile, Paginated } from "@/shared/types/api";

// ── Types (dashboard projections: include drafts and timestamps) ────────────

interface ContentBase {
  _id: string;
  status: ContentStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface Project extends ContentBase {
  title: string;
  slug: string;
  description: string;
  gitRepoLink: string;
  projectLink?: string;
  technologies: string;
  stack: string;
  deployed: "Yes" | "No";
  projectBanner: MediaFile;
  /** Extra images besides the banner (max MAX_GALLERY_IMAGES). */
  gallery?: GalleryImage[];
}

export interface GalleryImage {
  _id: string;
  url: string;
}

/** Mirrors the backend limit (projects/project.model.ts). */
export const MAX_GALLERY_IMAGES = 12;

export interface Skill extends ContentBase {
  title: string;
  proficiency: number;
  svg: MediaFile;
}

export type TimelineKind = "experience" | "education";

export interface Timeline extends ContentBase {
  /** Missing on entries created before kinds existed (treated as experience). */
  kind?: TimelineKind;
  /** Role or degree. */
  title: string;
  /** Company or institution. */
  organization?: string;
  organizationUrl?: string;
  description: string;
  timeline: { from: string; to?: string };
}

export interface Tool extends ContentBase {
  name: string;
  svg: MediaFile;
}

export interface CodingPlatform extends ContentBase {
  name: string;
  profileUrl: string;
  /** e.g. "700+ problems solved". */
  highlight?: string;
  description?: string;
  icon: MediaFile;
}

export interface Message {
  _id: string;
  senderName: string;
  senderEmail?: string;
  subject: string;
  message: string;
  isRead?: boolean;
  createdAt: string;
}

export interface Profile {
  _id: string;
  fullName: string;
  headline?: string;
  titles?: string[];
  aboutMe?: string;
  contactEmail?: string;
  phone?: string;
  showContactDetails: boolean;
  avatar?: MediaFile;
  resume?: MediaFile;
  portfolioURL?: string;
  githubURL?: string;
  instagramURL?: string;
  twitterURL?: string;
  linkedInURL?: string;
  facebookURL?: string;
  seo?: { title?: string; description?: string };
}

export interface TenantKeyMeta {
  keyId: string;
  status: "active" | "rotated" | "revoked";
  createdAt: string;
  lastUsedAt?: string;
  expiresAt?: string;
}

/** JSON for plain edits, multipart when a file is attached. */
export type ContentBody = FormData | Record<string, unknown>;

interface UpdateArgs {
  id: string;
  body: ContentBody;
}

const LIST_DEFAULTS = { limit: 100 };

// ── Endpoints ───────────────────────────────────────────────────────────────

export const workspaceApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Workspace
    workspaceTenant: build.query<{ name: string; slug: string; status: string }, void>({
      query: () => "/client/tenant",
      transformResponse: unwrap,
      providesTags: ["Tenant"],
    }),
    tenantKeys: build.query<TenantKeyMeta[], void>({
      query: () => "/client/tenant-key",
      transformResponse: unwrap<TenantKeyMeta[]>,
      providesTags: ["Tenant"],
    }),

    // Profile
    profile: build.query<Profile, void>({
      query: () => "/client/portfolio/profile",
      transformResponse: unwrap<Profile>,
      providesTags: ["Profile"],
    }),
    updateProfile: build.mutation<Profile, FormData>({
      query: (body) => ({ url: "/client/portfolio/profile", method: "PATCH", body }),
      transformResponse: unwrap<Profile>,
      invalidatesTags: ["Profile", "Session"],
    }),

    // Projects
    projects: build.query<Paginated<Project>, ListParams | void>({
      query: (params) => ({ url: "/client/projects", params: cleanParams({ ...LIST_DEFAULTS, ...params }) }),
      transformResponse: unwrapPage<Project>,
      providesTags: ["Project"],
    }),
    project: build.query<Project, string>({
      query: (id) => `/client/projects/${id}`,
      transformResponse: unwrap<Project>,
      providesTags: (_r, _e, id) => [{ type: "Project", id }],
    }),
    createProject: build.mutation<Project, ContentBody>({
      query: (body) => ({ url: "/client/projects", method: "POST", body }),
      transformResponse: unwrap<Project>,
      invalidatesTags: ["Project"],
    }),
    updateProject: build.mutation<Project, UpdateArgs>({
      query: ({ id, body }) => ({ url: `/client/projects/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<Project>,
      invalidatesTags: ["Project"],
    }),
    /** One request for any number of images (multipart field "images"); all-or-nothing. */
    addProjectImages: build.mutation<Project, { id: string; files: File[] }>({
      query: ({ id, files }) => {
        const body = new FormData();
        for (const file of files) body.append("images", file);
        return { url: `/client/projects/${id}/images`, method: "POST", body };
      },
      transformResponse: unwrap<Project>,
      invalidatesTags: ["Project"],
    }),
    removeProjectImage: build.mutation<Project, { id: string; imageId: string }>({
      query: ({ id, imageId }) => ({ url: `/client/projects/${id}/images/${imageId}`, method: "DELETE" }),
      transformResponse: unwrap<Project>,
      invalidatesTags: ["Project"],
    }),
    deleteProject: build.mutation<void, string>({
      query: (id) => ({ url: `/client/projects/${id}`, method: "DELETE" }),
      invalidatesTags: ["Project"],
    }),

    // Skills
    skills: build.query<Paginated<Skill>, ListParams | void>({
      query: (params) => ({ url: "/client/skills", params: cleanParams({ ...LIST_DEFAULTS, ...params }) }),
      transformResponse: unwrapPage<Skill>,
      providesTags: ["Skill"],
    }),
    createSkill: build.mutation<Skill, ContentBody>({
      query: (body) => ({ url: "/client/skills", method: "POST", body }),
      transformResponse: unwrap<Skill>,
      invalidatesTags: ["Skill"],
    }),
    updateSkill: build.mutation<Skill, UpdateArgs>({
      query: ({ id, body }) => ({ url: `/client/skills/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<Skill>,
      invalidatesTags: ["Skill"],
    }),
    deleteSkill: build.mutation<void, string>({
      query: (id) => ({ url: `/client/skills/${id}`, method: "DELETE" }),
      invalidatesTags: ["Skill"],
    }),

    // Timelines
    timelines: build.query<Paginated<Timeline>, ListParams | void>({
      query: (params) => ({ url: "/client/timelines", params: cleanParams({ ...LIST_DEFAULTS, ...params }) }),
      transformResponse: unwrapPage<Timeline>,
      providesTags: ["Timeline"],
    }),
    createTimeline: build.mutation<Timeline, ContentBody>({
      query: (body) => ({ url: "/client/timelines", method: "POST", body }),
      transformResponse: unwrap<Timeline>,
      invalidatesTags: ["Timeline"],
    }),
    updateTimeline: build.mutation<Timeline, UpdateArgs>({
      query: ({ id, body }) => ({ url: `/client/timelines/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<Timeline>,
      invalidatesTags: ["Timeline"],
    }),
    deleteTimeline: build.mutation<void, string>({
      query: (id) => ({ url: `/client/timelines/${id}`, method: "DELETE" }),
      invalidatesTags: ["Timeline"],
    }),

    // Software applications / tools
    tools: build.query<Paginated<Tool>, ListParams | void>({
      query: (params) => ({
        url: "/client/software-applications",
        params: cleanParams({ ...LIST_DEFAULTS, ...params }),
      }),
      transformResponse: unwrapPage<Tool>,
      providesTags: ["SoftwareApplication"],
    }),
    createTool: build.mutation<Tool, ContentBody>({
      query: (body) => ({ url: "/client/software-applications", method: "POST", body }),
      transformResponse: unwrap<Tool>,
      invalidatesTags: ["SoftwareApplication"],
    }),
    updateTool: build.mutation<Tool, UpdateArgs>({
      query: ({ id, body }) => ({ url: `/client/software-applications/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<Tool>,
      invalidatesTags: ["SoftwareApplication"],
    }),
    deleteTool: build.mutation<void, string>({
      query: (id) => ({ url: `/client/software-applications/${id}`, method: "DELETE" }),
      invalidatesTags: ["SoftwareApplication"],
    }),

    // Coding platforms
    codingPlatforms: build.query<Paginated<CodingPlatform>, ListParams | void>({
      query: (params) => ({
        url: "/client/coding-platforms",
        params: cleanParams({ ...LIST_DEFAULTS, ...params }),
      }),
      transformResponse: unwrapPage<CodingPlatform>,
      providesTags: ["CodingPlatform"],
    }),
    createCodingPlatform: build.mutation<CodingPlatform, ContentBody>({
      query: (body) => ({ url: "/client/coding-platforms", method: "POST", body }),
      transformResponse: unwrap<CodingPlatform>,
      invalidatesTags: ["CodingPlatform"],
    }),
    updateCodingPlatform: build.mutation<CodingPlatform, UpdateArgs>({
      query: ({ id, body }) => ({ url: `/client/coding-platforms/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<CodingPlatform>,
      invalidatesTags: ["CodingPlatform"],
    }),
    deleteCodingPlatform: build.mutation<void, string>({
      query: (id) => ({ url: `/client/coding-platforms/${id}`, method: "DELETE" }),
      invalidatesTags: ["CodingPlatform"],
    }),

    // Messages
    messages: build.query<Paginated<Message>, ListParams & { isRead?: boolean }>({
      query: (params) => ({ url: "/client/messages", params: cleanParams({ limit: 20, ...params }) }),
      transformResponse: unwrapPage<Message>,
      providesTags: ["Message"],
    }),
    markMessageRead: build.mutation<Message, { id: string; isRead: boolean }>({
      query: ({ id, isRead }) => ({ url: `/client/messages/${id}/read`, method: "PATCH", body: { isRead } }),
      transformResponse: unwrap<Message>,
      invalidatesTags: ["Message"],
    }),
    deleteMessage: build.mutation<void, string>({
      query: (id) => ({ url: `/client/messages/${id}`, method: "DELETE" }),
      invalidatesTags: ["Message"],
    }),
  }),
});

export const {
  useWorkspaceTenantQuery,
  useTenantKeysQuery,
  useProfileQuery,
  useUpdateProfileMutation,
  useProjectsQuery,
  useProjectQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useAddProjectImagesMutation,
  useRemoveProjectImageMutation,
  useDeleteProjectMutation,
  useSkillsQuery,
  useCreateSkillMutation,
  useUpdateSkillMutation,
  useDeleteSkillMutation,
  useTimelinesQuery,
  useCreateTimelineMutation,
  useUpdateTimelineMutation,
  useDeleteTimelineMutation,
  useToolsQuery,
  useCreateToolMutation,
  useUpdateToolMutation,
  useDeleteToolMutation,
  useCodingPlatformsQuery,
  useCreateCodingPlatformMutation,
  useUpdateCodingPlatformMutation,
  useDeleteCodingPlatformMutation,
  useMessagesQuery,
  useMarkMessageReadMutation,
  useDeleteMessageMutation,
} = workspaceApi;
