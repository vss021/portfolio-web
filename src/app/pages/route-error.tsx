import { useEffect } from "react";
import { useRouteError } from "react-router-dom";

import { Button } from "@/shared/ui/button";

/**
 * Shown when a page crashes or its code can't be loaded. The usual cause of the
 * latter is a tab left open across a deploy, which a reload fixes.
 */
export const RouteError = () => {
  const error = useRouteError();
  useEffect(() => {
    console.error("Page failed to render:", error);
  }, [error]);

  return (
    <main
      role="alert"
      className="grid min-h-screen place-content-center justify-items-center gap-3 p-6 text-center"
    >
      <h1 className="text-xl font-semibold">This page couldn&apos;t load</h1>
      <p className="max-w-[45ch] text-muted-foreground">
        The site may have been updated since you opened it, or your connection dropped. Reloading usually
        fixes it.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button onClick={() => window.location.reload()}>Reload page</Button>
        <Button asChild variant="outline">
          <a href="/">Go to the home page</a>
        </Button>
      </div>
    </main>
  );
};
