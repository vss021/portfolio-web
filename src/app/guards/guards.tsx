import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useSession } from "@/features/auth/use-session";
import { ErrorState, ForbiddenState, LoadingState } from "@/shared/components/states";
import type { Permission } from "@/shared/config/permissions";

/** Signed-in users only; remembers where they were going. */
export const RequireAuth = ({ children }: { children?: ReactNode }) => {
  const { isLoading, isAuthenticated, isUnauthenticated, error, refetch } = useSession();
  const location = useLocation();

  if (isLoading) return <LoadingState className="min-h-screen" label="Checking your session…" />;
  if (isUnauthenticated)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (!isAuthenticated) return <ErrorState error={error} onRetry={() => void refetch()} />;
  return children ?? <Outlet />;
};

/** Hides a route the role cannot use. The API enforces the same permission. */
export const RequirePermission = ({
  permission,
  children,
}: {
  permission: Permission;
  children?: ReactNode;
}) => {
  const { can } = useSession();
  if (!can(permission)) {
    return <ForbiddenState description="Your role doesn't include this area." className="m-6" />;
  }
  return children ?? <Outlet />;
};
