import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Clock,
  ExternalLink,
  Link2,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";

import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/shared/api/errors";
import { PageHeader } from "@/shared/components/page-header";
import { DetailList, Panel, PanelEmpty, PanelList, PanelRow } from "@/shared/components/panel";
import { StatGrid, StatTile } from "@/shared/components/stat-grid";
import { formatRelative } from "@/shared/lib/format";
import type { ContentStatus } from "@/shared/types/api";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/misc";

import {
  useCodingPlatformsQuery,
  useMessagesQuery,
  useProfileQuery,
  useProjectsQuery,
  useSkillsQuery,
  useTenantKeysQuery,
  useTimelinesQuery,
  useToolsQuery,
} from "../api";

/** Published vs drafts; `total` is the server's count, so nothing beyond a page is missed. */
const countStatus = (list: { items: { status: ContentStatus }[]; meta: { total: number } } | undefined) => {
  const published = list?.items.filter((i) => i.status === "published").length ?? 0;
  return { published, drafts: Math.max((list?.meta.total ?? 0) - published, 0) };
};
const draftHint = (drafts: number) =>
  drafts > 0 ? `published · ${drafts} draft${drafts > 1 ? "s" : ""}` : "published";

/** Nothing to show yet, and no error: the first load, or a retry after a failure. */
const isPending = (query: { data?: unknown; isError: boolean }) => query.data === undefined && !query.isError;
/** Failed with nothing to fall back on (a failed refresh keeps showing the last data). */
const hasFailed = (query: { data?: unknown; isError: boolean }) => query.data === undefined && query.isError;

interface Todo {
  label: string;
  detail: string;
  to: string;
}

