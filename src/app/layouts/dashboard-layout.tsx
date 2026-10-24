import { AlertTriangle, ExternalLink, LogOut, Menu, Moon, Sun } from "lucide-react";
import { Suspense, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useLogoutMutation, useSession } from "@/features/auth";
import { LoadingState } from "@/shared/components/states";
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

import { NAVIGATION } from "../navigation";

const SidebarNav = ({ onNavigate }: { onNavigate?: () => void }) => {
  const { can } = useSession();
  const sections = NAVIGATION.map((s) => ({
    ...s,
    items: s.items.filter((i) => !i.permission || can(i.permission)),
  })).filter((s) => s.items.length);

  return (
    <nav aria-label="Dashboard" className="grid gap-6">
      {sections.map((section, i) => (
        <div key={section.title ?? i} className="grid gap-1">
          {section.title && (
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {section.title}
            </p>
          )}
          {section.items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={`${to}-${label}`}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                  isActive && "bg-muted text-foreground",
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
};

const Brand = () => {
  const { user, tenant } = useSession();
  return (
    <div className="grid gap-1 px-3">
      <span className="text-lg font-semibold">
        {user?.role === "super_admin" ? "Platform Console" : "Workspace"}
      </span>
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
  const { theme, setTheme } = useTheme();
  const [logout] = useLogoutMutation();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold">
            {user?.fullName.charAt(0).toUpperCase()}
          </span>
          <span className="hidden max-w-40 truncate sm:inline">{user?.fullName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="grid gap-1 font-normal">
          <span className="truncate text-sm font-medium text-foreground">{user?.email}</span>
          <Badge variant="secondary" className="w-fit">
            {user?.role === "super_admin" ? "Super Admin" : "Admin"}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun /> : <Moon />} {theme === "dark" ? "Light" : "Dark"} mode
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href="/" target="_blank" rel="noreferrer">
            <ExternalLink /> Public portfolio
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** Shell for /dashboard/*: sidebar (role-aware), top bar, tenant status banner. */
export const DashboardLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r bg-muted/20 py-6 lg:flex">
        <Brand />
        <div className="px-3">
          <SidebarNav />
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
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
          <div className="ml-auto">
            <UserMenu />
          </div>
        </header>
        <TenantStatusBanner />
        <main className="flex-1 p-4 lg:p-8">
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
