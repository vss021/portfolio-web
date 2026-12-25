import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { formatNumber } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/misc";

/**
 * Key numbers as one strip with hairline dividers instead of a row of
 * separate cards: easier to compare at a glance, less visual noise.
 */
export const StatGrid = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div
    className={cn(
      "grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4",
      className,
    )}
  >
    {children}
  </div>
);

interface StatTileProps {
  label: string;
  value: number | string | undefined;
  /** One short line under the number, e.g. "2 drafts". */
  hint?: ReactNode;
  icon?: LucideIcon;
  /** The tile links to the list it counts. */
  to?: string;
  loading?: boolean;
  /** The number couldn't be loaded: shows "—", never a misleading 0. */
  failed?: boolean;
}

export const StatTile = ({ label, value, hint, icon: Icon, to, loading, failed }: StatTileProps) => {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        {Icon && <Icon aria-hidden className="h-4 w-4 text-muted-foreground" />}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-14" />
      ) : (
        <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
          {failed ? "—" : typeof value === "string" ? value : formatNumber(value ?? 0)}
        </p>
      )}
      {(failed || hint) && !loading && (
        <p className="mt-1 text-xs text-muted-foreground">{failed ? "Couldn’t load" : hint}</p>
      )}
    </>
  );
  const base = "block bg-card p-[var(--card-pad)]";
  return to ? (
    <Link
      to={to}
      className={cn(
        base,
        "transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={base}>{body}</div>
  );
};
