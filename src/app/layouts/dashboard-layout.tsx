import {
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  Sun,
  UserRound,
} from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";

import { useLogoutMutation, useSession } from "@/features/auth";
import { usePlatformDashboardQuery } from "@/features/platform/api";
import { PanelPreferencesProvider, usePanelPreferencesContext } from "@/features/preferences";
import { useMessagesQuery, useTenantKeysQuery } from "@/features/workspace/api";
import { UnsavedChangesGuard } from "@/shared/components/edit-mode";
import { LoadingState } from "@/shared/components/states";
import { UserAvatar } from "@/shared/components/user-avatar";
import { PERMISSIONS } from "@/shared/config/permissions";
import { useTheme } from "@/shared/hooks/use-theme";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";

import { type NavItem, useCurrentNav, useNavigation } from "../navigation";

const focusMain = () => document.getElementById("main")?.focus({ preventScroll: true });

/**
 * A client-side page change is silent, so do what a page load would: name the
 * tab, and move focus from the link that was used to the new content.
 */
const usePageChange = (label: string, workspace: string) => {
  const { pathname } = useLocation();

  useEffect(() => {
    const previous = document.title;
    return () => {
      document.title = previous;
    };
  }, []);
  useEffect(() => {
    document.title = `${label} · ${workspace}`;
  }, [label, workspace]);

  const shown = useRef(pathname);
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    // A page that focuses its own field keeps it.
    if (!document.getElementById("main")?.contains(document.activeElement)) focusMain();
  }, [pathname]);
};

/** Menus hand focus back to their button as they close; after a link was used, the new page gets it. */
const useFocusMainOnClose = () => {
  const navigated = useRef(false);
  return {
    onNavigate: () => {
      navigated.current = true;
    },
    onCloseAutoFocus: (e: Event) => {
      if (!navigated.current) return;
      navigated.current = false;
      e.preventDefault();
      focusMain();
    },
  };
};

const useWorkspaceName = () => {
  const { user, tenant } = useSession();
  return user?.role === "super_admin" ? "Platform console" : (tenant?.name ?? "Workspace");
};

/** Live numbers beside nav labels. Each query runs only for users who can see that item. */
const useNavCounts = (): Record<NonNullable<NavItem["count"]>, number | undefined> => {
  const { can } = useSession();
  const unread = useMessagesQuery(
    { isRead: false, limit: 1 },
    { skip: !can(PERMISSIONS.MESSAGES_READ), pollingInterval: 120_000 },
  );
  const platform = usePlatformDashboardQuery(undefined, {
    skip: !can(PERMISSIONS.PLATFORM_DASHBOARD_READ),
    pollingInterval: 120_000,
  });
  return {
    unreadMessages: unread.data?.meta.total,
    newRequests: platform.data?.leads.counts.new_request,
  };
};

