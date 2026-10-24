import { ArrowUpDown, Copy } from "lucide-react";

import { PaginationBar } from "@/shared/components/pagination-bar";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { formatDate, formatDateTime, formatRelative } from "@/shared/lib/format";
import type { Paginated } from "@/shared/types/api";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

import type { Lead } from "../api";
import { StageBadge } from "./badges";

interface LeadTableProps {
  data: Paginated<Lead> | undefined;
  loading: boolean;
  fetching: boolean;
  error: unknown;
  sort: string;
  onSortChange: (sort: string) => void;
  onPageChange: (page: number) => void;
  onOpen: (lead: Lead) => void;
  onRetry: () => void;
}

const SortHeader = ({
  label,
  field,
  sort,
  onSortChange,
}: {
  label: string;
  field: string;
  sort: string;
  onSortChange: (s: string) => void;
}) => {
  const active = sort.replace(/^-/, "") === field;
  const desc = sort.startsWith("-");
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8"
      onClick={() => onSortChange(active && desc ? field : `-${field}`)}
      aria-label={`Sort by ${label}`}
    >
      {label}
      <ArrowUpDown className={active ? "text-foreground" : "text-muted-foreground/50"} />
    </Button>
  );
};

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
}: LeadTableProps) => {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (!data?.items.length) {
    return (
      <EmptyState title="No leads match" description="Change the filters, or share your booking link." />
    );
  }

  return (
    <div className="grid gap-2">
      <Card className={fetching ? "opacity-70 transition-opacity" : undefined}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <SortHeader label="Prospect" field="name" sort={sort} onSortChange={onSortChange} />
              </TableHead>
              <TableHead>Stage</TableHead>
              <TableHead className="hidden lg:table-cell">
                <SortHeader label="Demo" field="demo.scheduledAt" sort={sort} onSortChange={onSortChange} />
              </TableHead>
              <TableHead className="hidden md:table-cell">
                <SortHeader label="Requested" field="createdAt" sort={sort} onSortChange={onSortChange} />
              </TableHead>
              <TableHead className="hidden xl:table-cell">
                <SortHeader label="Updated" field="updatedAt" sort={sort} onSortChange={onSortChange} />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((lead) => (
              <TableRow
                key={lead._id}
                tabIndex={0}
                onClick={() => onOpen(lead)}
                onKeyDown={(e) => e.key === "Enter" && onOpen(lead)}
                className="cursor-pointer"
              >
                <TableCell>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      {lead.name}
                      {lead.flags.includes("possible_duplicate") && (
                        <Badge variant="outline" className="font-normal">
                          <Copy className="h-3 w-3" /> Duplicate?
                        </Badge>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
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
      </Card>
      <PaginationBar meta={data.meta} onPageChange={onPageChange} />
    </div>
  );
};
