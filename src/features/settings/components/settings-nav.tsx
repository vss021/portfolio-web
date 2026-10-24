import { SlidersHorizontal, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";

import { cn } from "@/shared/lib/utils";

const LINKS = [
  { to: "/dashboard/settings/profile", label: "Profile", icon: UserRound },
  { to: "/dashboard/settings/panel", label: "Panel", icon: SlidersHorizontal },
];

/** Tabs between the settings pages (each is its own URL). */
export const SettingsNav = () => (
  <nav aria-label="Settings" className="flex gap-1 border-b">
    {LINKS.map(({ to, label, icon: Icon }) => (
      <NavLink
        key={to}
        to={to}
        className={({ isActive }) =>
          cn(
            "-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            isActive
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )
        }
      >
        <Icon className="h-4 w-4" />
        {label}
      </NavLink>
    ))}
  </nav>
);
