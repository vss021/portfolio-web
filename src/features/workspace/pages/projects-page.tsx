import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { PageHeader } from "@/shared/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { formatRelative } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

import { useDeleteProjectMutation, useProjectsQuery, useUpdateProjectMutation } from "../api";
import { PublishSwitch, RowActions } from "../components/content-controls";

export const ProjectsPage = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const q = useDebounce(search);
  const { data, isLoading, isFetching, error, refetch } = useProjectsQuery({ q, sort: "-createdAt" });
  const [update] = useUpdateProjectMutation();
  const [remove] = useDeleteProjectMutation();

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Projects"
        description="Drafts stay private until you publish them."
        actions={
          <Button asChild>
            <Link to="/dashboard/projects/new">
              <Plus /> New project
            </Link>
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title, stack or technology…"
          className="pl-9"
          aria-label="Search projects"
        />
      </div>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          title={q ? "No matching projects" : "No projects yet"}
          description={q ? "Try another search." : "Add your first project to show it on your portfolio."}
          action={
            !q && (
              <Button asChild>
                <Link to="/dashboard/projects/new">
                  <Plus /> New project
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <Card className={isFetching ? "opacity-70 transition-opacity" : undefined}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead className="hidden md:table-cell">Stack</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((project) => (
                <TableRow key={project._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={project.projectBanner.url}
                        alt=""
                        className="h-10 w-16 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{project.title}</p>
                        <p className="truncate text-xs text-muted-foreground">/project/{project.slug}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{project.stack}</TableCell>
                  <TableCell>
                    <PublishSwitch
                      label={project.title}
                      status={project.status}
                      onChange={(status) => update({ id: project._id, body: { status } }).unwrap()}
                    />
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {formatRelative(project.updatedAt)}
                  </TableCell>
                  <TableCell>
                    <RowActions
                      name={project.title}
                      onView={() => navigate(`/dashboard/projects/${project._id}`)}
                      onEdit={() => navigate(`/dashboard/projects/${project._id}?edit=1`)}
                      onDelete={() => remove(project._id).unwrap()}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};
