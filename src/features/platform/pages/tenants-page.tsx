import { KeyRound, MoreHorizontal, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { CopyField } from "@/shared/components/copy-field";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { formatDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/misc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Textarea } from "@/shared/ui/textarea";

import {
  type PlatformTenant,
  type TenantStatus,
  useChangeTenantStatusMutation,
  usePlatformTenantsQuery,
  useRotateTenantKeyMutation,
} from "../api";
import { TenantStatusBadge } from "../components/badges";

/** Mirrors backend tenant.policy.ts transitions. */
const NEXT_STATUS: Record<TenantStatus, { to: TenantStatus; label: string }[]> = {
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
const NEEDS_REASON: TenantStatus[] = ["suspended", "offboarding"];
const STATUSES: TenantStatus[] = ["provisioning", "active", "suspended", "offboarding", "archived"];

const StatusDialog = ({
  target,
  onClose,
}: {
  target?: { tenant: PlatformTenant; to: TenantStatus };
  onClose: () => void;
}) => {
  const [change, { isLoading }] = useChangeTenantStatusMutation();
  const [reason, setReason] = useState("");
  const [keepPublic, setKeepPublic] = useState(false);
  if (!target) return null;
  const { tenant, to } = target;
  const needsReason = NEEDS_REASON.includes(to);

  const submit = async () => {
    try {
      await change({
        id: tenant._id,
        status: to,
        ...(reason.trim() && { reason: reason.trim() }),
        ...(to === "suspended" && { publicAccessEnabled: keepPublic }),
        ...(to === "active" && { publicAccessEnabled: true }),
      }).unwrap();
      toast.success(`${tenant.name} is now ${to}`);
      setReason("");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {tenant.name}: {tenant.status} → {to}
          </DialogTitle>
          <DialogDescription>
            {to === "active" && "The public portfolio becomes visible and the client can edit content."}
            {to === "suspended" && "The client's dashboard becomes read-only."}
            {to === "offboarding" && "Dashboard read-only and the public portfolio is hidden."}
            {to === "archived" && "All access ends and publishable keys are revoked."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {needsReason && (
            <FormField label="Reason" htmlFor="reason" required>
              <Textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </FormField>
          )}
          {to === "suspended" && (
            <label className="flex items-center justify-between gap-3 text-sm">
              Keep the public portfolio visible
              <Switch checked={keepPublic} onCheckedChange={setKeepPublic} />
            </label>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={to === "active" ? "default" : "destructive"}
            loading={isLoading}
            disabled={needsReason && !reason.trim()}
            onClick={() => void submit()}
          >
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const RotateKeyDialog = ({ tenant, onClose }: { tenant?: PlatformTenant; onClose: () => void }) => {
  const [rotate, { isLoading, data, reset }] = useRotateTenantKeyMutation();
  const [reason, setReason] = useState("");
  if (!tenant) return null;
  const close = () => {
    reset();
    setReason("");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent onInteractOutside={(e) => data && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Rotate key for {tenant.name}</DialogTitle>
          <DialogDescription>
            A new key is issued; the previous one keeps working for 24 hours so the client can redeploy.
          </DialogDescription>
        </DialogHeader>
        {data ? (
          <CopyField label="New publishable key (shown once)" value={data.token} secret />
        ) : (
          <FormField label="Reason" htmlFor="rotate-reason" required>
            <Input id="rotate-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </FormField>
        )}
        <DialogFooter>
          {data ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button
                loading={isLoading}
                disabled={reason.trim().length < 3}
                onClick={() =>
                  void rotate({ id: tenant._id, reason: reason.trim() })
                    .unwrap()
                    .catch((err: unknown) => toast.error(getErrorMessage(err)))
                }
              >
                Rotate key
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/** Super Admin tenant list: lifecycle status and key rotation (metadata only, no content). */
export const TenantsPage = () => {
  const [status, setStatus] = useState<TenantStatus | "all">("all");
  const [search, setSearch] = useState("");
  const q = useDebounce(search);
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, error, refetch } = usePlatformTenantsQuery({
    q,
    page,
    limit: 25,
    ...(status !== "all" && { status }),
  });
  const [statusTarget, setStatusTarget] = useState<{ tenant: PlatformTenant; to: TenantStatus }>();
  const [rotating, setRotating] = useState<PlatformTenant>();

  return (
    <div className="grid gap-6">
      <PageHeader title="Tenants" description="Every client workspace on the platform." />
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or slug…"
            className="pl-9"
            aria-label="Search tenants"
          />
        </div>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v as TenantStatus | "all");
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-48" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          title="No tenants found"
          description="A workspace appears here when a client accepts their invitation."
        />
      ) : (
        <Card className={isFetching ? "opacity-70 transition-opacity" : undefined}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Workspace</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Public site</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((tenant) => (
                <TableRow key={tenant._id}>
                  <TableCell>
                    <p className="font-medium">{tenant.name}</p>
                    <p className="text-xs text-muted-foreground">{tenant.slug}</p>
                    {tenant.suspensionReason && tenant.status === "suspended" && (
                      <p className="mt-1 text-xs text-amber-600">{tenant.suspensionReason}</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <TenantStatusBadge status={tenant.status} />
                  </TableCell>
                  <TableCell className="hidden text-sm md:table-cell">
                    {tenant.publicAccessEnabled ? "Visible" : "Hidden"}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {formatDate(tenant.createdAt)}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Actions for ${tenant.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Lifecycle</DropdownMenuLabel>
                        {NEXT_STATUS[tenant.status].map(({ to, label }) => (
                          <DropdownMenuItem key={to} onSelect={() => setStatusTarget({ tenant, to })}>
                            {label}
                          </DropdownMenuItem>
                        ))}
                        {tenant.status !== "archived" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={() => setRotating(tenant)}>
                              <KeyRound /> Rotate publishable key
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      <PaginationBar meta={data?.meta} onPageChange={setPage} />
      <StatusDialog target={statusTarget} onClose={() => setStatusTarget(undefined)} />
      <RotateKeyDialog tenant={rotating} onClose={() => setRotating(undefined)} />
    </div>
  );
};
