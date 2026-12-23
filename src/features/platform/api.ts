import { baseApi, cleanParams, unwrap, unwrapPage } from "@/shared/api/base-api";
import type { ListParams, Paginated } from "@/shared/types/api";

import type { DemoStatus, LeadStage } from "./lifecycle";

export interface LeadActivity {
  _id: string;
  type: "created" | "note" | "call" | "email" | "meeting" | "stage_change" | "demo_updated" | "provisioned";
  note?: string;
  fromStage?: LeadStage;
  toStage?: LeadStage;
  actorUserId?: string;
  /** Display name of who did it (null for the booking form / system). */
  actorName: string | null;
  createdAt: string;
}

export type LoggableActivity = "note" | "call" | "email" | "meeting";

/** Private, editable note by the platform team (unlike the append-only activity log). */
export interface LeadNote {
  _id: string;
  body: string;
  pinned: boolean;
  authorUserId?: string;
  authorName: string | null;
  createdAt: string;
  editedAt?: string;
}

export interface LeadDemo {
  scheduledAt?: string;
  timezone?: string;
  meetingUrl?: string;
  status?: DemoStatus;
  outcome?: string;
}

export interface Lead {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  portfolioName: string;
  profession?: string;
  message?: string;
  source: string;
  preferredDemoAt?: string;
  timezone?: string;
  consentVersion: string;
  stage: LeadStage;
  stageBeforePause?: LeadStage;
  flags: string[];
  contactedAt?: string;
  demo?: LeadDemo;
  approval?: { approvedAt?: string };
  closedReason?: string;
  tenantId?: string;
  provisionedAt?: string;
  /** Emailed on approval; the client accepting it creates the workspace and completes the lead. */
  invitation?: { sentAt?: string; expiresAt?: string; acceptedAt?: string };
  activities?: LeadActivity[];
  notes?: LeadNote[];
  createdAt: string;
  updatedAt: string;
}

export interface BoardColumn {
  stage: LeadStage;
  total: number;
  items: Lead[];
}

export interface ChangeStageInput {
  id: string;
  stage: LeadStage;
  reason?: string;
  note?: string;
  demo?: LeadDemo;
}

export type TenantStatus = "provisioning" | "active" | "suspended" | "offboarding" | "archived";

/** Sort keys allowlisted by /admin/tenants (first = default). */
export const TENANT_SORTS = ["-createdAt", "createdAt", "name", "-name", "status", "-status"] as const;
export type TenantSort = (typeof TENANT_SORTS)[number];

export interface PlatformTenant {
  _id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  publicAccessEnabled: boolean;
  onboardingStatus: string;
  activatedAt?: string;
  suspendedAt?: string;
  suspensionReason?: string;
  createdAt: string;
}

export interface TenantKeyMeta {
  keyId: string;
  status: "active" | "rotated" | "revoked";
  allowedOrigins: string[];
  createdAt: string;
  lastUsedAt?: string;
  rotatedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
}

/** GET /admin/tenants/:id: metadata only (never portfolio content). */
export interface PlatformTenantDetail extends PlatformTenant {
  primaryAdminUserId?: string;
  approvedLeadId?: string;
  updatedAt?: string;
  keys: TenantKeyMeta[];
}

export type AuditOutcome = "success" | "failure";

/** One audit log entry (contract C3). */
export interface AuditEvent {
  id: string;
  action: string;
  actorType: "user" | "system" | "api_key";
  actor: { id: string; name: string; email: string } | null;
  targetType?: string;
  targetId?: string;
  tenant?: { id: string; name: string; slug: string } | null;
  outcome: AuditOutcome;
  reason?: string;
  metadata?: Record<string, unknown>;
  requestId?: string;
  createdAt: string;
}

export interface AuditQuery {
  page?: number;
  limit?: number;
  action?: string;
  tenantId?: string;
  actorUserId?: string;
  outcome?: AuditOutcome;
  /** ISO date-time */
  from?: string;
  to?: string;
}

export interface PlatformDashboard {
  leads: {
    counts: Record<LeadStage, number>;
    upcomingDemos: Pick<Lead, "_id" | "name" | "portfolioName" | "demo" | "stage">[];
    recent: Pick<Lead, "_id" | "name" | "portfolioName" | "stage" | "createdAt" | "flags">[];
  };
  tenants: Record<TenantStatus, number>;
}

const LEAD_TAGS = ["Lead", "LeadBoard", "PlatformDashboard"] as const;

