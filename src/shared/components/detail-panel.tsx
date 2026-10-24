import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/shared/ui/sheet";

interface DetailPanelProps {
  open: boolean;
  /** Back button, Esc and clicking the dimmed page. May ask first (e.g. unsaved edits). */
  onBack: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Extra controls on the right of the header bar. */
  headerActions?: ReactNode;
  /** Sticky bottom bar, e.g. Cancel / Save. */
  footer?: ReactNode;
  backLabel?: string;
  children: ReactNode;
}

/**
 * Every "details" view: slides in from the right over half the screen (full
 * width on phones), with a back arrow at the top left instead of a close X.
 */
export const DetailPanel = ({
  open,
  onBack,
  title,
  description,
  headerActions,
  footer,
  backLabel = "Back",
  children,
}: DetailPanelProps) => (
  <Sheet open={open} onOpenChange={(next) => !next && onBack()}>
    <SheetContent
      side="right"
      showClose={false}
      className="w-full gap-0 overflow-hidden p-0 sm:max-w-none md:w-1/2 md:min-w-[30rem]"
    >
      <header className="flex items-center gap-2 border-b bg-background/95 px-3 py-3 backdrop-blur sm:px-4">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label={backLabel} title={backLabel}>
          <ChevronLeft className="!size-5" />
        </Button>
        <div className="min-w-0 flex-1">
          <SheetTitle className="truncate text-base sm:text-lg">{title}</SheetTitle>
          {description ? (
            <SheetDescription className="truncate">{description}</SheetDescription>
          ) : (
            <SheetDescription className="sr-only">Details</SheetDescription>
          )}
        </div>
        {headerActions}
      </header>
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
      {footer && (
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t bg-background px-4 py-3 sm:px-6">
          {footer}
        </footer>
      )}
    </SheetContent>
  </Sheet>
);
