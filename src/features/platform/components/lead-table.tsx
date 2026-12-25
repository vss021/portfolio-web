import { Copy } from "lucide-react";

import { PaginationBar } from "@/shared/components/pagination-bar";
import { TableFrame } from "@/shared/components/panel";
import { SortableHead } from "@/shared/components/sortable-head";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { formatDate, formatDateTime, formatRelative } from "@/shared/lib/format";
import type { Paginated } from "@/shared/types/api";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

import type { Lead } from "../api";
import { StageBadge } from "./badges";

/** Sort keys the backend allowlists for /admin/leads (first = default). */
export const LEAD_SORTS = [
  "-createdAt",
  "createdAt",
  "name",
  "-name",
  "-demo.scheduledAt",
  "demo.scheduledAt",
  "-updatedAt",
  "updatedAt",
] as const;
export type LeadSort = (typeof LEAD_SORTS)[number];

interface LeadTableProps {
  data: Paginated<Lead> | undefined;
  loading: boolean;
  fetching: boolean;
  error: unknown;
  sort: string;
  onSortChange: (sort: LeadSort) => void;
  onPageChange: (page: number) => void;
  onOpen: (lead: Lead) => void;
  onRetry: () => void;
  /** Search or a stage filter is active: an empty result means "no match", not "no leads". */
  filtered: boolean;
  onClearFilters: () => void;
}

/** Table view of leads: sortable, paginated, filtered by the page's toolbar. */
export const LeadTable = ({
  data,
  loading,
  fetching,
  error,
  sort,
  onSortChange,
  onPageChange,
  onOpen,
  onRetry,
  filtered,
  onClearFilters,
}: LeadTableProps) => {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (!data?.items.length) {
    return filtered ? (
      <EmptyState
        title="No leads match"
        description="Nothing matches this search or stage."
        action={
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        title="No leads yet"
        description="Requests from your booking page appear here. Share the booking link to get the first one."
      />
    );
  }

  const sortTo = (s: string) => onSortChange(s as LeadSort);

  return (
    <div className="grid gap-2">
      <TableFrame fetching={fetching}>
        <Table>
          <TableHeader>
            <TableRow>
              <SortableHead
                label="Prospect"
                field="name"
                firstDirection="asc"
                sort={sort}
                onSortChange={sortTo}
              />
              <TableHead>Stage</TableHead>
              <SortableHead
                label="Demo"
                field="demo.scheduledAt"
                sort={sort}
                onSortChange={sortTo}
                className="hidden lg:table-cell"
              />
              <SortableHead
                label="Requested"
                field="createdAt"
                sort={sort}
                onSortChange={sortTo}
                className="hidden md:table-cell"
              />
              <SortableHead
                label="Updated"
                field="updatedAt"
                sort={sort}
                onSortChange={sortTo}
                className="hidden xl:table-cell"
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((lead) => (
              // The name is a real button stretched over the row: keyboard and screen
              // reader users get one focusable, named control per lead.
              <TableRow key={lead._id} className="relative cursor-pointer">
                <TableCell>
                  {/* A table cell grows to fit its text, so truncating needs a maximum width. */}
                  <div className="max-w-[11rem] sm:max-w-xs xl:max-w-md">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      <button
                        type="button"
                        onClick={() => onOpen(lead)}
                        className="text-left [overflow-wrap:anywhere] before:absolute before:inset-0 before:content-[''] hover:underline focus-visible:outline-none focus-visible:before:ring-2 focus-visible:before:ring-inset focus-visible:before:ring-ring"
                      >
                        {lead.name}
                      </button>
                      {lead.flags.includes("possible_duplicate") && (
                        <Badge variant="outline" className="font-normal">
                          <Copy aria-hidden className="h-3 w-3" /> Duplicate?
                        </Badge>
                      )}
                    </p>
                    <p
                      title={`${lead.portfolioName} · ${lead.email}`}
                      className="truncate text-xs text-muted-foreground"
                    >
                      {lead.portfolioName} · {lead.email}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <StageBadge stage={lead.stage} />
                </TableCell>
                <TableCell className="hidden text-sm lg:table-cell">
                  {lead.demo?.scheduledAt ? formatDateTime(lead.demo.scheduledAt) : "—"}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                  {formatDate(lead.createdAt)}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
                  {formatRelative(lead.updatedAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableFrame>
      <PaginationBar meta={data.meta} onPageChange={onPageChange} />
    </div>
  );
};
