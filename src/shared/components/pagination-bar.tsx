import { ChevronLeft, ChevronRight } from "lucide-react";

import type { PaginationMeta } from "@/shared/types/api";
import { Button } from "@/shared/ui/button";

interface PaginationBarProps {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
}

/** "Showing 26–50 of 132" + previous/next. */
export const PaginationBar = ({ meta, onPageChange }: PaginationBarProps) => {
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="flex items-center justify-between gap-4 pt-2 text-sm text-muted-foreground">
      <span>
        Showing {from}–{to} of {meta.total}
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
