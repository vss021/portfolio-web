import { Link, useLocation } from "react-router-dom";

import { EmptyState } from "@/shared/components/states";
import { Button } from "@/shared/ui/button";

/** Inside the dashboard, "home" is the dashboard, not the public site. */
export const NotFound = () => {
  const inDashboard = useLocation().pathname.startsWith("/dashboard");
  return (
    <EmptyState
      className="m-8 min-h-[60vh]"
      title="Page not found"
      description="The page you're looking for doesn't exist or has moved."
      action={
        <Button asChild variant="outline">
          <Link to={inDashboard ? "/dashboard" : "/"}>{inDashboard ? "Back to dashboard" : "Go home"}</Link>
        </Button>
      }
    />
  );
};
