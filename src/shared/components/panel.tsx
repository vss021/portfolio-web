import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { cn } from "@/shared/lib/utils";

interface PanelProps {
  title: ReactNode;
  description?: ReactNode;
  /** Right side of the header, e.g. a "View all" link. */
  action?: ReactNode;
  /** No body padding: for lists and tables that run edge to edge. */
  flush?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * A titled block on a dashboard page. One container style for every
 * overview widget, so pages differ by content, not by chrome. Padding follows
 * the density preference (--card-pad).
 */
export const Panel = ({ title, description, action, flush, className, children }: PanelProps) => (
  <section className={cn("flex min-w-0 flex-col rounded-lg border bg-card", className)}>
    <header className="flex items-start justify-between gap-4 border-b px-[var(--card-pad)] py-3.5">
      <div className="min-w-0 space-y-0.5">
        <h2 className="font-semibold leading-tight">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="-my-1 shrink-0">{action}</div>}
    </header>
    <div className={cn("flex-1", !flush && "p-[var(--card-pad)]")}>{children}</div>
  </section>
);

/** Rows inside a flush Panel: divided lines, not boxes inside a box. */
export const PanelList = ({ children, className }: { children: ReactNode; className?: string }) => (
  <ul className={cn("divide-y", className)}>{children}</ul>
);

interface PanelRowProps {
  title: ReactNode;
  meta?: ReactNode;
  /** Right-aligned: a date, badge or count. */
  aside?: ReactNode;
  /** Makes the whole row a link. */
  to?: string;
  /** Visually marks rows that need attention (e.g. unread). */
  highlight?: boolean;
}

export const PanelRow = ({ title, meta, aside, to, highlight }: PanelRowProps) => {
  const body = (
    <>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate", highlight ? "font-semibold" : "font-medium")}>{title}</p>
        {meta && <p className="truncate text-sm text-muted-foreground">{meta}</p>}
      </div>
      {aside && <div className="flex shrink-0 items-center gap-3 text-sm text-muted-foreground">{aside}</div>}
    </>
  );
  const base = cn(
    "relative flex items-center gap-4 px-[var(--card-pad)] py-3",
    highlight &&
      "before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary",
  );
  return (
    <li>
      {to ? (
        <Link
          to={to}
          className={cn(
            base,
            "transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          )}
        >
          {body}
        </Link>
      ) : (
        <div className={base}>{body}</div>
      )}
    </li>
  );
};

/** A quiet "nothing here" line for inside a panel (full EmptyState is for whole pages). */
export const PanelEmpty = ({ children }: { children: ReactNode }) => (
  <p className="px-[var(--card-pad)] py-8 text-center text-sm text-muted-foreground">{children}</p>
);

/** Label / value pairs, e.g. connection or account details. */
export const DetailList = ({
  items,
  className,
}: {
  items: { label: ReactNode; value: ReactNode }[];
  className?: string;
}) => (
  <dl className={cn("grid gap-3 text-sm", className)}>
    {items.map(({ label, value }, i) => (
      <div key={i} className="flex items-center justify-between gap-4">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="min-w-0 truncate text-right">{value}</dd>
      </div>
    ))}
  </dl>
);

/**
 * The frame every data table sits in. Dims while a refetch runs so the
 * previous results stay readable instead of flashing a spinner.
 */
export const TableFrame = ({
  fetching,
  className,
  children,
}: {
  fetching?: boolean;
  className?: string;
  children: ReactNode;
}) => (
  <div
    aria-busy={fetching || undefined}
    className={cn(
      "overflow-hidden rounded-lg border bg-card transition-opacity",
      fetching && "opacity-70",
      className,
    )}
  >
    {children}
  </div>
);
