import { ArrowRight, Building2, Inbox, Rocket, Workflow } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/shared/components/page-header";
import { Panel, PanelEmpty, PanelList, PanelRow } from "@/shared/components/panel";
import { StatGrid, StatTile } from "@/shared/components/stat-grid";
import { ErrorState } from "@/shared/components/states";
import { formatDateTime, formatNumber, formatRelative, plural } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/misc";

import { type TenantStatus, usePlatformDashboardQuery } from "../api";
import { StageBadge, TenantStatusBadge } from "../components/badges";

const ListSkeleton = () => (
  <div className="grid gap-2 p-[var(--card-pad)]">
    <Skeleton className="h-10" />
    <Skeleton className="h-10" />
  </div>
);

/** Super Admin home: pipeline health, upcoming demos and tenant counts (no tenant content). */
export const PlatformOverviewPage = () => {
  const { data, isLoading, error, refetch } = usePlatformDashboardQuery();
  const c = data?.leads.counts;

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const tenantRows = data ? (Object.entries(data.tenants) as [TenantStatus, number][]) : [];
  const tenantTotal = tenantRows.reduce((n, [, count]) => n + count, 0);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Platform overview"
        description="Onboarding pipeline and tenant health. Tenant content stays private to each client."
        actions={
          <Button asChild>
            <Link to="/dashboard/onboarding">
              Open onboarding <ArrowRight />
            </Link>
          </Button>
        }
      />

      <StatGrid>
        <StatTile
          label="New requests"
          value={c?.new_request}
          hint="Waiting for first contact"
          icon={Inbox}
          to="/dashboard/onboarding?view=table&stage=new_request"
          loading={isLoading}
        />
        <StatTile
          label="In progress"
          // Approved leads are counted once, under "Awaiting acceptance".
          value={c && c.contacted + c.demo}
          hint={
            c
              ? `${formatNumber(c.contacted)} contacted · ${formatNumber(c.demo)} in demo`
              : "Contacted or in demo"
          }
          icon={Workflow}
          to="/dashboard/onboarding"
          loading={isLoading}
        />
        <StatTile
          label="Awaiting acceptance"
          value={c?.approved}
          hint="Invitation sent to the client"
          icon={Rocket}
          to="/dashboard/onboarding?view=table&stage=approved"
          loading={isLoading}
        />
        <StatTile
          label="Live tenants"
          value={data?.tenants.active}
          hint={data ? `of ${plural(tenantTotal, "workspace")}` : undefined}
          icon={Building2}
          to="/dashboard/tenants"
          loading={isLoading}
        />
      </StatGrid>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel flush title="Upcoming demos" description="Scheduled calls, soonest first.">
          {isLoading ? (
            <ListSkeleton />
          ) : !data?.leads.upcomingDemos.length ? (
            <PanelEmpty>No demos scheduled.</PanelEmpty>
          ) : (
            <PanelList>
              {data.leads.upcomingDemos.map((lead) => (
                <PanelRow
                  key={lead._id}
                  to={`/dashboard/onboarding?lead=${lead._id}`}
                  title={lead.name}
                  meta={lead.portfolioName}
                  aside={<span className="text-foreground">{formatDateTime(lead.demo?.scheduledAt)}</span>}
                />
              ))}
            </PanelList>
          )}
        </Panel>

        <Panel
          flush
          title="Tenants by status"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard/tenants">
                All tenants <ArrowRight />
              </Link>
            </Button>
          }
        >
          {isLoading ? (
            <ListSkeleton />
          ) : (
            <PanelList>
              {tenantRows.map(([status, count]) => (
                <PanelRow
                  key={status}
                  to={`/dashboard/tenants?status=${status}`}
                  title={<TenantStatusBadge status={status} />}
                  aside={
                    <span className="font-medium tabular-nums text-foreground">{formatNumber(count)}</span>
                  }
                />
              ))}
            </PanelList>
          )}
        </Panel>
      </div>

      <Panel
        flush
        title="Latest booking requests"
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/dashboard/onboarding?view=table">
              View all <ArrowRight />
            </Link>
          </Button>
        }
      >
        {isLoading ? (
          <ListSkeleton />
        ) : !data?.leads.recent.length ? (
          <PanelEmpty>No requests yet. Share your /booking link to get the first one.</PanelEmpty>
        ) : (
          <PanelList>
            {data.leads.recent.map((lead) => (
              <PanelRow
                key={lead._id}
                to={`/dashboard/onboarding?lead=${lead._id}`}
                highlight={lead.stage === "new_request"}
                title={lead.name}
                meta={lead.portfolioName}
                aside={
                  <>
                    <StageBadge stage={lead.stage} />
                    <span className="hidden w-24 text-right text-xs sm:inline">
                      {formatRelative(lead.createdAt)}
                    </span>
                  </>
                }
              />
            ))}
          </PanelList>
        )}
      </Panel>
    </div>
  );
};
