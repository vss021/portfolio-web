import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { TableHead } from "@/shared/ui/table";

interface SortableHeadProps {
  label: string;
  /** Server sort field (without "-"). */
  field: string;
  /** Current sort, e.g. "-createdAt". */
  sort: string;
  onSortChange: (sort: string) => void;
  /** First click sorts descending (dates, counts) or ascending (names). */
  firstDirection?: "asc" | "desc";
  className?: string;
}

/**
 * A sortable column header: announces its state with aria-sort and shows the
 * direction, not just that the column is sortable.
 */
export const SortableHead = ({
  label,
  field,
  sort,
  onSortChange,
  firstDirection = "desc",
  className,
}: SortableHeadProps) => {
  const active = sort.replace(/^-/, "") === field;
  const desc = sort.startsWith("-");
  const direction = active ? (desc ? "descending" : "ascending") : "none";
  const next = active ? (desc ? field : `-${field}`) : firstDirection === "desc" ? `-${field}` : field;
  const Icon = !active ? ArrowUpDown : desc ? ArrowDown : ArrowUp;

  return (
    <TableHead aria-sort={direction} className={className}>
      <button
        type="button"
        onClick={() => onSortChange(next)}
        className={cn(
          "-ml-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          active && "text-foreground",
        )}
      >
        {label}
        <Icon aria-hidden className={cn("h-3.5 w-3.5", !active && "opacity-50")} />
      </button>
    </TableHead>
  );
};
