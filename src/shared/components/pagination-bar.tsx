import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";

import { formatNumber } from "@/shared/lib/format";
import type { PaginationMeta } from "@/shared/types/api";
import { Button } from "@/shared/ui/button";

interface PaginationBarProps {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
}

/**
 * "Showing 26–50 of 132" + previous/next. If the current page no longer
 * exists (the last item on it was deleted), it moves back to the last page
 * instead of showing "Showing 21–20 of 20" over an empty list.
 */
export const PaginationBar = ({ meta, onPageChange }: PaginationBarProps) => {
  const overshoot = meta && meta.page > 1 && meta.page > meta.totalPages ? Math.max(1, meta.totalPages) : 0;
  useEffect(() => {
    if (overshoot) onPageChange(overshoot);
  }, [overshoot, onPageChange]);

  // One page: nothing to page through (the list header already shows the count).
  if (!meta || meta.total === 0 || (!meta.hasPrevPage && !meta.hasNextPage)) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="flex items-center justify-between gap-4 pt-2 text-sm text-muted-foreground">
      <span className="tabular-nums">
        Showing {formatNumber(from)}–{formatNumber(to)} of {formatNumber(meta.total)}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!meta.hasPrevPage}
          onClick={() => onPageChange(meta.page - 1)}
        >
          <ChevronLeft /> Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!meta.hasNextPage}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Next <ChevronRight />
        </Button>
      </div>
    </div>
  );
};
