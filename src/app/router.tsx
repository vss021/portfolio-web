import { Suspense } from "react";
import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";

import { HomePage, ProjectPage, PublicNotFoundPage } from "@/features/portfolio";
import { LoadingState } from "@/shared/components/states";
import { PERMISSIONS } from "@/shared/config/permissions";

import { RequireAuth, RequirePermission } from "./guards/guards";
import { PublicLayout } from "./layouts/public-layout";
import {
  ActivityPage,
  AuditLogPage,
  BookingPage,
  CodingPlatformsPage,
  DashboardLayout,
  ForgotPasswordPage,
  IntegrationGuidePage,
  InvitePage,
  LoginPage,
  MessagesPage,
  OnboardingPage,
  PrivacyPage,
  ProfilePage,
  ProfileSettingsPage,
  ProjectEditorPage,
  ProjectsPage,
  ResetPasswordPage,
  SiteConnectionPage,
  SkillsPage,
  TenantsPage,
  TimelinePage,
  ToolsPage,
} from "./lazy-pages";
import { DashboardHome } from "./pages/dashboard-home";
import { NotFound } from "./pages/not-found";
import { PanelSettingsRoute } from "./pages/panel-settings-route";
import { RouteError } from "./pages/route-error";

const P = PERMISSIONS;

export const router = createBrowserRouter(
  [
    // Public site: portfolio, project pages, booking, privacy (shared header + footer)
    {
      element: <PublicLayout />,
      errorElement: <RouteError />,
      children: [
        { path: "/", element: <HomePage /> },
        { path: "/project/:slug", element: <ProjectPage /> },
        {
          path: "/booking",
          element: (
            <Suspense fallback={<LoadingState className="min-h-[60vh]" />}>
              <BookingPage />
            </Suspense>
          ),
        },
        {
          // Emailed on approval: the client accepts and their workspace is created.
          path: "/invite/:token",
          element: (
            <Suspense fallback={<LoadingState className="min-h-[60vh]" />}>
              <InvitePage />
            </Suspense>
          ),
        },
        {
          path: "/privacy",
          element: (
            <Suspense fallback={<LoadingState className="min-h-[60vh]" />}>
              <PrivacyPage />
            </Suspense>
          ),
        },
        // Unknown public URLs get the site 404, inside the header and footer.
        { path: "*", element: <PublicNotFoundPage /> },
      ],
    },

    // Auth pages
    {
      element: (
        <Suspense fallback={<LoadingState className="min-h-screen" />}>
          <Outlet />
        </Suspense>
      ),
      errorElement: <RouteError />,
      children: [
        { path: "/login", element: <LoginPage /> },
        { path: "/password/forgot", element: <ForgotPasswordPage /> },
        { path: "/password/reset/:token", element: <ResetPasswordPage /> },
      ],
    },

    // Dashboard (both roles; permissions decide the pages)
    {
      path: "/dashboard",
      errorElement: <RouteError />,
      element: (
        <RequireAuth>
          <Suspense fallback={<LoadingState className="min-h-screen" />}>
            <DashboardLayout />
          </Suspense>
        </RequireAuth>
      ),
      children: [
        { index: true, element: <DashboardHome /> },

        // Settings (every role)
        { path: "settings", element: <Navigate to="/dashboard/settings/profile" replace /> },
        { path: "settings/profile", element: <ProfileSettingsPage /> },
        { path: "settings/panel", element: <PanelSettingsRoute /> },
        { path: "account", element: <Navigate to="/dashboard/settings/profile" replace /> },

        // Super Admin
        {
          element: <RequirePermission permission={P.LEADS_READ} />,
          children: [{ path: "onboarding", element: <OnboardingPage /> }],
        },
        {
          element: <RequirePermission permission={P.TENANTS_READ_ANY} />,
          children: [{ path: "tenants", element: <TenantsPage /> }],
        },
        {
          element: <RequirePermission permission={P.AUDIT_READ_PLATFORM} />,
          children: [{ path: "audit", element: <AuditLogPage /> }],
        },

        // Client Admin
        {
          element: <RequirePermission permission={P.PORTFOLIO_READ} />,
          children: [
            { path: "profile", element: <ProfilePage /> },
            { path: "projects", element: <ProjectsPage /> },
            { path: "projects/:id", element: <ProjectEditorPage /> },
            { path: "skills", element: <SkillsPage /> },
            { path: "timeline", element: <TimelinePage /> },
            { path: "tools", element: <ToolsPage /> },
            { path: "coding-platforms", element: <CodingPlatformsPage /> },
          ],
        },
        {
          element: <RequirePermission permission={P.MESSAGES_READ} />,
          children: [{ path: "messages", element: <MessagesPage /> }],
        },
        {
          element: <RequirePermission permission={P.TENANT_KEY_MANAGE_OWN} />,
          children: [{ path: "site-connection", element: <SiteConnectionPage /> }],
        },
        {
          element: <RequirePermission permission={P.TENANT_KEY_READ} />,
          children: [{ path: "integration", element: <IntegrationGuidePage /> }],
        },
        {
          element: <RequirePermission permission={P.AUDIT_READ_TENANT} />,
          children: [{ path: "activity", element: <ActivityPage /> }],
        },
        { path: "*", element: <NotFound /> },
      ],
    },
  ],
  {
    // Opt in to React Router v7 behaviour now (silences the upgrade warnings).
    future: {
      v7_relativeSplatPath: true,
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  },
);
