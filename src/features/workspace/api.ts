import type { FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";

import { baseApi, cleanParams, unwrap, unwrapPage } from "@/shared/api/base-api";
import type { ApiSuccess, ContentStatus, ListParams, MediaFile, Paginated } from "@/shared/types/api";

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
  /** The cover: first banner slide, and the image used on cards and lists. */
  projectBanner: MediaFile;
  /** More banner images after the cover (max MAX_BANNER_IMAGES). */
  banners?: GalleryImage[];
  /** Extra images besides the banner (max MAX_GALLERY_IMAGES). */
  gallery?: GalleryImage[];
}

export interface GalleryImage {
  _id: string;
  url: string;
}

/** Mirrors the backend limits (projects/project.model.ts). */
export const MAX_GALLERY_IMAGES = 12;
export const MAX_BANNER_IMAGES = 5;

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
  services?: { title: string; description?: string }[];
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
  /** Browser origins allowed to use the key; empty means any origin. */
  allowedOrigins: string[];
  createdAt: string;
  lastUsedAt?: string;
  rotatedAt?: string;
  /** Rotated keys: when the 24-hour grace window ends. */
  expiresAt?: string;
  revokedAt?: string;
}

export type WorkspaceStatus = "provisioning" | "active" | "suspended" | "offboarding" | "archived";

export interface WorkspaceTenant {
  _id: string;
  name: string;
  slug: string;
  status: WorkspaceStatus;
  publicAccessEnabled: boolean;
  settings?: { contactFormEnabled?: boolean };
}

