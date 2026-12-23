import type { ReactNode } from "react";

import { SiteMonogram, useProfileQuery } from "@/features/portfolio";
import { env } from "@/shared/config/env";
import { useSiteTokens } from "@/shared/hooks/use-site-tokens";

/**
 * Sign-in and password pages. They wear the public site's tokens (same
 * accent, type and theme choice) with a slim header back to the site.
 */
export const AuthCard = ({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) => {
  useSiteTokens();
  const { data: profile } = useProfileQuery(undefined, { skip: !env.portfolioKey });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
          <SiteMonogram name={profile?.fullName} />
        </div>
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="rounded-surface border bg-card p-6 sm:p-8">
            <h1 className="text-[1.375rem] font-semibold leading-[1.3]">{title}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
};
