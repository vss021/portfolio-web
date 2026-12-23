import type { TenantStatus } from "./api";

/** Mirrors backend tenant.policy.ts transitions. */
export const NEXT_STATUS: Record<TenantStatus, { to: TenantStatus; label: string }[]> = {
  provisioning: [
    { to: "active", label: "Activate (go live)" },
    { to: "archived", label: "Archive" },
  ],
  active: [
    { to: "suspended", label: "Suspend" },
    { to: "offboarding", label: "Start offboarding" },
  ],
  suspended: [
    { to: "active", label: "Reactivate" },
    { to: "offboarding", label: "Start offboarding" },
  ],
  offboarding: [
    { to: "active", label: "Reactivate" },
    { to: "archived", label: "Archive" },
  ],
  archived: [],
};
