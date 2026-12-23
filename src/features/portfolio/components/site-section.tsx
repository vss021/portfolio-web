import type { ReactNode } from "react";

import { Container } from "@/shared/components/layout";
import { cn } from "@/shared/lib/utils";

interface SiteSectionProps {
  id: string;
  title: string;
  /** Mono eyebrow, e.g. "01 / Work". Numbered by the page, so it never skips. */
  eyebrow?: string;
  /** One sentence under the title. */
  intro?: ReactNode;
  /** "band": a tinted full-width background, used once (Contact) to close the page. */
  tone?: "plain" | "band";
  className?: string;
  children: ReactNode;
}

/**
 * Every section's header reads the same way: a mono eyebrow, the title, and
 * the intro directly under it (never floated away to the right).
 * `scroll-mt` keeps anchors clear of the sticky header.
 */
export const SiteSection = ({
  id,
  title,
  eyebrow,
  intro,
  tone = "plain",
  className,
  children,
}: SiteSectionProps) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className={cn("scroll-mt-16 border-t py-[72px] lg:py-28", tone === "band" && "bg-card", className)}
  >
    <Container>
      <header className="mb-12 max-w-[60ch] space-y-3">
        {eyebrow && (
          <p
            aria-hidden
            className="font-code text-[0.8125rem] uppercase tracking-[0.08em] text-muted-foreground"
          >
            {eyebrow}
          </p>
        )}
        <h2
          id={`${id}-title`}
          tabIndex={-1}
          className="text-[clamp(1.875rem,1.4rem+1.6vw,2.375rem)] font-semibold leading-[1.15] tracking-[-0.02em] focus:outline-none"
        >
          {title}
        </h2>
        {intro && <p className="text-lg leading-relaxed text-muted-foreground">{intro}</p>}
      </header>
      {children}
    </Container>
  </section>
);