export const platformApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    platformDashboard: build.query<PlatformDashboard, void>({
      query: () => "/admin/dashboard",
      transformResponse: unwrap<PlatformDashboard>,
      providesTags: ["PlatformDashboard"],
    }),

    leads: build.query<Paginated<Lead>, ListParams & { stage?: LeadStage }>({
      query: (params) => ({ url: "/admin/leads", params: cleanParams(params) }),
      transformResponse: unwrapPage<Lead>,
      providesTags: ["Lead"],
    }),
    leadBoard: build.query<BoardColumn[], { q?: string }>({
      query: (params) => ({ url: "/admin/leads/board", params: cleanParams(params) }),
      transformResponse: unwrap<BoardColumn[]>,
      providesTags: ["LeadBoard"],
    }),
    lead: build.query<Lead, string>({
      query: (id) => `/admin/leads/${id}`,
      transformResponse: unwrap<Lead>,
      providesTags: (_r, _e, id) => [{ type: "Lead", id }],
    }),
    changeLeadStage: build.mutation<Lead, ChangeStageInput>({
      query: ({ id, ...body }) => ({ url: `/admin/leads/${id}/stage`, method: "PATCH", body }),
      transformResponse: unwrap<Lead>,
      invalidatesTags: [...LEAD_TAGS],
    }),
    updateLead: build.mutation<Lead, { id: string; demo?: LeadDemo; assigneeUserId?: string | null }>({
      query: ({ id, ...body }) => ({ url: `/admin/leads/${id}`, method: "PATCH", body }),
      transformResponse: unwrap<Lead>,
      invalidatesTags: [...LEAD_TAGS],
    }),
    // Activity and note writes only refresh this lead (board and table rows do not show them).
    addLeadActivity: build.mutation<Lead, { id: string; type: LoggableActivity; note: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/leads/${id}/activities`, method: "POST", body }),
      transformResponse: unwrap<Lead>,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Lead", id }],
    }),
    addLeadNote: build.mutation<Lead, { id: string; body: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/leads/${id}/notes`, method: "POST", body }),
      transformResponse: unwrap<Lead>,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Lead", id }],
    }),
    updateLeadNote: build.mutation<Lead, { id: string; noteId: string; body?: string; pinned?: boolean }>({
      query: ({ id, noteId, ...body }) => ({
        url: `/admin/leads/${id}/notes/${noteId}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrap<Lead>,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Lead", id }],
    }),
    deleteLeadNote: build.mutation<Lead, { id: string; noteId: string }>({
      query: ({ id, noteId }) => ({ url: `/admin/leads/${id}/notes/${noteId}`, method: "DELETE" }),
      transformResponse: unwrap<Lead>,
      invalidatesTags: (_r, _e, { id }) => [{ type: "Lead", id }],
    }),
    /** A fresh invitation link for an approved lead (the previous one stops working). */
    resendInvitation: build.mutation<Lead, string>({
      query: (id) => ({ url: `/admin/leads/${id}/invitation`, method: "POST" }),
      transformResponse: unwrap<Lead>,
      invalidatesTags: (_r, _e, id) => [{ type: "Lead", id }],
    }),

    platformTenants: build.query<Paginated<PlatformTenant>, ListParams & { status?: TenantStatus }>({
      query: (params) => ({ url: "/admin/tenants", params: cleanParams(params) }),
      transformResponse: unwrapPage<PlatformTenant>,
      providesTags: ["PlatformTenant"],
    }),
    platformTenant: build.query<PlatformTenantDetail, string>({
      query: (id) => `/admin/tenants/${id}`,
      transformResponse: unwrap<PlatformTenantDetail>,
      providesTags: (_r, _e, id) => [{ type: "PlatformTenant", id }],
    }),
    auditEvents: build.query<Paginated<AuditEvent>, AuditQuery>({
      query: (params) => ({ url: "/admin/audit-events", params: cleanParams(params) }),
      transformResponse: unwrapPage<AuditEvent>,
      providesTags: ["AuditEvent"],
    }),
    changeTenantStatus: build.mutation<
      PlatformTenant,
      { id: string; status: TenantStatus; reason?: string; publicAccessEnabled?: boolean }
    >({
      query: ({ id, ...body }) => ({ url: `/admin/tenants/${id}/status`, method: "PATCH", body }),
      transformResponse: unwrap<PlatformTenant>,
      invalidatesTags: ["PlatformTenant", "PlatformDashboard", "AuditEvent"],
    }),
    rotateTenantKey: build.mutation<{ keyId: string; token: string }, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/admin/tenants/${id}/keys/rotate`,
        method: "POST",
        body: { reason },
      }),
      transformResponse: unwrap<{ keyId: string; token: string }>,
      // The detail view lists key metadata; the list view doesn't show keys.
      invalidatesTags: (_r, _e, { id }) => [{ type: "PlatformTenant", id }, "AuditEvent"],
    }),
  }),
});

export const {
  usePlatformDashboardQuery,
  useLeadsQuery,
  useLeadBoardQuery,
  useLeadQuery,
  useChangeLeadStageMutation,
  useUpdateLeadMutation,
  useAddLeadActivityMutation,
  useAddLeadNoteMutation,
  useUpdateLeadNoteMutation,
  useDeleteLeadNoteMutation,
  useResendInvitationMutation,
  usePlatformTenantsQuery,
  usePlatformTenantQuery,
  useAuditEventsQuery,
  useChangeTenantStatusMutation,
  useRotateTenantKeyMutation,
} = platformApi;
