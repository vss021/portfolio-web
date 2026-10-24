import {
  Briefcase,
  Building2,
  Clock,
  Gauge,
  KanbanSquare,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  Settings,
  Sparkles,
  UserRound,
  Wrench,
} from "lucide-react";

import { type Permission, PERMISSIONS } from "@/shared/config/permissions";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown only if the session has this permission (the API enforces it too). */
  permission?: Permission;
  end?: boolean;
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
      },
      {
        to: "/dashboard/tenants",
        label: "Tenants",
        icon: Building2,
        permission: PERMISSIONS.TENANTS_READ_ANY,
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
      { to: "/dashboard/messages", label: "Messages", icon: Mail, permission: PERMISSIONS.MESSAGES_READ },
    ],
  },
  {
    items: [{ to: "/dashboard/account", label: "Account", icon: Settings }],
  },
];
