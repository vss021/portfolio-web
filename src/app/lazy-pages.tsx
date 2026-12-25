import { type ComponentType, lazy, type LazyExoticComponent } from "react";

/**
 * Route-level code splitting: the public portfolio ships without the admin
 * console, and every page is its own chunk, loaded on first visit. Pages are
 * imported by file, not through the feature index: a dynamic import of an index
 * would load every page of that feature at once.
 */
const page = <M extends Record<string, unknown>>(
  load: () => Promise<M>,
  name: keyof M & string,
): LazyExoticComponent<ComponentType> =>
  lazy(() => load().then((m) => ({ default: m[name] as ComponentType })));

/** The dashboard shell (and the platform/workspace APIs it uses) stays out of the public bundle. */
export const DashboardLayout = lazy(() =>
  import("./layouts/dashboard-layout").then((m) => ({ default: m.DashboardLayout })),
);

export const BookingPage = page(() => import("@/features/booking/booking-page"), "BookingPage");
export const PrivacyPage = page(() => import("@/features/booking/privacy-page"), "PrivacyPage");
export const InvitePage = page(() => import("@/features/booking/invite-page"), "InvitePage");

export const OnboardingPage = page(
  () => import("@/features/platform/pages/onboarding-page"),
  "OnboardingPage",
);
export const TenantsPage = page(() => import("@/features/platform/pages/tenants-page"), "TenantsPage");
export const PlatformOverviewPage = page(
  () => import("@/features/platform/pages/platform-overview-page"),
  "PlatformOverviewPage",
);
export const AuditLogPage = page(() => import("@/features/platform/pages/audit-log-page"), "AuditLogPage");

export const WorkspaceOverviewPage = page(
  () => import("@/features/workspace/pages/overview-page"),
  "WorkspaceOverviewPage",
);
export const ProfilePage = page(() => import("@/features/workspace/pages/profile-page"), "ProfilePage");
export const ProjectsPage = page(() => import("@/features/workspace/pages/projects-page"), "ProjectsPage");
export const ProjectEditorPage = page(
  () => import("@/features/workspace/pages/project-editor-page"),
  "ProjectEditorPage",
);
export const SkillsPage = page(() => import("@/features/workspace/pages/skills-page"), "SkillsPage");
export const TimelinePage = page(() => import("@/features/workspace/pages/timeline-page"), "TimelinePage");
export const ToolsPage = page(() => import("@/features/workspace/pages/tools-page"), "ToolsPage");
export const CodingPlatformsPage = page(
  () => import("@/features/workspace/pages/coding-platforms-page"),
  "CodingPlatformsPage",
);
export const MessagesPage = page(() => import("@/features/workspace/pages/messages-page"), "MessagesPage");
export const SiteConnectionPage = page(
  () => import("@/features/workspace/pages/site-connection-page"),
  "SiteConnectionPage",
);
export const IntegrationGuidePage = page(
  () => import("@/features/workspace/pages/integration-guide-page"),
  "IntegrationGuidePage",
);
export const ActivityPage = page(() => import("@/features/workspace/pages/activity-page"), "ActivityPage");

export const ProfileSettingsPage = page(
  () => import("@/features/settings/pages/profile-settings-page"),
  "ProfileSettingsPage",
);
/** Takes props (start-page options), so it keeps its own type instead of going through `page()`. */
export const PanelSettingsPage = lazy(() =>
  import("@/features/settings/pages/panel-settings-page").then((m) => ({ default: m.PanelSettingsPage })),
);

export const LoginPage = page(() => import("@/features/auth/pages/login-page"), "LoginPage");
export const ForgotPasswordPage = page(
  () => import("@/features/auth/pages/password-pages"),
  "ForgotPasswordPage",
);
export const ResetPasswordPage = page(
  () => import("@/features/auth/pages/password-pages"),
  "ResetPasswordPage",
);
