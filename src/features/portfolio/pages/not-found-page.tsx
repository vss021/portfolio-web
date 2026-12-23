import { Link, useLocation } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { Button } from "@/shared/ui/button";

/**
 * The public 404, inside the site's header and footer. The mono line echoes
 * the site's request/response motif: the path that was asked for, and the answer.
 */
export const NotFoundContent = ({
  title = "This page doesn't exist",
  description = "It may have moved, or the link may be wrong.",
  path,
}: {
  title?: string;
  description?: string;
  path?: string;
}) => {
  const { pathname } = useLocation();
  return (
    <Container className="py-20 sm:py-28">
      <div className="max-w-[60ch]">
        <p className="font-code text-[0.8125rem] text-muted-foreground">
          GET {path ?? pathname} <span className="text-destructive">404 Not Found</span>
        </p>
        <h1 className="mt-4 text-[clamp(1.875rem,1.4rem+1.6vw,2.375rem)] font-semibold leading-[1.15] tracking-[-0.02em]">
          {title}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">{description}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/#projects">See my work</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/#contact">Get in touch</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/">Home</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
};

export const PublicNotFoundPage = () => <NotFoundContent />;
