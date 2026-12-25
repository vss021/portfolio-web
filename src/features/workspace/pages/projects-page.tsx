import { Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { FilterBar, SearchInput } from "@/shared/components/filter-bar";
import { PageHeader } from "@/shared/components/page-header";
import { TableFrame } from "@/shared/components/panel";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useListParams } from "@/shared/hooks/use-list-params";
import { formatRelative, plural } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

import { type Project, useDeleteProjectMutation, useProjectsQuery, useUpdateProjectMutation } from "../api";
import { PublishSwitch, RowActions } from "../components/content-controls";
import { DragHandle, SortableArea, TruncatedNotice } from "../components/reorder";
import { ReadOnlyNote } from "../components/workspace-access";
import { type MoveActions, sortableClasses, useReorder, useSortableItem } from "../hooks/use-reorder";
import { useWorkspaceAccess } from "../hooks/use-workspace-access";

/** One fixed order: the list is arranged by hand. */
const SORTS = ["sortOrder"] as const;

const SEARCH_BLOCKS_REORDER = "Clear the search to reorder: the order applies to the whole list.";

const ProjectRow = ({
  project,
  writable,
  canDrag,
  move,
}: {
  project: Project;
  writable: boolean;
  /** False while a search narrows the list. */
  canDrag: boolean;
  move?: MoveActions;
}) => {
  const navigate = useNavigate();
  const [update] = useUpdateProjectMutation();
  const [remove] = useDeleteProjectMutation();
  const sortable = useSortableItem(project._id, !writable || !canDrag);

  return (
    <TableRow
      ref={sortable.setNodeRef}
      style={sortable.style}
      className={cn("bg-card", sortableClasses(sortable))}
    >
      {writable && (
        <TableCell className="w-8 pr-0">
          <DragHandle
            label={project.title}
            handleProps={sortable.handleProps}
            disabled={!canDrag}
            disabledReason={SEARCH_BLOCKS_REORDER}
          />
        </TableCell>
      )}
      <TableCell>
        <div className="flex items-center gap-3">
          <img
            src={project.projectBanner.url}
            alt=""
            width={64}
            height={40}
            loading="lazy"
            decoding="async"
            className="h-10 w-16 shrink-0 rounded-md border bg-muted object-cover"
          />
          {/* A table cell grows to fit its text, so truncating needs a maximum width. */}
          <div className="min-w-0 max-w-[9rem] sm:max-w-xs xl:max-w-md">
            <Link
              to={`/dashboard/projects/${project._id}`}
              title={project.title}
              className="block truncate font-medium hover:underline"
            >
              {project.title}
            </Link>
            <p className="truncate font-code text-xs text-muted-foreground">/project/{project.slug}</p>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden md:table-cell">{project.stack}</TableCell>
      <TableCell>
        <PublishSwitch
          label={project.title}
          status={project.status}
          disabled={!writable}
          onChange={(status) => update({ id: project._id, body: { status } }).unwrap()}
        />
      </TableCell>
      <TableCell className="hidden text-muted-foreground lg:table-cell">
        {formatRelative(project.updatedAt)}
      </TableCell>
      <TableCell>
        <RowActions
          name={project.title}
          readOnly={!writable}
          move={canDrag ? move : undefined}
          onView={() => navigate(`/dashboard/projects/${project._id}`)}
          onEdit={() => navigate(`/dashboard/projects/${project._id}?edit=1`)}
          onDelete={() => remove(project._id).unwrap()}
        />
      </TableCell>
    </TableRow>
  );
};

export const ProjectsPage = () => {
  const { search, setSearch, q, sort } = useListParams({ sorts: SORTS });
  // Same order as the public site, so what you arrange here is what visitors see.
  const { data, isLoading, isFetching, error, refetch } = useProjectsQuery({ q, sort });
  const { writable, reason } = useWorkspaceAccess();
  const reorder = useReorder("projects", data?.items);
  const canDrag = !q;
  const labelOf = (id: string) => reorder.items.find((p) => p._id === id)?.title ?? "project";

  const newProject = (
    <Button asChild={writable} disabled={!writable} title={reason}>
      {writable ? (
        <Link to="/dashboard/projects/new">
          <Plus /> New project
        </Link>
      ) : (
        <span>
          <Plus /> New project
        </span>
      )}
    </Button>
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Projects"
        description="Drafts stay private until you publish them. Drag projects to set the order visitors see; the first is featured."
        actions={newProject}
      />
      <ReadOnlyNote />

      <FilterBar count={data && plural(data.meta.total, "project")}>
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search projects"
          placeholder="Search title, stack or technology…"
        />
      </FilterBar>
      {data && <TruncatedNotice shown={data.items.length} total={data.meta.total} />}
      {q && writable && data?.items.length ? (
        <p className="text-xs text-muted-foreground">{SEARCH_BLOCKS_REORDER}</p>
      ) : null}

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          title={q ? "No matching projects" : "No projects yet"}
          description={
            q
              ? "Try another word, or clear the search."
              : "Add your first project to show it on your portfolio."
          }
          action={
            q ? (
              <Button variant="outline" onClick={() => setSearch("")}>
                Clear search
              </Button>
            ) : (
              writable && newProject
            )
          }
        />
      ) : (
        <SortableArea
          enabled={writable && canDrag}
          labelOf={labelOf}
          onMove={(a, o) => void reorder.moveTo(a, o)}
        >
          <TableFrame fetching={isFetching}>
            <Table>
              <TableHeader>
                <TableRow>
                  {writable && (
                    <TableHead className="w-8 pr-0">
                      <span className="sr-only">Order</span>
                    </TableHead>
                  )}
                  <TableHead>Project</TableHead>
                  <TableHead className="hidden md:table-cell">Stack</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Updated</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reorder.items.map((project) => (
                  <ProjectRow
                    key={project._id}
                    project={project}
                    writable={writable}
                    canDrag={canDrag}
                    move={reorder.moveActions(project._id)}
                  />
                ))}
              </TableBody>
            </Table>
          </TableFrame>
        </SortableArea>
      )}
    </div>
  );
};
