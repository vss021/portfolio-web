import { Link } from "react-router-dom";
import {
  FolderGit,
  History,
  Home,
  LayoutGrid,
  LogOut,
  MessageSquareMore,
  Package2,
  PencilRuler,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const Sidebar = ({ active, setActive, handleLogout, isExpanded, setIsExpanded }) => {
  const navItems = [
    { name: "Dashboard", icon: Home },
    { name: "Projects", icon: FolderGit },
    { name: "Skills", icon: PencilRuler },
    { name: "Applications", icon: LayoutGrid },
    { name: "Timeline", icon: History },
    { name: "Messages", icon: MessageSquareMore },
    { name: "Account", icon: User },
  ];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 hidden flex-col border-r bg-slate-900 text-slate-100 transition-all duration-300 ease-in-out sm:flex ${
        isExpanded ? "w-64" : "w-20"
      }`}
    >
      {/* Top Header */}
      <div className="flex h-16 items-center px-4">
        <div className={`flex items-center gap-2 overflow-hidden transition-all duration-300 ${isExpanded ? "w-auto opacity-100" : "w-0 opacity-0"}`}>
          <Package2 className="h-6 w-6 shrink-0 text-primary" />
          <span className="text-lg font-bold truncate">My Portfolio</span>
        </div>
        {!isExpanded && (
          <Package2 className="mx-auto h-6 w-6 shrink-0 text-primary transition-all duration-300" />
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-1 flex-col gap-2 px-3 py-4">
        {navItems.map((item) => (
          <TooltipProvider key={item.name} delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  className={`group flex items-center rounded-lg px-3 py-3 transition-colors duration-200 ${
                    active === item.name || (active === "" && item.name === "Dashboard")
                      ? "bg-primary/20 text-primary font-semibold"
                      : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  } ${isExpanded ? "justify-start" : "justify-center"}`}
                  onClick={() => setActive(item.name)}
                >
                  <item.icon className={`h-5 w-5 shrink-0 ${isExpanded ? "mr-3" : ""}`} />
                  <span
                    className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                      isExpanded ? "w-auto opacity-100" : "w-0 opacity-0"
                    }`}
                  >
                    {item.name}
                  </span>
                </Link>
              </TooltipTrigger>
              {!isExpanded && (
                <TooltipContent side="right" className="ml-2 bg-slate-800 text-slate-100 border-slate-700">
                  {item.name}
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        ))}
      </nav>

      {/* Bottom Actions */}
      <nav className="mt-auto flex flex-col gap-2 px-3 py-4 border-t border-slate-800">
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
                className={`group flex items-center rounded-lg px-3 py-3 text-slate-400 transition-colors duration-200 hover:bg-slate-800 hover:text-slate-100 ${
                  isExpanded ? "justify-start" : "justify-center"
                }`}
              >
                {isExpanded ? (
                  <ChevronLeft className="h-5 w-5 shrink-0 mr-3" />
                ) : (
                  <ChevronRight className="h-5 w-5 shrink-0" />
                )}
                <span
                  className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                    isExpanded ? "w-auto opacity-100" : "w-0 opacity-0"
                  }`}
                >
                  Collapse
                </span>
              </button>
            </TooltipTrigger>
            {!isExpanded && (
              <TooltipContent side="right" className="ml-2 bg-slate-800 text-slate-100 border-slate-700">
                Expand sidebar
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
        <div className="border-t border-slate-800" />
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                className={`group flex items-center rounded-lg px-3 py-3 text-slate-400 transition-colors duration-200 hover:bg-red-500/10 hover:text-red-500 ${
                  isExpanded ? "justify-start" : "justify-center"
                }`}
                onClick={handleLogout}
              >
                <LogOut className={`h-5 w-5 shrink-0 ${isExpanded ? "mr-3" : ""}`} />
                <span
                  className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                    isExpanded ? "w-auto opacity-100" : "w-0 opacity-0"
                  }`}
                >
                  Logout
                </span>
              </Link>
            </TooltipTrigger>
            {!isExpanded && (
              <TooltipContent side="right" className="ml-2 bg-slate-800 text-slate-100 border-slate-700">
                Logout
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </nav>
    </aside>
  );
};

export default Sidebar;
