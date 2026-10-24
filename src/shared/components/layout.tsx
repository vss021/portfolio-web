import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

/** Page-width wrapper used by every public page (same gutters everywhere). */
export const Container = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)} {...props} />
);

interface SectionProps {
  id: string;
  /** Small coloured label above the title. */
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  /** Extra content on the right of the heading (e.g. a "View all" button). */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * A titled page section with consistent spacing and heading typography.
 * `scroll-mt` keeps anchored sections clear of the sticky header.
 */
export const Section = ({ id, eyebrow, title, description, action, className, children }: SectionProps) => (
  <section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-20 py-16 sm:py-20", className)}>
    <Container>
      <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          {eyebrow && (
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
          )}
          <h2 id={`${id}-title`} className="text-3xl font-bold tracking-tight sm:text-4xl">
            {title}
          </h2>
          {description && <p className="text-muted-foreground sm:text-lg">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </Container>
  </section>
);
