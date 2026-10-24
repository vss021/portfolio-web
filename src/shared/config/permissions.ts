/**
 * Mirrors backend/src/shared/rbac/permissions.ts. The UI only uses these to
 * decide what to SHOW; the API enforces every one of them independently.
 */
export const PERMISSIONS = {
  PLATFORM_DASHBOARD_READ: "platform:dashboard:read",
  LEADS_READ: "leads:read",
  LEADS_MANAGE: "leads:manage",
  ONBOARDING_MANAGE: "onboarding:manage",
  TENANTS_READ_ANY: "tenants:read:any",
  TENANTS_MANAGE_ANY: "tenants:manage:any",
  TENANT_KEY_ROTATE: "tenant:key:rotate",
  TENANT_DASHBOARD_READ: "tenant:dashboard:read",
  PORTFOLIO_READ: "portfolio:read",
  PORTFOLIO_WRITE: "portfolio:write",
  MESSAGES_READ: "messages:read",
  MESSAGES_DELETE: "messages:delete",
  TENANT_KEY_READ: "tenant:key:read",
  PROFILE_MANAGE_SELF: "profile:manage:self",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type Role = "super_admin" | "client_admin";