/** Client Admin home: what's live, what needs doing, and how the site is connected. */
export const WorkspaceOverviewPage = () => {
  const { user, tenant } = useSession();
  const profile = useProfileQuery();
  const projects = useProjectsQuery();
  const skills = useSkillsQuery();
  const timelines = useTimelinesQuery();
  const tools = useToolsQuery();
  const platforms = useCodingPlatformsQuery();
  const unread = useMessagesQuery({ isRead: false, limit: 5 });
  const keys = useTenantKeysQuery();
  const activeKey = keys.data?.find((k) => k.status === "active");
  // The client's own site, never this platform's "/": the first allowed origin is where their site lives.
  const siteUrl = activeKey?.allowedOrigins[0];

  const stats = {
    projects: countStatus(projects.data),
    skills: countStatus(skills.data),
    timeline: countStatus(timelines.data),
    tools: countStatus(tools.data),
    platforms: countStatus(platforms.data),
  };
  const contentQueries = [projects, skills, timelines, tools, platforms];
  const failed = [profile, ...contentQueries, unread, keys].filter(hasFailed);
  const retryFailed = () => failed.forEach((query) => void query.refetch());
  const contentLoaded = contentQueries.every((query) => query.data !== undefined);

  const unreadTotal = unread.data?.meta.total ?? 0;
  const drafts = Object.values(stats).reduce((n, s) => n + s.drafts, 0);

  // Derived next steps, so the overview says what to do rather than just reporting numbers.
  const todos: Todo[] = [
    unreadTotal > 0 && {
      label: `Reply to ${unreadTotal} message${unreadTotal > 1 ? "s" : ""}`,
      detail: "Visitors are waiting on an answer.",
      to: "/dashboard/messages",
    },
    // Only from loaded data: a failed request must not read as "missing".
    profile.data &&
      !profile.data.resume?.url && {
        label: "Upload your resume",
        detail: "Recruiters look for the View resume button first.",
        to: "/dashboard/profile",
      },
    profile.data &&
      !profile.data.avatar?.url && {
        label: "Add a profile photo",
        detail: "Shown on your portfolio's intro.",
        to: "/dashboard/profile",
      },
    keys.data &&
      !activeKey && {
        label: "Connect your site",
        detail: "Create a key so your site can show your published content.",
        to: "/dashboard/site-connection",
      },
    stats.projects.drafts > 0 && {
      label: `Publish or finish ${stats.projects.drafts} draft project${stats.projects.drafts > 1 ? "s" : ""}`,
      detail: "Drafts stay hidden from your public site.",
      to: "/dashboard/projects",
    },
  ].filter(Boolean) as Todo[];
  const todoQueries = [profile, unread, projects, keys];
  const loadingTodos = todoQueries.some(isPending);
  const todosIncomplete = todoQueries.some(hasFailed);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Welcome back, ${user?.fullName.split(" ")[0] ?? ""}`}
        description={
          !contentLoaded
            ? "What's live on your portfolio, and what needs your attention."
            : drafts > 0
              ? `${drafts} item${drafts > 1 ? "s are" : " is"} still in drafts and hidden from visitors.`
              : "Everything you've added is live on your portfolio."
        }
        actions={
          siteUrl ? (
            <Button asChild variant="outline">
              <a href={siteUrl} target="_blank" rel="noreferrer">
                <ExternalLink /> View your site
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </Button>
          ) : (
            keys.data && (
              <Button asChild variant="outline">
                <Link to="/dashboard/site-connection">
                  <Link2 /> Connect your site
                </Link>
              </Button>
            )
          )
        }
      />

      {failed.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-warning/40 bg-warning-subtle p-3 text-sm"
        >
          <AlertTriangle aria-hidden className="h-4 w-4 shrink-0 text-warning" />
          <p className="min-w-0 flex-1">
            Some of this page couldn&apos;t load, so it may be incomplete. {getErrorMessage(failed[0]?.error)}
          </p>
          <Button variant="outline" size="sm" onClick={retryFailed}>
            Try again
          </Button>
        </div>
      )}

      <StatGrid>
        <StatTile
          label="Projects"
          to="/dashboard/projects"
          icon={Briefcase}
          value={stats.projects.published}
          hint={draftHint(stats.projects.drafts)}
          loading={isPending(projects)}
          failed={hasFailed(projects)}
        />
        <StatTile
          label="Skills"
          to="/dashboard/skills"
          icon={Sparkles}
          value={stats.skills.published}
          hint={draftHint(stats.skills.drafts)}
          loading={isPending(skills)}
          failed={hasFailed(skills)}
        />
        <StatTile
          label="Timeline entries"
          to="/dashboard/timeline"
          icon={Clock}
          value={stats.timeline.published}
          hint={draftHint(stats.timeline.drafts)}
          loading={isPending(timelines)}
          failed={hasFailed(timelines)}
        />
        <StatTile
          label="Tools"
          to="/dashboard/tools"
          icon={Wrench}
          value={stats.tools.published}
          hint={draftHint(stats.tools.drafts)}
          loading={isPending(tools)}
          failed={hasFailed(tools)}
        />
      </StatGrid>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel
          flush
          title="Unread messages"
          description={
            isPending(unread)
              ? "Checking your inbox…"
              : hasFailed(unread)
                ? undefined
                : `${unreadTotal} waiting for a reply`
          }
          action={
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard/messages">
                Open inbox <ArrowRight />
              </Link>
            </Button>
          }
        >
          {isPending(unread) ? (
            <div className="grid gap-2 p-[var(--card-pad)]">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : !unread.data ? (
            <PanelEmpty>Couldn&apos;t load your messages.</PanelEmpty>
          ) : !unread.data.items.length ? (
            <PanelEmpty>You&apos;re all caught up.</PanelEmpty>
          ) : (
            <PanelList>
              {unread.data.items.map((m) => (
                <PanelRow
                  key={m._id}
                  to={`/dashboard/messages?filter=unread&message=${m._id}`}
                  highlight
                  title={m.subject}
                  meta={`${m.senderName} · ${m.message}`}
                  aside={formatRelative(m.createdAt)}
                />
              ))}
            </PanelList>
          )}
        </Panel>

        <div className="grid content-start gap-6">
          <Panel flush title="Needs attention">
            {loadingTodos ? (
              <div className="p-[var(--card-pad)]">
                <Skeleton className="h-12" />
              </div>
            ) : todos.length === 0 ? (
              <PanelEmpty>
                {todosIncomplete
                  ? "Couldn't check what needs doing."
                  : "Nothing to do. Your portfolio is complete."}
              </PanelEmpty>
            ) : (
              <PanelList>
                {todos.map((t) => (
                  <PanelRow
                    key={t.label}
                    to={t.to}
                    title={t.label}
                    meta={t.detail}
                    aside={<ArrowRight aria-hidden className="h-4 w-4" />}
                  />
                ))}
              </PanelList>
            )}
          </Panel>

          <Panel
            title="Site connection"
            description="Your site reads published content with a publishable key."
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/dashboard/site-connection">
                  Manage <ArrowRight />
                </Link>
              </Button>
            }
          >
            <DetailList
              items={[
                {
                  label: "Workspace",
                  value: (
                    <Badge
                      variant={tenant?.status === "active" ? "success" : "warning"}
                      className="capitalize"
                    >
                      {tenant?.status ?? "unknown"}
                    </Badge>
                  ),
                },
                {
                  label: "Active key",
                  value: (
                    <code className="font-code text-xs">
                      {activeKey ? `pk_${activeKey.keyId}_…` : keys.data ? "None" : "—"}
                    </code>
                  ),
                },
                { label: "Last used", value: formatRelative(activeKey?.lastUsedAt) },
              ]}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
};
