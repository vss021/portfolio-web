import { type ComponentType, lazy, type LazyExoticComponent } from "react";

/**
 * Route-level code splitting: the public portfolio ships without the admin
 * console. Each feature becomes its own chunk, loaded on first visit.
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

const platform = () => import("@/features/platform");
const workspace = () => import("@/features/workspace");

const booking = () => import("@/features/booking");
const settings = () => import("@/features/settings");

export const BookingPage = page(booking, "BookingPage");
export const PrivacyPage = page(booking, "PrivacyPage");
export const InvitePage = page(booking, "InvitePage");

export const OnboardingPage = page(platform, "OnboardingPage");
export const TenantsPage = page(platform, "TenantsPage");
export const PlatformOverviewPage = page(platform, "PlatformOverviewPage");
export const AuditLogPage = page(platform, "AuditLogPage");

export const WorkspaceOverviewPage = page(workspace, "WorkspaceOverviewPage");
export const ProfilePage = page(workspace, "ProfilePage");
export const ProjectsPage = page(workspace, "ProjectsPage");
export const ProjectEditorPage = page(workspace, "ProjectEditorPage");
export const SkillsPage = page(workspace, "SkillsPage");
export const TimelinePage = page(workspace, "TimelinePage");
export const ToolsPage = page(workspace, "ToolsPage");
export const CodingPlatformsPage = page(workspace, "CodingPlatformsPage");
export const MessagesPage = page(workspace, "MessagesPage");
export const SiteConnectionPage = page(workspace, "SiteConnectionPage");
export const ActivityPage = page(workspace, "ActivityPage");

export const ProfileSettingsPage = page(settings, "ProfileSettingsPage");
/** Takes props (start-page options), so it keeps its own type instead of going through `page()`. */
export const PanelSettingsPage = lazy(() => settings().then((m) => ({ default: m.PanelSettingsPage })));
