import type { ReactNode } from "react";

import { Container } from "@/shared/components/layout";
import { cn } from "@/shared/lib/utils";

interface SiteSectionProps {
  id: string;
  title: string;
  /** One or two sentences, set beside the title on desktop and under it on phones. */
  intro?: ReactNode;
  /** "band": a tinted full-width background, used once (Contact) to close the page. */
  tone?: "plain" | "band";
  className?: string;
  children: ReactNode;
}

/**
 * A full-width section: a heading row (title left, intro right on desktop),
 * then content that uses the whole container width. Each section lays out
 * its own content; this only provides the shared rhythm and heading style.
 * `scroll-mt` keeps anchors clear of the sticky header.
 */
export const SiteSection = ({ id, title, intro, tone = "plain", className, children }: SiteSectionProps) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className={cn("scroll-mt-16 border-t py-16 sm:py-20 lg:py-24", tone === "band" && "bg-card", className)}
  >
    <Container>
      <header className="mb-10 grid gap-3 sm:mb-12 lg:grid-cols-12 lg:items-end lg:gap-8">
        <h2
          id={`${id}-title`}
          className="text-[clamp(1.875rem,1.5rem+1.6vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.02em] lg:col-span-6"
        >
          {title}
        </h2>
        {intro && <p className="max-w-[52ch] text-muted-foreground lg:col-span-5 lg:col-start-8">{intro}</p>}
      </header>
      {children}
    </Container>
  </section>
);
