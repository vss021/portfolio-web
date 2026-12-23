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
  USERS_MANAGE_PLATFORM: "users:manage:platform",
  AUDIT_READ_PLATFORM: "audit:read:platform",
  TENANT_KEY_ROTATE: "tenant:key:rotate",
  TENANT_DASHBOARD_READ: "tenant:dashboard:read",
  PORTFOLIO_READ: "portfolio:read",
  PORTFOLIO_WRITE: "portfolio:write",
  PORTFOLIO_PUBLISH: "portfolio:publish",
  MESSAGES_READ: "messages:read",
  MESSAGES_DELETE: "messages:delete",
  AUDIT_READ_TENANT: "audit:read:tenant",
  TENANT_KEY_READ: "tenant:key:read",
  TENANT_KEY_MANAGE_OWN: "tenant:key:manage:own",
  PROFILE_MANAGE_SELF: "profile:manage:self",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type Role = "super_admin" | "client_admin";
