import { Badge, type BadgeVariant } from "@/shared/ui/badge";

import type { TenantStatus } from "../api";
import { type LeadStage, STAGES } from "../lifecycle";

export const StageBadge = ({ stage }: { stage: LeadStage }) => (
  <Badge variant={STAGES[stage].badge}>{STAGES[stage].label}</Badge>
);

const TENANT_BADGE: Record<TenantStatus, BadgeVariant> = {
  provisioning: "info",
  active: "success",
  suspended: "warning",
  // Heading to removal: red, not the brand-looking violet it used to be.
  offboarding: "danger",
  archived: "muted",
};

export const TenantStatusBadge = ({ status }: { status: TenantStatus }) => (
  <Badge variant={TENANT_BADGE[status]} className="capitalize">
    {status}
  </Badge>
);
