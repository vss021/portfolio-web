import {
  AlertTriangle,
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
import { Suspense, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useLogoutMutation, useSession } from "@/features/auth";
import { PanelPreferencesProvider, usePanelPreferencesContext } from "@/features/preferences";
import { UnsavedChangesGuard } from "@/shared/components/edit-mode";
import { LoadingState } from "@/shared/components/states";
import { UserAvatar } from "@/shared/components/user-avatar";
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

import { useNavigation } from "../navigation";

const SidebarNav = ({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) => {
  const sections = useNavigation();

  return (
    <nav aria-label="Dashboard" className={cn("grid", collapsed ? "gap-3" : "gap-6")}>
      {sections.map((section, i) => (
        <div key={section.title ?? i} className="grid gap-1">
          {section.title &&
            (collapsed ? (
              i > 0 && <hr className="mx-2 mb-2" />
            ) : (
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {section.title}
              </p>
            ))}
          {section.items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={`${to}-${label}`}
              to={to}
              end={end}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                  collapsed ? "justify-center px-2" : "px-3",
                  isActive && "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
};

const Brand = ({ collapsed = false }: { collapsed?: boolean }) => {
  const { user, tenant } = useSession();
  const title = user?.role === "super_admin" ? "Platform Console" : "Workspace";
  if (collapsed) {
    return (
      <span
        title={title}
        className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
      >
        {title.charAt(0)}
      </span>
    );
  }
  return (
    <div className="grid gap-1 px-3">
      <span className="text-lg font-semibold">{title}</span>
      <span className="truncate text-xs text-muted-foreground">{tenant?.name ?? "All tenants"}</span>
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
    <div role="status" className="flex items-start gap-3 border-b bg-amber-500/10 px-6 py-3 text-sm">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
      <p>{copy[tenant.status] ?? `Workspace status: ${tenant.status}`}</p>
    </div>
  );
};

const UserMenu = () => {
  const { user } = useSession();
  const { theme } = useTheme();
  const { save } = usePanelPreferencesContext();
  const [logout] = useLogoutMutation();
  const navigate = useNavigate();
  const isDark =
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="gap-2 px-2">
          <UserAvatar name={user?.fullName} className="h-8 w-8 text-xs" />
          <span className="hidden max-w-40 truncate sm:inline">{user?.fullName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="grid gap-1 font-normal">
          <span className="truncate text-sm font-medium text-foreground">{user?.fullName}</span>
          <span className="truncate text-xs text-muted-foreground">{user?.email}</span>
          <Badge variant="secondary" className="mt-1 w-fit">
            {user?.role === "super_admin" ? "Super Admin" : "Admin"}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/dashboard/settings/profile">
            <UserRound /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/dashboard/settings/panel">
            <SlidersHorizontal /> Panel settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void save({ theme: isDark ? "light" : "dark" })}>
          {isDark ? <Sun /> : <Moon />} {isDark ? "Light" : "Dark"} mode
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href="/" target="_blank" rel="noreferrer">
            <ExternalLink /> Public portfolio
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const Shell = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { effective, save } = usePanelPreferencesContext();
  const collapsed = effective.sidebar === "collapsed";
  const compact = effective.density === "compact";

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col gap-6 overflow-y-auto border-r bg-muted/20 py-6 transition-[width] lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <Brand collapsed={collapsed} />
        <div className={collapsed ? "px-2" : "px-3"}>
          <SidebarNav collapsed={collapsed} />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Brand />
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="hidden lg:inline-flex"
            onClick={() => void save({ sidebar: collapsed ? "expanded" : "collapsed" })}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
          <div className="ml-auto">
            <UserMenu />
          </div>
        </header>
        <TenantStatusBanner />
        <main className={cn("flex-1", compact ? "p-3 lg:p-5" : "p-4 lg:p-8")}>
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </main>
        <UnsavedChangesGuard />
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
