import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

/** Centered card used by the sign-in and password pages. */
export const AuthCard = ({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
    <div className="w-full max-w-sm space-y-6">
      <Link to="/" className="block text-center text-sm text-muted-foreground hover:text-foreground">
        ← Back to portfolio
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
      {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
    </div>
  </div>
);
