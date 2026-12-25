import { CheckCircle2, XCircle } from "lucide-react";
import { useMemo } from "react";

import { FilterBar } from "@/shared/components/filter-bar";
import { PageHeader } from "@/shared/components/page-header";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { TableFrame } from "@/shared/components/panel";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useListParams } from "@/shared/hooks/use-list-params";
import { formatDateTime, formatRelative, plural } from "@/shared/lib/format";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { type ActivityEvent, useActivityQuery } from "../api";

/** Plain-language labels for the actions a workspace can see. Unknown actions show as recorded. */
const ACTION_LABELS: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.logout": "Signed out",
  "auth.logout_all": "Signed out of all devices",
  "auth.password_changed": "Changed password",
  "auth.password_reset_requested": "Requested a password reset",
  "auth.password_reset": "Reset password",
  "account.profile_updated": "Updated account details",
  "account.preferences_updated": "Changed panel preferences",
  "account.preferences_reset": "Reset panel preferences",
  "portfolio_profile.updated": "Updated portfolio profile",
  "content.created": "Added content",
  "content.updated": "Edited content",
  "content.published": "Published content",
  "content.unpublished": "Moved content to drafts",
  "content.deleted": "Deleted content",
  "content.reordered": "Reordered content",
  "project.images_added": "Added project images",
  "project.image_removed": "Removed a project image",
  "project.banners_added": "Added project banner images",
  "project.banner_removed": "Removed a project banner image",
  "project.cover_changed": "Changed a project’s cover image",
  "message.deleted": "Deleted a message",
  "message.marked_read": "Marked a message read",
  "message.marked_unread": "Marked a message unread",
  "tenant.settings_updated": "Changed workspace settings",
  "tenant.status_changed": "Workspace status changed",
  "tenant_key.issued": "Created a site key",
  "tenant_key.rotated": "Rotated the site key",
  "tenant_key.revoked": "Revoked a site key",
  "tenant_key.origins_updated": "Changed allowed sites",
};

/** Filter groups: one choice covers related actions (filtering is by exact action on the API). */
const ACTION_FILTERS = [
  ["all", "All activity"],
  ["portfolio_profile.updated", "Profile updates"],
  ["content.published", "Publishing"],
  ["content.deleted", "Deletions"],
  ["content.reordered", "Reordering"],
  ["tenant_key.rotated", "Key rotations"],
  ["tenant_key.origins_updated", "Allowed sites changes"],
  ["auth.login", "Sign-ins"],
  ["auth.password_changed", "Password changes"],
] as const;

const RANGES = [
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
  ["all", "All time"],
] as const;
type Range = (typeof RANGES)[number][0];
const DEFAULT_RANGE: Range = "30";

const SORTS = ["-createdAt"] as const;

const RESOURCE_LABELS: Record<string, string> = {
  project: "project",
  projects: "project",
  skill: "skill",
  skills: "skill",
  timeline: "timeline entry",
  timelines: "timeline entry",
  software_application: "tool",
  tool: "tool",
  "software-applications": "tool",
  coding_platform: "coding platform",
  "coding-platforms": "coding platform",
};

const str = (value: unknown): string | undefined => (typeof value === "string" && value ? value : undefined);

/** A short, safe detail line from what the API returns (never raw JSON). */
const detailOf = (event: ActivityEvent): string | undefined => {
  const m = event.metadata ?? {};
  const resource = str(m.resource) ?? event.targetType;
  // The backend sends display labels ("Project", "Software application"); normalise before the lookup.
  const key = resource?.toLowerCase().replace(/\s+/g, "_");
  const noun = key ? (RESOURCE_LABELS[key] ?? key.replace(/[_-]/g, " ")) : undefined;
  const title = str(m.title) ?? str(m.name);
  const parts: string[] = [];
  if (noun && event.action.startsWith("content.")) parts.push(title ? `${noun} “${title}”` : noun);
  if (typeof m.count === "number") parts.push(plural(m.count, "item"));
  if (str(m.from) && str(m.to)) parts.push(`${str(m.from)} → ${str(m.to)}`);
  if (event.reason) parts.push(`Reason: ${event.reason}`);
  return parts.length ? parts.join(" · ") : undefined;
};

const actorOf = (event: ActivityEvent): string => {
  if (event.actor) return event.actor.name || event.actor.email;
  if (event.actorType === "system") return "System";
  if (event.actorType === "api_key") return "Your site";
  return "Platform team";
};

const sinceDays = (days: Range): string | undefined => {
  if (days === "all") return undefined;
  const d = new Date();
  d.setDate(d.getDate() - Number(days));
  return d.toISOString();
};

/** Client Admin: what happened in this workspace, newest first (read-only audit history). */
export const ActivityPage = () => {
  const { params, page, setPage, setFilter } = useListParams({ sorts: SORTS });
  const action = ACTION_FILTERS.find(([value]) => value === params.get("action"))?.[0] ?? "all";
  const range = RANGES.find(([value]) => value === params.get("range"))?.[0] ?? DEFAULT_RANGE;
  const from = useMemo(() => sinceDays(range), [range]);

  const { data, isLoading, isFetching, error, refetch } = useActivityQuery(
    { page, from, ...(action !== "all" && { action }) },
    { refetchOnMountOrArgChange: true },
  );

  const filtered = action !== "all" || range !== "all";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Activity"
        description="A record of changes to your workspace: who did what, and when. It can’t be edited."
      />
      <FilterBar count={data && plural(data.meta.total, "event")}>
        <Select value={action} onValueChange={(v) => setFilter({ action: v === "all" ? undefined : v })}>
          <SelectTrigger className="w-full sm:w-56" aria-label="Type of activity">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTION_FILTERS.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={range}
          onValueChange={(v) => setFilter({ range: v === DEFAULT_RANGE ? undefined : v })}
        >
          <SelectTrigger className="w-full sm:w-44" aria-label="Time period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGES.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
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
          title={filtered ? "No activity matches" : "No activity yet"}
          description={
            filtered
              ? "Try another type of activity or a longer time period."
              : "Changes you make to your portfolio and site key will be listed here."
          }
        />
      ) : (
        <TableFrame className="divide-y" fetching={isFetching}>
          <ol aria-label="Activity, newest first" className="divide-y">
            {data.items.map((event) => {
              const detail = detailOf(event);
              const failed = event.outcome === "failure";
              return (
                <li key={event.id} className="flex items-start gap-3 px-[var(--card-pad)] py-3">
                  {failed ? (
                    <XCircle aria-label="Failed" className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  ) : (
                    <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {ACTION_LABELS[event.action] ?? event.action}
                      {failed && <span className="ml-1 font-normal text-destructive">(failed)</span>}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {actorOf(event)}
                      {detail && ` · ${detail}`}
                    </p>
                  </div>
                  <time
                    dateTime={event.createdAt}
                    title={formatDateTime(event.createdAt)}
                    className="shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground"
                  >
                    {formatRelative(event.createdAt)}
                  </time>
                </li>
              );
            })}
          </ol>
        </TableFrame>
      )}
      <PaginationBar meta={data?.meta} onPageChange={setPage} />
    </div>
  );
};
