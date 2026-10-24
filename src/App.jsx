import "./App.css";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { ThemeProvider } from "@/components/theme-provider";
import AuthGuard from "@/components/AuthGuard";

// ── Portfolio (public) ─────────────────────────────────────────────────────
import Home from "@/pages/portfolio/Home";
import ProjectView from "@/pages/portfolio/ProjectView";
import Footer from "@/pages/portfolio/miniComponents/Footer";

// ── Auth pages ─────────────────────────────────────────────────────────────
import Login from "@/pages/dashboard/Login";
import ForgotPassword from "@/pages/dashboard/ForgotPassword";
import ResetPassword from "@/pages/dashboard/ResetPassword";

// ── Dashboard (protected) ──────────────────────────────────────────────────
import DashboardHome from "@/pages/dashboard/DashboardHome";
import ManageSkills from "@/pages/dashboard/ManageSkills";
import ManageTimeline from "@/pages/dashboard/ManageTimeline";
import ManageProjects from "@/pages/dashboard/ManageProjects";
import ViewProject from "@/pages/dashboard/ViewProject";
import UpdateProject from "@/pages/dashboard/UpdateProject";

// Only render footer on public portfolio routes
const FooterWrapper = () => {
  const { pathname } = useLocation();
  const isDashboard = pathname.startsWith("/dashboard") || pathname === "/login" || pathname.startsWith("/password");
  if (isDashboard) return null;
  return <Footer />;
};

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <Router>
        <Routes>
          {/* ── Public portfolio routes ── */}
          <Route path="/" element={<Home />} />
          <Route path="/project/:id" element={<ProjectView />} />

          {/* ── Auth routes ── */}
          <Route path="/login" element={<Login />} />
          <Route path="/password/forgot" element={<ForgotPassword />} />
          <Route path="/password/reset/:token" element={<ResetPassword />} />

          {/* ── Protected dashboard routes ── */}
          <Route
            path="/dashboard"
            element={
              <AuthGuard>
                <DashboardHome />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/skills"
            element={
              <AuthGuard>
                <ManageSkills />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/timeline"
            element={
              <AuthGuard>
                <ManageTimeline />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/projects"
            element={
              <AuthGuard>
                <ManageProjects />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/view/project/:id"
            element={
              <AuthGuard>
                <ViewProject />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/update/project/:id"
            element={
              <AuthGuard>
                <UpdateProject />
              </AuthGuard>
            }
          />
        </Routes>

        {/* Footer shown only on portfolio/public routes */}
        <FooterWrapper />
        <ToastContainer position="bottom-right" theme="dark" />
      </Router>
    </ThemeProvider>
  );
}

export default App;
