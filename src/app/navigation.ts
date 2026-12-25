import {
  BookOpen,
  Briefcase,
  Building2,
  Clock,
  Code2,
  Gauge,
  History,
  KanbanSquare,
  KeyRound,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  UserCog,
  UserRound,
  Wrench,
} from "lucide-react";
import { useMemo } from "react";

import { useSession } from "@/features/auth/use-session";
import { type Permission, PERMISSIONS } from "@/shared/config/permissions";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown only if the session has this permission (the API enforces it too). */
  permission?: Permission;
  end?: boolean;
  /** Live count shown beside the label (e.g. unread messages). */
  count?: "unreadMessages" | "newRequests";
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

/** One navigation for both roles: permissions decide what each user sees. */
export const NAVIGATION: NavSection[] = [
  {
    title: "Platform",
    items: [
      {
        to: "/dashboard",
        label: "Overview",
        icon: Gauge,
        permission: PERMISSIONS.PLATFORM_DASHBOARD_READ,
        end: true,
      },
      {
        to: "/dashboard/onboarding",
        label: "Onboarding",
        icon: KanbanSquare,
        permission: PERMISSIONS.LEADS_READ,
        count: "newRequests",
      },
      {
        to: "/dashboard/tenants",
        label: "Tenants",
        icon: Building2,
        permission: PERMISSIONS.TENANTS_READ_ANY,
      },
      {
        to: "/dashboard/audit",
        label: "Audit log",
        icon: ScrollText,
        permission: PERMISSIONS.AUDIT_READ_PLATFORM,
      },
    ],
  },
  {
    title: "Portfolio",
    items: [
      {
        to: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        permission: PERMISSIONS.TENANT_DASHBOARD_READ,
        end: true,
      },
      { to: "/dashboard/profile", label: "Profile", icon: UserRound, permission: PERMISSIONS.PORTFOLIO_READ },
      {
        to: "/dashboard/projects",
        label: "Projects",
        icon: Briefcase,
        permission: PERMISSIONS.PORTFOLIO_READ,
      },
      { to: "/dashboard/skills", label: "Skills", icon: Sparkles, permission: PERMISSIONS.PORTFOLIO_READ },
      { to: "/dashboard/timeline", label: "Timeline", icon: Clock, permission: PERMISSIONS.PORTFOLIO_READ },
      { to: "/dashboard/tools", label: "Tools", icon: Wrench, permission: PERMISSIONS.PORTFOLIO_READ },
      {
        to: "/dashboard/coding-platforms",
        label: "Coding platforms",
        icon: Code2,
        permission: PERMISSIONS.PORTFOLIO_READ,
      },
      {
        to: "/dashboard/messages",
        label: "Messages",
        icon: Mail,
        permission: PERMISSIONS.MESSAGES_READ,
        count: "unreadMessages",
      },
      {
        to: "/dashboard/site-connection",
        label: "Site connection",
        icon: KeyRound,
        permission: PERMISSIONS.TENANT_KEY_MANAGE_OWN,
      },
      {
        to: "/dashboard/integration",
        label: "Integration guide",
        icon: BookOpen,
        permission: PERMISSIONS.TENANT_KEY_READ,
      },
      {
        to: "/dashboard/activity",
        label: "Activity",
        icon: History,
        permission: PERMISSIONS.AUDIT_READ_TENANT,
      },
    ],
  },
  {
    title: "Settings",
    items: [
      { to: "/dashboard/settings/profile", label: "My profile", icon: UserCog },
      { to: "/dashboard/settings/panel", label: "Panel", icon: SlidersHorizontal },
    ],
  },
];

/** The sections and items the signed-in user may see. */
export const useNavigation = (): NavSection[] => {
  const { can } = useSession();
  return useMemo(
    () =>
      NAVIGATION.map((s) => ({
        ...s,
        items: s.items.filter((i) => !i.permission || can(i.permission)),
      })).filter((s) => s.items.length),
    [can],
  );
};

/** Start-page choices for panel settings: every page this user can open. */
export const useLandingOptions = () =>
  useNavigation().flatMap((section) =>
    section.items.map((item) => ({
      value: item.to,
      label: section.title ? `${section.title} · ${item.label}` : item.label,
    })),
  );

/** The nav entry for the current URL (longest match), for the top bar breadcrumb. */
export const useCurrentNav = (pathname: string) => {
  const sections = useNavigation();
  return useMemo(() => {
    let best: { section?: string; item: NavItem } | undefined;
    for (const section of sections)
      for (const item of section.items) {
        const match = item.end
          ? pathname === item.to || pathname === `${item.to}/`
          : pathname === item.to || pathname.startsWith(`${item.to}/`);
        if (match && (!best || item.to.length > best.item.to.length)) best = { section: section.title, item };
      }
    return best;
  }, [sections, pathname]);
};
