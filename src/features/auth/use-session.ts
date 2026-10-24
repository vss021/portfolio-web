import { useCallback } from "react";

import { errorStatus } from "@/shared/api/errors";
import type { Permission } from "@/shared/config/permissions";

import { useMeQuery } from "./api";

/**
 * The signed-in user, their permissions and workspace. `can()` drives what
 * the UI shows; the API enforces the same rules on every request.
 */
export const useSession = () => {
  const { data: session, isLoading, isFetching, error, refetch } = useMeQuery();
  const permissions = session?.permissions;

  const can = useCallback(
    (permission: Permission) => permissions?.includes(permission) ?? false,
    [permissions],
  );

  return {
    session,
    user: session?.user,
    tenant: session?.tenant ?? null,
    isLoading,
    isFetching,
    isAuthenticated: Boolean(session),
    isUnauthenticated: errorStatus(error) === 401,
    error,
    can,
    refetch,
  };
};
