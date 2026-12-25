import { KeyRound, MoreHorizontal } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth";
import { FilterBar, SearchInput } from "@/shared/components/filter-bar";
import { PageHeader } from "@/shared/components/page-header";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { TableFrame } from "@/shared/components/panel";
import { SortableHead } from "@/shared/components/sortable-head";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { PERMISSIONS } from "@/shared/config/permissions";
import { useListParams } from "@/shared/hooks/use-list-params";
import { formatDate, plural } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

import {
  type PlatformTenant,
  TENANT_SORTS,
  type TenantSort,
  type TenantStatus,
  usePlatformTenantsQuery,
} from "../api";
import { TenantStatusBadge } from "../components/badges";
import { RotateKeyDialog, StatusDialog, type StatusTarget } from "../components/tenant-dialogs";
import { TenantDrawer } from "../components/tenant-drawer";
import { NEXT_STATUS } from "../tenant-lifecycle";

const STATUSES: TenantStatus[] = ["provisioning", "active", "suspended", "offboarding", "archived"];
const ALL = "all";

const parseStatus = (value: string | null): TenantStatus | undefined =>
  value && (STATUSES as string[]).includes(value) ? (value as TenantStatus) : undefined;

/**
 * Super Admin tenant list: lifecycle status and key rotation (metadata only,
 * no content). Search, status, sort, page and the open tenant live in the URL.
 */
export const TenantsPage = () => {
  const { can } = useSession();
  const canManage = can(PERMISSIONS.TENANTS_MANAGE_ANY);
  const canRotate = can(PERMISSIONS.TENANT_KEY_ROTATE);

  const list = useListParams({ sorts: TENANT_SORTS });
  const { params, update, openPanel, closePanel, search, setSearch, q, page, setPage, sort, setSort } = list;
  const status = parseStatus(params.get("status"));
  const openTenantId = params.get("tenant") ?? undefined;
  const filtered = Boolean(q || status);

  const { data, isLoading, isFetching, error, refetch } = usePlatformTenantsQuery({
    q,
    page,
    sort,
    limit: 25,
    ...(status && { status }),
  });
  const [statusTarget, setStatusTarget] = useState<StatusTarget>();
  const [rotating, setRotating] = useState<Pick<PlatformTenant, "_id" | "name">>();

  const openTenant = (id: string) => openPanel("tenant", id);
  const clearFilters = () => {
    setSearch("");
    update({ q: undefined, status: undefined, page: undefined });
  };

  return (
    <div className="grid gap-6">
      <PageHeader title="Tenants" description="Every client workspace on the platform." />
      <FilterBar count={data && plural(data.meta.total, "workspace")}>
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search tenants"
          placeholder="Search name or slug…"
        />
        <Select
          value={status ?? ALL}
          onValueChange={(v) => list.setFilter({ status: v === ALL ? undefined : v })}
        >
          <SelectTrigger className="sm:w-48" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterBar>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          title={filtered ? "No workspaces match" : "No tenants yet"}
          description={
            filtered
              ? "Nothing matches this search or status."
              : "A workspace appears here when a client accepts their invitation."
          }
          action={
            filtered && (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <TableFrame fetching={isFetching}>
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHead
                  label="Workspace"
                  field="name"
                  firstDirection="asc"
                  sort={sort}
                  onSortChange={(s) => setSort(s as TenantSort)}
                />
                <SortableHead
                  label="Status"
                  field="status"
                  firstDirection="asc"
                  sort={sort}
                  onSortChange={(s) => setSort(s as TenantSort)}
                />
                <TableHead className="hidden md:table-cell">Public site</TableHead>
                <SortableHead
                  label="Created"
                  field="createdAt"
                  sort={sort}
                  onSortChange={(s) => setSort(s as TenantSort)}
                  className="hidden md:table-cell"
                />
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((tenant) => (
                <TableRow key={tenant._id} className="relative">
                  <TableCell>
                    {/* Breaks long names: a table cell would otherwise grow past the screen. */}
                    <button
                      type="button"
                      onClick={() => openTenant(tenant._id)}
                      className="text-left font-medium [overflow-wrap:anywhere] before:absolute before:inset-0 before:content-[''] hover:underline focus-visible:outline-none focus-visible:before:ring-2 focus-visible:before:ring-inset focus-visible:before:ring-ring"
                    >
                      {tenant.name}
                    </button>
                    <p className="font-code text-xs text-muted-foreground [overflow-wrap:anywhere]">
                      {tenant.slug}
                    </p>
                    {tenant.suspensionReason && tenant.status === "suspended" && (
                      <p className="mt-1 text-xs text-warning">{tenant.suspensionReason}</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <TenantStatusBadge status={tenant.status} />
                  </TableCell>
                  <TableCell className="hidden text-sm md:table-cell">
                    {tenant.publicAccessEnabled ? (
                      "Visible"
                    ) : (
                      <span className="text-muted-foreground">Hidden</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {formatDate(tenant.createdAt)}
                  </TableCell>
                  <TableCell>
                    {(canManage || canRotate) &&
                      (NEXT_STATUS[tenant.status].length > 0 || tenant.status !== "archived") && (
                        // Above the stretched row link, so the menu stays clickable.
                        <div className="relative z-10">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label={`Actions for ${tenant.name}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {canManage && NEXT_STATUS[tenant.status].length > 0 && (
                                <>
                                  <DropdownMenuLabel>Lifecycle</DropdownMenuLabel>
                                  {NEXT_STATUS[tenant.status].map(({ to, label }) => (
                                    <DropdownMenuItem
                                      key={to}
                                      onSelect={() => setStatusTarget({ tenant, to })}
                                    >
                                      {label}
                                    </DropdownMenuItem>
                                  ))}
                                </>
                              )}
                              {canRotate && tenant.status !== "archived" && (
                                <>
                                  {canManage && <DropdownMenuSeparator />}
                                  <DropdownMenuItem onSelect={() => setRotating(tenant)}>
                                    <KeyRound /> Rotate publishable key
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableFrame>
      )}
      <PaginationBar meta={data?.meta} onPageChange={setPage} />

      <TenantDrawer
        tenantId={openTenantId}
        onClose={() => closePanel("tenant")}
        onChangeStatus={setStatusTarget}
        onRotateKey={setRotating}
      />
      <StatusDialog target={statusTarget} onClose={() => setStatusTarget(undefined)} />
      <RotateKeyDialog tenant={rotating} onClose={() => setRotating(undefined)} />
    </div>
  );
};
