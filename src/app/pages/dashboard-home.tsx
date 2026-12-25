import { Navigate } from "react-router-dom";

import { useSession } from "@/features/auth/use-session";
import { PERMISSIONS } from "@/shared/config/permissions";

import { PlatformOverviewPage, WorkspaceOverviewPage } from "../lazy-pages";

/** "/dashboard": Super Admins land on the platform overview, Client Admins on their workspace. */
export const DashboardHome = () => {
  const { can } = useSession();
  if (can(PERMISSIONS.PLATFORM_DASHBOARD_READ)) return <PlatformOverviewPage />;
  if (can(PERMISSIONS.TENANT_DASHBOARD_READ)) return <WorkspaceOverviewPage />;
  return <Navigate to="/dashboard/settings/profile" replace />;
};
