import { Link } from "react-router-dom";

import { EmptyState } from "@/shared/components/states";
import { Button } from "@/shared/ui/button";

export const NotFound = () => (
  <EmptyState
    className="m-8 min-h-[60vh]"
    title="Page not found"
    description="The page you're looking for doesn't exist."
    action={
      <Button asChild variant="outline">
        <Link to="/">Go home</Link>
      </Button>
    }
  />
);
