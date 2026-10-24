import { AlertTriangle, Inbox, Lock } from "lucide-react";
import type { ReactNode } from "react";

import { getErrorMessage } from "@/shared/api/errors";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

export const Spinner = ({ className }: { className?: string }) => (
  <span
    role="status"
    aria-label="Loading"
    className={cn(
      "inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent",
      className,
    )}
  />
);

export const LoadingState = ({ label = "Loading…", className }: { label?: string; className?: string }) => (
  <div
    className={cn(
      "flex min-h-[200px] flex-col items-center justify-center gap-3 text-muted-foreground",
      className,
    )}
  >
    <Spinner />
    <p className="text-sm">{label}</p>
  </div>
);

interface StateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

const StateFrame = ({ icon, title, description, action, className }: StateProps & { icon: ReactNode }) => (
  <div
    className={cn(
      "flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-8 text-center",
      className,
    )}
  >
    <div className="text-muted-foreground [&_svg]:h-8 [&_svg]:w-8">{icon}</div>
    <div className="space-y-1">
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>
);

export const EmptyState = (props: StateProps) => <StateFrame icon={<Inbox />} {...props} />;

export const ForbiddenState = ({
  title = "You don't have access to this page",
  ...props
}: Partial<StateProps>) => <StateFrame icon={<Lock />} title={title} {...props} />;

export const ErrorState = ({ error, onRetry }: { error: unknown; onRetry?: () => void }) => (
  <StateFrame
    icon={<AlertTriangle />}
    title="Couldn't load this"
    description={getErrorMessage(error)}
    action={
      onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )
    }
  />
);