/** One entry of the workspace's own activity history (GET /client/audit-events). */
export interface ActivityEvent {
  id: string;
  action: string;
  actorType: "user" | "system" | "api_key";
  actor: { id: string; name: string; email: string } | null;
  targetType?: string;
  targetId?: string;
  outcome: "success" | "failure";
  reason?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ActivityParams {
  page?: number;
  limit?: number;
  action?: string;
  /** ISO date-time. */
  from?: string;
  /** ISO date-time. */
  to?: string;
}

/** Content types the client can put in order (PUT /client/{resource}/order). */
export type ReorderResource =
  "projects" | "skills" | "timelines" | "software-applications" | "coding-platforms";

const REORDER_TAG = {
  projects: "Project",
  skills: "Skill",
  timelines: "Timeline",
  "software-applications": "SoftwareApplication",
  "coding-platforms": "CodingPlatform",
} as const satisfies Record<ReorderResource, string>;

/** JSON for plain edits, multipart when a file is attached. */
export type ContentBody = FormData | Record<string, unknown>;

interface UpdateArgs {
  id: string;
  body: ContentBody;
}

const LIST_DEFAULTS = { limit: 100 };

/**
 * Content lists are small, but cutting them off at one page (100) silently
 * hides items from the editor and breaks reordering. These lists page through
 * everything, up to MAX_LIST_PAGES; `meta.total` still reports the true count,
 * so a page can say when something was left out.
 */
const MAX_LIST_PAGES = 10;

type BaseQuery = (
  arg: FetchArgs,
) =>
  | PromiseLike<{ data?: unknown; error?: FetchBaseQueryError }>
  | { data?: unknown; error?: FetchBaseQueryError };

const listAll =
  <T>(url: string) =>
  async (
    params: ListParams | void,
    _api: unknown,
    _extra: unknown,
    baseQuery: BaseQuery,
  ): Promise<{ data: Paginated<T> } | { error: FetchBaseQueryError }> => {
    const items: T[] = [];
    let total = 0;
    for (let page = 1; page <= MAX_LIST_PAGES; page++) {
      const res = await baseQuery({ url, params: cleanParams({ ...LIST_DEFAULTS, ...params, page }) });
      if (res.error) return { error: res.error };
      const chunk = unwrapPage<T>(res.data as ApiSuccess<T[]>);
      items.push(...chunk.items);
      total = chunk.meta.total;
      if (!chunk.meta.hasNextPage) break;
    }
    return {
      data: {
        items,
        meta: { page: 1, limit: items.length, total, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      },
    };
  };

// ── Endpoints ───────────────────────────────────────────────────────────────

export const workspaceApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Workspace
    workspaceTenant: build.query<WorkspaceTenant, void>({
      query: () => "/client/tenant",
      transformResponse: unwrap<WorkspaceTenant>,
      providesTags: ["Tenant"],
    }),
    updateTenantSettings: build.mutation<WorkspaceTenant, { contactFormEnabled: boolean }>({
      query: (body) => ({ url: "/client/tenant/settings", method: "PATCH", body }),
      transformResponse: unwrap<WorkspaceTenant>,
      invalidatesTags: ["Tenant"],
    }),

    // Activity: the workspace's own audit history.
    activity: build.query<Paginated<ActivityEvent>, ActivityParams>({
      query: (params) => ({ url: "/client/audit-events", params: cleanParams({ limit: 25, ...params }) }),
      transformResponse: unwrapPage<ActivityEvent>,
      keepUnusedDataFor: 30,
    }),

    // Ordering: one request sets sortOrder for the whole list.
    reorderContent: build.mutation<{ updated: number }, { resource: ReorderResource; ids: string[] }>({
      query: ({ resource, ids }) => ({ url: `/client/${resource}/order`, method: "PUT", body: { ids } }),
      transformResponse: unwrap<{ updated: number }>,
      invalidatesTags: (_r, _e, { resource }) => [REORDER_TAG[resource]],
    }),
    tenantKeys: build.query<TenantKeyMeta[], void>({
      query: () => "/client/tenant-key",
      transformResponse: unwrap<TenantKeyMeta[]>,
      providesTags: ["Tenant"],
    }),
    /** The new token is in the response only; it is never retrievable again. */
    rotateOwnKey: build.mutation<{ keyId: string; token: string }, { reason?: string }>({
      query: (body) => ({ url: "/client/tenant-key/rotate", method: "POST", body }),
      transformResponse: unwrap<{ keyId: string; token: string }>,
      invalidatesTags: ["Tenant"],
    }),
    updateKeyOrigins: build.mutation<TenantKeyMeta, { keyId: string; allowedOrigins: string[] }>({
      query: ({ keyId, allowedOrigins }) => ({
        url: `/client/tenant-key/${keyId}/origins`,
        method: "PATCH",
        body: { allowedOrigins },
      }),
      transformResponse: unwrap<TenantKeyMeta>,
      invalidatesTags: ["Tenant"],
    }),
    revokeRotatedKey: build.mutation<void, string>({
      query: (keyId) => ({ url: `/client/tenant-key/${keyId}/revoke`, method: "POST" }),
      invalidatesTags: ["Tenant"],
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
      queryFn: listAll<Project>("/client/projects"),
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
    /** Extra banner images after the cover (multipart field "banners"); all-or-nothing. */
    addProjectBanners: build.mutation<Project, { id: string; files: File[] }>({
      query: ({ id, files }) => {
        const body = new FormData();
        for (const file of files) body.append("banners", file);
        return { url: `/client/projects/${id}/banners`, method: "POST", body };
      },
      transformResponse: unwrap<Project>,
      invalidatesTags: ["Project"],
    }),
    removeProjectBanner: build.mutation<Project, { id: string; imageId: string }>({
      query: ({ id, imageId }) => ({ url: `/client/projects/${id}/banners/${imageId}`, method: "DELETE" }),
      transformResponse: unwrap<Project>,
      invalidatesTags: ["Project"],
    }),
    /** Swaps an extra banner with the current cover. */
    setProjectCover: build.mutation<Project, { id: string; imageId: string }>({
      query: ({ id, imageId }) => ({
        url: `/client/projects/${id}/banners/${imageId}/cover`,
        method: "POST",
      }),
      transformResponse: unwrap<Project>,
      invalidatesTags: ["Project"],
    }),
    deleteProject: build.mutation<void, string>({
      query: (id) => ({ url: `/client/projects/${id}`, method: "DELETE" }),
      invalidatesTags: ["Project"],
    }),

    // Skills
    skills: build.query<Paginated<Skill>, ListParams | void>({
      queryFn: listAll<Skill>("/client/skills"),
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
      queryFn: listAll<Timeline>("/client/timelines"),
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
      queryFn: listAll<Tool>("/client/software-applications"),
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
      queryFn: listAll<CodingPlatform>("/client/coding-platforms"),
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
  useUpdateTenantSettingsMutation,
  useActivityQuery,
  useReorderContentMutation,
  useTenantKeysQuery,
  useRotateOwnKeyMutation,
  useUpdateKeyOriginsMutation,
  useRevokeRotatedKeyMutation,
  useProfileQuery,
  useUpdateProfileMutation,
  useProjectsQuery,
  useProjectQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useAddProjectImagesMutation,
  useRemoveProjectImageMutation,
  useAddProjectBannersMutation,
  useRemoveProjectBannerMutation,
  useSetProjectCoverMutation,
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
