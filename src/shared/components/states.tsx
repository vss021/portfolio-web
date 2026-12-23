import { AlertTriangle, Inbox, Lock } from "lucide-react";
import type { ReactNode } from "react";

import { apiErrorBody, getErrorMessage } from "@/shared/api/errors";
import { useDelayedVisible } from "@/shared/hooks/use-delayed-visible";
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

/**
 * Region loading indicator. The spinner appears only after ~300 ms so quick
 * loads don't flash; the box keeps its size meanwhile so layout doesn't jump.
 */
export const LoadingState = ({
  label = "Loading…",
  className,
  delay = 300,
}: {
  label?: string;
  className?: string;
  /** ms before the spinner shows; 0 shows it immediately. */
  delay?: number;
}) => {
  const visible = useDelayedVisible(true, { delay });
  return (
    <div
      aria-busy
      className={cn(
        "flex min-h-[200px] flex-col items-center justify-center gap-3 text-muted-foreground",
        className,
      )}
    >
      {(visible || delay === 0) && (
        <>
          <Spinner />
          <p className="text-sm">{label}</p>
        </>
      )}
    </div>
  );
};

interface StateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

const StateFrame = ({ icon, title, description, action, className }: StateProps & { icon: ReactNode }) => (
  <div
    className={cn(
      "flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-lg border border-dashed bg-card/50 p-8 text-center",
      className,
    )}
  >
    <div
      aria-hidden
      className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:h-5 [&_svg]:w-5"
    >
      {icon}
    </div>
    <div className="space-y-1">
      <p className="font-semibold">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
    </div>
    {action && <div className="mt-1">{action}</div>}
  </div>
);

export const EmptyState = (props: StateProps) => <StateFrame icon={<Inbox />} {...props} />;

export const ForbiddenState = ({
  title = "You don't have access to this page",
  ...props
}: Partial<StateProps>) => <StateFrame icon={<Lock />} title={title} {...props} />;

export const ErrorState = ({
  error,
  onRetry,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  className?: string;
}) => {
  const requestId = apiErrorBody(error as Parameters<typeof apiErrorBody>[0])?.requestId;
  return (
    <StateFrame
      icon={<AlertTriangle />}
      title="Couldn't load this"
      className={className}
      description={
        <>
          {getErrorMessage(error)}
          {requestId && <span className="mt-1 block font-code text-xs">Reference: {requestId}</span>}
        </>
      }
      action={
        onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  );
};
