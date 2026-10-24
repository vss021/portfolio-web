import { Briefcase, Clock, ExternalLink, KeyRound, Mail, Sparkles, Wrench } from "lucide-react";
import { Link } from "react-router-dom";

import { useSession } from "@/features/auth";
import { PageHeader } from "@/shared/components/page-header";
import { formatRelative } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/misc";

import {
  useMessagesQuery,
  useProjectsQuery,
  useSkillsQuery,
  useTenantKeysQuery,
  useTimelinesQuery,
  useToolsQuery,
} from "../api";

interface StatProps {
  label: string;
  to: string;
  icon: React.ElementType;
  items?: { status: string }[] | undefined;
  loading: boolean;
}

const ContentStat = ({ label, to, icon: Icon, items, loading }: StatProps) => {
  const published = items?.filter((i) => i.status === "published").length ?? 0;
  const drafts = (items?.length ?? 0) - published;
  return (
    <Link to={to}>
      <Card className="transition-colors hover:border-primary/50">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardDescription>{label}</CardDescription>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <>
              <p className="text-3xl font-semibold">{published}</p>
              <p className="text-xs text-muted-foreground">
                published{drafts > 0 && ` · ${drafts} draft${drafts > 1 ? "s" : ""}`}
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </Link>
  );
};

/** Client Admin home: what's live, what's pending, and how the site is connected. */
export const WorkspaceOverviewPage = () => {
  const { user, tenant } = useSession();
  const projects = useProjectsQuery();
  const skills = useSkillsQuery();
  const timelines = useTimelinesQuery();
  const tools = useToolsQuery();
  const unread = useMessagesQuery({ isRead: false, limit: 5 });
  const keys = useTenantKeysQuery();
  const activeKey = keys.data?.find((k) => k.status === "active");

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Welcome back, ${user?.fullName.split(" ")[0] ?? ""}`}
        description={tenant ? `Workspace: ${tenant.name}` : undefined}
        actions={
          <Button asChild variant="outline">
            <a href="/" target="_blank" rel="noreferrer">
              <ExternalLink /> View public site
            </a>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ContentStat
          label="Projects"
          to="/dashboard/projects"
          icon={Briefcase}
          items={projects.data?.items}
          loading={projects.isLoading}
        />
        <ContentStat
          label="Skills"
          to="/dashboard/skills"
          icon={Sparkles}
          items={skills.data?.items}
          loading={skills.isLoading}
        />
        <ContentStat
          label="Timeline"
          to="/dashboard/timeline"
          icon={Clock}
          items={timelines.data?.items}
          loading={timelines.isLoading}
        />
        <ContentStat
          label="Tools"
          to="/dashboard/tools"
          icon={Wrench}
          items={tools.data?.items}
          loading={tools.isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-4 w-4" /> Unread messages
              </CardTitle>
              <CardDescription>{unread.data?.meta.total ?? 0} waiting for a reply</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard/messages">Open inbox</Link>
            </Button>
          </CardHeader>
          <CardContent className="grid gap-3">
            {unread.isLoading && <Skeleton className="h-16" />}
            {unread.data?.items.length === 0 && (
              <p className="text-sm text-muted-foreground">You're all caught up.</p>
            )}
            {unread.data?.items.map((m) => (
              <div key={m._id} className="flex items-start justify-between gap-4 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{m.subject}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {m.senderName} · {m.message}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(m.createdAt)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" /> Site connection
            </CardTitle>
            <CardDescription>Your frontend reads published content with a publishable key.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Workspace status</span>
              <Badge variant={tenant?.status === "active" ? "success" : "warning"}>{tenant?.status}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Active key</span>
              <code className="text-xs">{activeKey ? `pk_${activeKey.keyId}_…` : "none"}</code>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Last used</span>
              <span>{formatRelative(activeKey?.lastUsedAt)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Keys are shown in full only once. Ask the platform team to rotate a key if it leaked.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
