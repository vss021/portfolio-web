import { ArrowRight, ChevronDown, KeyRound } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { useSession } from "@/features/auth";
import { DetailPanel } from "@/shared/components/detail-panel";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { PERMISSIONS } from "@/shared/config/permissions";
import { formatDate, formatDateTime, formatRelative } from "@/shared/lib/format";
import { Badge, type BadgeVariant } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Skeleton } from "@/shared/ui/misc";

import { type TenantKeyMeta, useAuditEventsQuery, usePlatformTenantQuery } from "../api";
import { describeActor, describeAuditAction } from "../audit-format";
import { NEXT_STATUS } from "../tenant-lifecycle";
import { TenantStatusBadge } from "./badges";
import type { StatusTarget } from "./tenant-dialogs";

const KEY_BADGE: Record<TenantKeyMeta["status"], BadgeVariant> = {
  active: "success",
  rotated: "warning",
  revoked: "muted",
};

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[140px_1fr] gap-2 text-sm">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="min-w-0 break-words">{children ?? "—"}</dd>
  </div>
);

const Section = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="grid gap-3">
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {action}
    </div>
    {children}
  </section>
);

interface TenantDrawerProps {
  tenantId: string | undefined;
  onClose: () => void;
  onChangeStatus: (target: StatusTarget) => void;
  onRotateKey: (tenant: { _id: string; name: string }) => void;
}

/**
 * Tenant details for the Super Admin: lifecycle, public access, primary
 * admin, the lead it came from, key metadata and recent audit activity.
 * Metadata only; tenant content stays private to the client.
 */
export const TenantDrawer = ({ tenantId, onClose, onChangeStatus, onRotateKey }: TenantDrawerProps) => {
  const { can } = useSession();
  const canManage = can(PERMISSIONS.TENANTS_MANAGE_ANY);
  const canRotate = can(PERMISSIONS.TENANT_KEY_ROTATE);
  const canAudit = can(PERMISSIONS.AUDIT_READ_PLATFORM);

  const query = usePlatformTenantQuery(tenantId ?? "", { skip: !tenantId });
  const { error, refetch } = query;
  // `data` still holds the previously opened tenant while the next one loads, and the actions
  // here must never target the wrong tenant. It is only used while the panel slides shut.
  const tenant = tenantId ? query.currentData : query.data;
  const activity = useAuditEventsQuery(
    { tenantId: tenantId ?? "", limit: 10 },
    { skip: !tenantId || !canAudit },
  );

  const events = tenantId ? activity.currentData : activity.data;

  const transitions = tenant ? NEXT_STATUS[tenant.status] : [];
  const keys = tenant?.keys ?? [];
  const activeKey = keys.find((k) => k.status === "active");

  return (
    <DetailPanel
      open={Boolean(tenantId)}
      onBack={onClose}
      backLabel="Back to tenants"
      title={tenant?.name ?? "Tenant details"}
      description={tenant && <span className="font-code">{tenant.slug}</span>}
      headerActions={
        tenant &&
        canManage &&
        transitions.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Lifecycle <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {transitions.map(({ to, label }) => (
                <DropdownMenuItem key={to} onSelect={() => onChangeStatus({ tenant, to })}>
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      }
    >
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !tenant ? (
        <LoadingState />
      ) : (
        <div className="grid gap-8">
          <Section title="Overview">
            <dl className="grid gap-2">
              <Detail label="Status">
                <TenantStatusBadge status={tenant.status} />
              </Detail>
              {tenant.status === "suspended" && tenant.suspensionReason && (
                <Detail label="Suspension reason">{tenant.suspensionReason}</Detail>
              )}
              <Detail label="Public site">{tenant.publicAccessEnabled ? "Visible" : "Hidden"}</Detail>
              <Detail label="Onboarding">
                <span className="capitalize">{tenant.onboardingStatus.replace(/_/g, " ")}</span>
              </Detail>
              <Detail label="Created">{formatDateTime(tenant.createdAt)}</Detail>
              {tenant.activatedAt && <Detail label="Went live">{formatDateTime(tenant.activatedAt)}</Detail>}
              {tenant.suspendedAt && tenant.status === "suspended" && (
                <Detail label="Suspended">{formatDateTime(tenant.suspendedAt)}</Detail>
              )}
              <Detail label="Primary admin">
                {tenant.primaryAdminUserId ? (
                  <span className="font-code text-xs">{tenant.primaryAdminUserId}</span>
                ) : undefined}
              </Detail>
              <Detail label="Came from">
                {tenant.approvedLeadId ? (
                  <Link
                    to={`/dashboard/onboarding?view=table&lead=${tenant.approvedLeadId}`}
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    Onboarding lead <ArrowRight aria-hidden className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  "Created outside onboarding"
                )}
              </Detail>
            </dl>
          </Section>

          <Section
            title="Publishable keys"
            action={
              canRotate &&
              tenant.status !== "archived" && (
                <Button variant="outline" size="sm" onClick={() => onRotateKey(tenant)}>
                  <KeyRound /> Rotate key
                </Button>
              )
            }
          >
            {!activeKey && (
              <p className="rounded-md border border-warning/40 bg-warning-subtle p-3 text-sm">
                No active key: the client&apos;s site can&apos;t load content until a key is issued.
              </p>
            )}
            {keys.length === 0 ? (
              <p className="text-sm text-muted-foreground">No keys issued yet.</p>
            ) : (
              <ul className="grid gap-2">
                {keys.slice(0, 5).map((key) => (
                  <li key={key.keyId} className="grid gap-1 rounded-md border p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-code text-xs">{key.keyId}</span>
                      <Badge variant={KEY_BADGE[key.status]} className="capitalize">
                        {key.status === "rotated" ? "Rotated (grace)" : key.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Created {formatDate(key.createdAt)} · Last used{" "}
                      {key.lastUsedAt ? formatRelative(key.lastUsedAt) : "never"}
                      {key.status === "rotated" &&
                        key.expiresAt &&
                        ` · Stops ${formatDateTime(key.expiresAt)}`}
                    </p>
                    {key.status === "active" && (
                      <p className="text-xs text-muted-foreground">
                        Allowed sites:{" "}
                        {key.allowedOrigins.length ? key.allowedOrigins.join(", ") : "any site"}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {keys.length > 5 && (
              <p className="text-xs text-muted-foreground">{keys.length - 5} older keys not shown.</p>
            )}
          </Section>

          {canAudit && (
            <Section
              title="Recent activity"
              action={
                <Button asChild variant="link" size="sm" className="h-auto px-0">
                  <Link to={`/dashboard/audit?tenantId=${tenant._id}`}>View all</Link>
                </Button>
              }
            >
              {activity.error ? (
                <ErrorState error={activity.error} onRetry={() => void activity.refetch()} />
              ) : !events ? (
                <div className="grid gap-2">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-10" />
                  ))}
                </div>
              ) : !events.items.length ? (
                <p className="text-sm text-muted-foreground">No recorded activity yet.</p>
              ) : (
                <ol className="grid gap-3">
                  {events.items.map((event) => (
                    <li key={event.id} className="grid gap-0.5 border-l-2 pl-3 text-sm">
                      <span className="font-medium">
                        {describeAuditAction(event.action)}
                        {event.outcome === "failure" && (
                          <Badge variant="danger" className="ml-2">
                            Failed
                          </Badge>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {describeActor(event)} ·{" "}
                        <time dateTime={event.createdAt}>{formatRelative(event.createdAt)}</time>
                        {event.reason && ` · ${event.reason}`}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Section>
          )}
        </div>
      )}
    </DetailPanel>
  );
};
