import { Link } from "react-router-dom";
import {
  FolderGit,
  History,
  Home,
  LayoutGrid,
  LogOut,
  MessageSquareMore,
  Package2,
  PanelLeft,
  PencilRuler,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import Dashboard from "./sub-components/Dashboard";
import AddSkill from "./sub-components/AddSkill";
import AddProject from "./sub-components/AddProject";
import AddSoftwareApplications from "./sub-components/AddSoftwareApplications";
import Account from "./sub-components/Account";
import { useDispatch, useSelector } from "react-redux";
import { logout, clearAllUserErrors } from "@/store/slices/userSlice";
import { toast } from "react-toastify";
import Messages from "./sub-components/Messages";
import AddTimeline from "./sub-components/AddTimeline";
import Sidebar from "./sub-components/Sidebar";
import { getAllSkills } from "@/store/slices/skillSlice";
import { getAllSoftwareApplications } from "@/store/slices/softwareApplicationSlice";
import { getAllTimeline } from "@/store/slices/timelineSlice";
import { getAllMessages } from "@/store/slices/messageSlice";
import { getAllProjects } from "@/store/slices/projectSlice";




const DashboardHome = () => {
  const [active, setActive] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const { isAuthenticated, error, user } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  
  const handleLogout = () => {
    dispatch(logout());
    toast.success("Logged Out!");
  };

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(getAllSkills());
      dispatch(getAllSoftwareApplications());
      dispatch(getAllTimeline());
      dispatch(getAllMessages());
      dispatch(getAllProjects());
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearAllUserErrors());
    }
  }, [error]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40 overflow-x-hidden">
      <Sidebar
        active={active}
        setActive={setActive}
        handleLogout={handleLogout}
        isExpanded={isExpanded}
        setIsExpanded={setIsExpanded}
      />
      <div className={`flex flex-col sm:gap-4 sm:py-4 transition-all duration-300 ${isExpanded ? "sm:pl-64" : "sm:pl-20"}`}>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6 max-[900px]:h-[100px]">
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="sm:hidden">
                <PanelLeft className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="sm:max-w-xs">
              {/* Sheet content remains the same */}
            <nav className="grid gap-6 text-lg font-medium">
              <Link
                className={`group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:text-base`}
              >
                <Package2 className="h-5 w-5 transition-all group-hover:scale-110" />
                <span className="sr-only">Acme Inc</span>
              </Link>
              <Link
                href="#"
                className={`flex items-center gap-4 px-2.5 ${
                  active === "Dashboard"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground "
                }`}
                onClick={() => setActive("Dashboard")}
              >
                <Home className="h-5 w-5" />
                Dashboard
              </Link>
              <Link
                className={`flex items-center gap-4 px-2.5 ${
                  active === "Projects"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground "
                }`}
                onClick={() => setActive("Projects")}
              >
                <FolderGit className="h-5 w-5" />
                Projects
              </Link>
              <Link
                className={`flex items-center gap-4 px-2.5 ${
                  active === "Skills"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground "
                }`}
                onClick={() => setActive("Skills")}
              >
                <PencilRuler className="h-5 w-5" />
                Skills
              </Link>
              <Link
                className={`flex items-center gap-4 px-2.5 ${
                  active === "Applications"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground "
                }`}
                onClick={() => setActive("Applications")}
              >
                <LayoutGrid className="h-5 w-5" />
                Applications
              </Link>
              <Link
                className={`flex items-center gap-4 px-2.5 ${
                  active === "Account"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground "
                }`}
                onClick={() => setActive("Account")}
              >
                <User className="h-5 w-5" />
                Account
              </Link>
              <Link
                className={`flex items-center gap-4 px-2.5 ${
                  active === "Timeline"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground "
                }`}
                onClick={() => setActive("Timeline")}
              >
                <History className="h-5 w-5" />
                Timeline
              </Link>
              <Link
                className={`flex items-center gap-4 px-2.5 ${
                  active === "Messages"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground "
                }`}
                onClick={() => setActive("Messages")}
              >
                <MessageSquareMore className="h-5 w-5" />
                Messages
              </Link>
              <Link
                className={
                  "flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                }
                onClick={handleLogout}
              >
                <LogOut className="h-5 w-5" />
                Logout
              </Link>
            </nav>
          </SheetContent>
        </Sheet>
        </div>

        <div className="flex items-center gap-4 md:grow-0 sm:mt-5 ml-auto">
          <img
            src={user && user.avatar && user.avatar.url}
            alt="avatar"
            className="w-16 h-16 rounded-full max-[900px]:hidden object-cover border-2 border-primary"
          />
          <h1 className="text-3xl max-[900px]:text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/50">
            Welcome back, {user?.fullName}
          </h1>
        </div>
      </header>
      <main className="flex-1 p-6">
        {/* Simplified component rendering */}
        <div className="mx-auto w-full max-w-6xl">
          {active === "Projects" && <AddProject />}
          {active === "Skills" && <AddSkill />}
          {active === "Applications" && <AddSoftwareApplications />}
          {active === "Timeline" && <AddTimeline />}
          {active === "Messages" && <Messages />}
          {active === "Account" && <Account />}
          {(active === "Dashboard" || !active) && <Dashboard />}
        </div>
      </main>
      </div>
    </div>
  );
};


export default DashboardHome;
