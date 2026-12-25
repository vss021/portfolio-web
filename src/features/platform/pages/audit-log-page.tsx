import { ChevronRight } from "lucide-react";
import { Fragment, useState } from "react";
import { Link } from "react-router-dom";

import { FilterBar } from "@/shared/components/filter-bar";
import { PageHeader } from "@/shared/components/page-header";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { TableFrame } from "@/shared/components/panel";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useListParams } from "@/shared/hooks/use-list-params";
import { formatDateTime, plural } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

import { type AuditEvent, type AuditOutcome, useAuditEventsQuery, usePlatformTenantsQuery } from "../api";
import { describeActor, describeAuditAction, KNOWN_AUDIT_ACTIONS } from "../audit-format";

const ALL = "all";
const SORTS = ["-createdAt"] as const;
const OUTCOMES: AuditOutcome[] = ["success", "failure"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** `yyyy-mm-dd` (local day) → ISO bounds covering that whole day in the viewer's zone. */
const dayStart = (day: string) => new Date(`${day}T00:00:00`).toISOString();
const dayEnd = (day: string) => new Date(`${day}T23:59:59.999`).toISOString();

const EventDetails = ({ event }: { event: AuditEvent }) => (
  <dl className="grid gap-2 text-sm sm:grid-cols-[140px_1fr]">
    <dt className="text-muted-foreground">Action key</dt>
    <dd className="font-code text-xs">{event.action}</dd>
    {event.actor && (
      <>
        <dt className="text-muted-foreground">Actor</dt>
        <dd>
          {event.actor.name} <span className="text-muted-foreground">({event.actor.email})</span>
        </dd>
      </>
    )}
    {(event.targetType ?? event.targetId) && (
      <>
        <dt className="text-muted-foreground">Target</dt>
        <dd className="font-code text-xs">
          {event.targetType} {event.targetId}
        </dd>
      </>
    )}
    {event.reason && (
      <>
        <dt className="text-muted-foreground">Reason</dt>
        <dd>{event.reason}</dd>
      </>
    )}
    {event.requestId && (
      <>
        <dt className="text-muted-foreground">Request ID</dt>
        <dd className="font-code text-xs">{event.requestId}</dd>
      </>
    )}
    {event.metadata && Object.keys(event.metadata).length > 0 && (
      <>
        <dt className="text-muted-foreground">Details</dt>
        <dd>
          <pre className="max-h-64 overflow-auto rounded-md bg-muted/50 p-3 font-code text-xs">
            {JSON.stringify(event.metadata, null, 2)}
          </pre>
        </dd>
      </>
    )}
  </dl>
);

/**
 * Platform audit log (Super Admin): who did what, when, in which workspace.
 * Filters live in the URL so a filtered view can be shared or bookmarked
 * (e.g. the tenant drawer links here with ?tenantId=…).
 */
export const AuditLogPage = () => {
  const list = useListParams({ sorts: SORTS });
  const { params, update, page, setPage } = list;

  const action = params.get("action") ?? undefined;
  const tenantId = params.get("tenantId") ?? undefined;
  const outcomeParam = params.get("outcome");
  const outcome = OUTCOMES.find((o) => o === outcomeParam);
  const fromDay = DATE_RE.test(params.get("from") ?? "") ? params.get("from")! : "";
  const toDay = DATE_RE.test(params.get("to") ?? "") ? params.get("to")! : "";
  const filtered = Boolean(action ?? tenantId ?? outcome ?? (fromDay || toDay));

  const [expanded, setExpanded] = useState<string>();

  const tenants = usePlatformTenantsQuery({ limit: 100, sort: "name" });
  const { data, isLoading, isFetching, error, refetch } = useAuditEventsQuery({
    page,
    limit: 50,
    ...(action && { action }),
    ...(tenantId && { tenantId }),
    ...(outcome && { outcome }),
    ...(fromDay && { from: dayStart(fromDay) }),
    ...(toDay && { to: dayEnd(toDay) }),
  });

  const tenantOptions = tenants.data?.items ?? [];
  const selectedTenantKnown = !tenantId || tenantOptions.some((t) => t._id === tenantId);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Audit log"
        description="Security-relevant actions across the platform. Entries can’t be edited or deleted."
      />

      <FilterBar count={data && plural(data.meta.total, "event")}>
        <Select
          value={action ?? ALL}
          onValueChange={(v) => list.setFilter({ action: v === ALL ? undefined : v })}
        >
          <SelectTrigger className="sm:w-60" aria-label="Filter by action">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            <SelectItem value={ALL}>All actions</SelectItem>
            {action && !KNOWN_AUDIT_ACTIONS.includes(action) && (
              <SelectItem value={action}>{action}</SelectItem>
            )}
            {KNOWN_AUDIT_ACTIONS.map((a) => (
              <SelectItem key={a} value={a}>
                {describeAuditAction(a)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={tenantId ?? ALL}
          onValueChange={(v) => list.setFilter({ tenantId: v === ALL ? undefined : v })}
        >
          <SelectTrigger className="sm:w-56" aria-label="Filter by workspace">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            <SelectItem value={ALL}>All workspaces</SelectItem>
            {!selectedTenantKnown && tenantId && <SelectItem value={tenantId}>Selected workspace</SelectItem>}
            {tenantOptions.map((t) => (
              <SelectItem key={t._id} value={t._id}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={outcome ?? ALL}
          onValueChange={(v) => list.setFilter({ outcome: v === ALL ? undefined : v })}
        >
          <SelectTrigger className="sm:w-40" aria-label="Filter by outcome">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any outcome</SelectItem>
            <SelectItem value="success">Succeeded</SelectItem>
            <SelectItem value="failure">Failed</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label="From date"
            className="sm:w-40"
            value={fromDay}
            max={toDay || undefined}
            onChange={(e) => list.setFilter({ from: e.target.value || undefined })}
          />
          <span aria-hidden className="text-muted-foreground">
            –
          </span>
          <Input
            type="date"
            aria-label="To date"
            className="sm:w-40"
            value={toDay}
            min={fromDay || undefined}
            onChange={(e) => list.setFilter({ to: e.target.value || undefined })}
          />
        </div>
      </FilterBar>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        filtered ? (
          <EmptyState
            title="No events match"
            description="Nothing was recorded for these filters."
            action={
              <Button
                variant="outline"
                onClick={() =>
                  update({
                    action: undefined,
                    tenantId: undefined,
                    outcome: undefined,
                    from: undefined,
                    to: undefined,
                    page: undefined,
                  })
                }
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No events yet"
            description="Sign-ins, lifecycle changes and key operations appear here."
          />
        )
      ) : (
        <TableFrame fetching={isFetching}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <span className="sr-only">Details</span>
                </TableHead>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead className="hidden md:table-cell">Actor</TableHead>
                <TableHead className="hidden lg:table-cell">Workspace</TableHead>
                <TableHead>Outcome</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((event) => {
                const open = expanded === event.id;
                const panelId = `audit-${event.id}`;
                return (
                  <Fragment key={event.id}>
                    <TableRow className={cn(open && "border-b-0 bg-muted/30")}>
                      <TableCell className="py-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-expanded={open}
                          aria-controls={panelId}
                          aria-label={`${open ? "Hide" : "Show"} details for ${describeAuditAction(event.action)}`}
                          onClick={() => setExpanded(open ? undefined : event.id)}
                        >
                          <ChevronRight className={cn("transition-transform", open && "rotate-90")} />
                        </Button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
                      </TableCell>
                      <TableCell className="font-medium">{describeAuditAction(event.action)}</TableCell>
                      <TableCell className="hidden text-sm md:table-cell">{describeActor(event)}</TableCell>
                      <TableCell className="hidden text-sm lg:table-cell">
                        {event.tenant ? (
                          <Link
                            to={`/dashboard/tenants?tenant=${event.tenant.id}`}
                            className="hover:underline"
                          >
                            {event.tenant.name}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">Platform</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={event.outcome === "failure" ? "danger" : "muted"}>
                          {event.outcome === "failure" ? "Failed" : "OK"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                    {open && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell />
                        <TableCell id={panelId} colSpan={5} className="pb-4">
                          <EventDetails event={event} />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableFrame>
      )}
      <PaginationBar meta={data?.meta} onPageChange={setPage} />
    </div>
  );
};