const SidebarNav = ({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) => {
  const sections = useNavigation();
  const counts = useNavCounts();

  return (
    <nav aria-label="Dashboard" className={cn("grid", collapsed ? "gap-3" : "gap-6")}>
      {sections.map((section, i) => (
        <div key={section.title ?? i} className="grid gap-0.5">
          {section.title &&
            (collapsed ? (
              i > 0 && <hr className="mx-2 mb-2" />
            ) : (
              <p className="px-3 pb-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {section.title}
              </p>
            ))}
          {section.items.map(({ to, label, icon: Icon, end, count }) => {
            const n = count ? counts[count] : undefined;
            const name = n ? `${label} (${n} new)` : label;
            return (
              <NavLink
                key={`${to}-${label}`}
                to={to}
                end={end}
                onClick={onNavigate}
                title={collapsed ? name : undefined}
                aria-label={collapsed || n ? name : undefined}
                className={({ isActive }) =>
                  cn(
                    "group relative flex h-9 items-center gap-3 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                    collapsed ? "justify-center px-2" : "px-3",
                    // Signature detail shared with the public site: an accent edge on the current item.
                    isActive &&
                      "bg-accent text-foreground before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon aria-hidden className={cn("h-4 w-4 shrink-0", isActive && "text-primary")} />
                    {!collapsed && <span className="truncate">{label}</span>}
                    {n ? (
                      collapsed ? (
                        <span
                          aria-hidden
                          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="ml-auto rounded-md bg-primary px-1.5 text-xs font-semibold tabular-nums leading-5 text-primary-foreground"
                        >
                          {n > 99 ? "99+" : n}
                        </span>
                      )
                    ) : null}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
};

/** Who and where: the workspace (or platform) this console manages. */
const Brand = ({ collapsed = false }: { collapsed?: boolean }) => {
  const { user } = useSession();
  const title = useWorkspaceName();
  const subtitle = user?.role === "super_admin" ? "Super admin" : "Portfolio workspace";

  return (
    <div className={cn("flex min-w-0 items-center gap-3", collapsed && "justify-center")}>
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-foreground text-sm font-semibold text-background"
      >
        {title.charAt(0).toUpperCase()}
      </span>
      {collapsed ? (
        <span className="sr-only">{title}</span>
      ) : (
        <span className="grid min-w-0 leading-tight">
          <span className="truncate text-sm font-semibold">{title}</span>
          <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
        </span>
      )}
    </div>
  );
};

const TenantStatusBanner = () => {
  const { tenant } = useSession();
  if (!tenant || tenant.status === "active") return null;
  const copy: Record<string, string> = {
    provisioning:
      "Your workspace is being set up. Add your content; your public site goes live once the platform team activates it.",
    suspended:
      "Your workspace is suspended. You can view your content, but changes are disabled. Contact support.",
    offboarding: "Your workspace is being offboarded. Content is read-only.",
  };
  return (
    <div
      role="status"
      className="flex items-start gap-3 border-b border-warning/30 bg-warning-subtle px-4 py-2.5 text-sm lg:px-8"
    >
      <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
      <p>{copy[tenant.status] ?? `Workspace status: ${tenant.status}`}</p>
    </div>
  );
};

const UserMenu = () => {
  const { user } = useSession();
  const { resolvedTheme } = useTheme();
  const { save } = usePanelPreferencesContext();
  const [logout] = useLogoutMutation();
  const navigate = useNavigate();
  const { onNavigate, onCloseAutoFocus } = useFocusMainOnClose();
  const isDark = resolvedTheme === "dark";

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 gap-2 px-2" aria-label={`Account: ${user?.fullName ?? ""}`}>
          <UserAvatar name={user?.fullName} className="h-7 w-7 text-xs" />
          <span className="hidden max-w-40 truncate sm:inline">{user?.fullName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64" onCloseAutoFocus={onCloseAutoFocus}>
        <DropdownMenuLabel className="grid gap-1 font-normal">
          <span className="truncate text-sm font-medium text-foreground">{user?.fullName}</span>
          <span className="truncate text-xs text-muted-foreground">{user?.email}</span>
          <Badge variant="secondary" className="mt-1 w-fit">
            {user?.role === "super_admin" ? "Super admin" : "Client admin"}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild onSelect={onNavigate}>
          <Link to="/dashboard/settings/profile">
            <UserRound /> My profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild onSelect={onNavigate}>
          <Link to="/dashboard/settings/panel">
            <SlidersHorizontal /> Panel settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void save({ theme: isDark ? "light" : "dark" })}>
          {isDark ? <Sun /> : <Moon />} Switch to {isDark ? "light" : "dark"} mode
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** "Portfolio › Projects": where you are, since page titles scroll away. */
const Breadcrumb = () => {
  const { pathname } = useLocation();
  const current = useCurrentNav(pathname);
  if (!current) return null;
  const deeper = pathname.replace(/\/$/, "") !== current.item.to;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {current.section && (
          <li className="hidden items-center gap-1.5 text-muted-foreground sm:flex">
            {current.section}
            <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          </li>
        )}
        <li className="truncate font-medium">
          {deeper ? (
            <Link to={current.item.to} className="hover:underline">
              {current.item.label}
            </Link>
          ) : (
            <span aria-current="page">{current.item.label}</span>
          )}
        </li>
      </ol>
    </nav>
  );
};

/**
 * Opens the client's own site: the first allowed site on their active key.
 * Clients host their own frontend, so this app's "/" is not their site. With
 * no allowed site set yet, it points to Site connection instead.
 */
const PublicSiteLink = ({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) => {
  const { user, can } = useSession();
  const isClient = user?.role !== "super_admin" && can(PERMISSIONS.TENANT_KEY_READ);
  const { data: keys } = useTenantKeysQuery(undefined, { skip: !isClient });
  if (!isClient) return null;
  const siteUrl = keys?.find((k) => k.status === "active")?.allowedOrigins[0];

  if (!siteUrl) {
    return (
      <Link
        to="/dashboard/site-connection"
        onClick={onNavigate}
        title={collapsed ? "Connect your site" : undefined}
        className={cn(
          "flex h-9 items-center gap-3 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          collapsed ? "justify-center px-2" : "px-3",
        )}
      >
        <ExternalLink aria-hidden className="h-4 w-4 shrink-0" />
        {collapsed ? <span className="sr-only">Connect your site</span> : "Connect your site"}
      </Link>
    );
  }

  return (
    <a
      href={siteUrl}
      target="_blank"
      rel="noreferrer"
      title={collapsed ? "View public site (opens in a new tab)" : undefined}
      className={cn(
        "flex h-9 items-center gap-3 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        collapsed ? "justify-center px-2" : "px-3",
      )}
    >
      <ExternalLink aria-hidden className="h-4 w-4 shrink-0" />
      {collapsed ? (
        <span className="sr-only">View public site (opens in a new tab)</span>
      ) : (
        <>
          View public site<span className="sr-only"> (opens in a new tab)</span>
        </>
      )}
    </a>
  );
};

const Shell = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { effective, save } = usePanelPreferencesContext();
  const collapsed = effective.sidebar === "collapsed";
  const compact = effective.density === "compact";
  const { pathname } = useLocation();
  const pageLabel = useCurrentNav(pathname)?.item.label ?? "Dashboard";
  usePageChange(pageLabel, useWorkspaceName());
  const mobileNav = useFocusMainOnClose();
  const onMobileNavigate = () => {
    mobileNav.onNavigate();
    setMobileOpen(false);
  };
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-[hsl(var(--chrome))] transition-[width] lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <div className={cn("flex h-14 shrink-0 items-center border-b", collapsed ? "px-2" : "px-4")}>
          <Brand collapsed={collapsed} />
        </div>
        <div className={cn("flex-1 overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
          <SidebarNav collapsed={collapsed} />
        </div>
        <div className={cn("grid gap-0.5 border-t py-2", collapsed ? "px-2" : "px-3")}>
          <PublicSiteLink collapsed={collapsed} />
          <button
            type="button"
            onClick={() => void save({ sidebar: collapsed ? "expanded" : "collapsed" })}
            aria-label={toggleLabel}
            title={toggleLabel}
            className={cn(
              "flex h-9 items-center gap-3 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              collapsed ? "justify-center px-2" : "px-3",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden className="h-4 w-4" />
            ) : (
              <PanelLeftClose aria-hidden className="h-4 w-4" />
            )}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="flex w-72 flex-col gap-0 p-0"
          onCloseAutoFocus={mobileNav.onCloseAutoFocus}
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-14 shrink-0 items-center border-b pl-4 pr-12">
            <Brand />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <SidebarNav onNavigate={onMobileNavigate} />
          </div>
          <div className="border-t px-3 py-2">
            <PublicSiteLink onNavigate={onMobileNavigate} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Keyboard users can jump past the sidebar and top bar. */}
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-[hsl(var(--chrome))] px-2 sm:px-4 lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
          <Breadcrumb />
          <div className="ml-auto">
            <UserMenu />
          </div>
        </header>
        <TenantStatusBanner />
        <main
          id="main"
          tabIndex={-1}
          aria-label={pageLabel}
          className={cn(
            "mx-auto w-full max-w-[90rem] flex-1 focus:outline-none",
            compact ? "p-3 lg:p-5" : "p-4 sm:p-6 lg:p-8",
          )}
        >
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </main>
        <UnsavedChangesGuard />
        <ScrollRestoration />
      </div>
    </div>
  );
};

/** Shell for /dashboard/*: role-aware sidebar, top bar, tenant banner, and the user's panel preferences. */
export const DashboardLayout = () => (
  <PanelPreferencesProvider>
    <Shell />
  </PanelPreferencesProvider>
);
