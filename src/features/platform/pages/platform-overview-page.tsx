import { ArrowRight, Building2, CalendarClock, Inbox, Rocket, Workflow } from "lucide-react";
import { Link } from "react-router-dom";

import { useSession } from "@/features/auth";
import { PageHeader } from "@/shared/components/page-header";
import { ErrorState } from "@/shared/components/states";
import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/misc";

import { usePlatformDashboardQuery } from "../api";
import { StageBadge, TenantStatusBadge } from "../components/badges";

const Kpi = ({
  label,
  value,
  icon: Icon,
  to,
  loading,
}: {
  label: string;
  value: number | undefined;
  icon: React.ElementType;
  to: string;
  loading: boolean;
}) => (
  <Link to={to}>
    <Card className="transition-colors hover:border-primary/50">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardDescription>{label}</CardDescription>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-12" /> : <p className="text-3xl font-semibold">{value ?? 0}</p>}
      </CardContent>
    </Card>
  </Link>
);

/** Super Admin home: pipeline health, upcoming demos and tenant counts (no tenant content). */
export const PlatformOverviewPage = () => {
  const { user } = useSession();
  const { data, isLoading, error, refetch } = usePlatformDashboardQuery();
  const c = data?.leads.counts;

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Platform overview`}
        description={`Signed in as ${user?.fullName ?? ""} (Super Admin)`}
        actions={
          <Button asChild>
            <Link to="/dashboard/onboarding">
              Open onboarding <ArrowRight />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="New requests"
          value={c?.new_request}
          icon={Inbox}
          to="/dashboard/onboarding?view=table&stage=new_request"
          loading={isLoading}
        />
        <Kpi
          label="In progress"
          value={c && c.contacted + c.demo + c.approved}
          icon={Workflow}
          to="/dashboard/onboarding"
          loading={isLoading}
        />
        <Kpi
          label="Awaiting client acceptance"
          value={c?.approved}
          icon={Rocket}
          to="/dashboard/onboarding?view=table&stage=approved"
          loading={isLoading}
        />
        <Kpi
          label="Live tenants"
          value={data?.tenants.active}
          icon={Building2}
          to="/dashboard/tenants"
          loading={isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4" /> Upcoming demos
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {isLoading && <Skeleton className="h-20" />}
            {data?.leads.upcomingDemos.length === 0 && (
              <p className="text-sm text-muted-foreground">No demos scheduled.</p>
            )}
            {data?.leads.upcomingDemos.map((lead) => (
              <Link
                key={lead._id}
                to={`/dashboard/onboarding?lead=${lead._id}`}
                className="flex items-center justify-between gap-4 rounded-md border p-3 hover:bg-muted/50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{lead.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{lead.portfolioName}</p>
                </div>
                <span className="shrink-0 text-sm">{formatDateTime(lead.demo?.scheduledAt)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tenants by status</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {isLoading && <Skeleton className="h-24" />}
            {data &&
              (Object.entries(data.tenants) as [keyof typeof data.tenants, number][]).map(
                ([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <TenantStatusBadge status={status} />
                    <span className="font-medium">{count}</span>
                  </div>
                ),
              )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Latest booking requests</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {isLoading && <Skeleton className="h-20" />}
          {data?.leads.recent.length === 0 && (
            <p className="text-sm text-muted-foreground">No requests yet. Share your /booking link.</p>
          )}
          {data?.leads.recent.map((lead) => (
            <Link
              key={lead._id}
              to={`/dashboard/onboarding?lead=${lead._id}`}
              className="flex items-center justify-between gap-4 rounded-md border p-3 hover:bg-muted/50"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{lead.name}</p>
                <p className="truncate text-sm text-muted-foreground">{lead.portfolioName}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <StageBadge stage={lead.stage} />
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {formatRelative(lead.createdAt)}
                </span>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
