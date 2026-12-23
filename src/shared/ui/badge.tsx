import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/shared/lib/utils";

/* Semantic variants lead with a dot so state is not told by colour alone. */
const dot = "before:h-1.5 before:w-1.5 before:shrink-0 before:rounded-full before:bg-current";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        /** Solid red: rare emphasis only. Status badges use `danger`. */
        destructive: "border-transparent bg-destructive text-destructive-foreground",
        outline: "text-foreground",
        success: `border-transparent bg-success-subtle text-success ${dot}`,
        warning: `border-transparent bg-warning-subtle text-warning ${dot}`,
        info: `border-transparent bg-info-subtle text-info ${dot}`,
        /** "In motion" states (contacted, awaiting acceptance). */
        progress: `border-transparent bg-progress-subtle text-progress ${dot}`,
        /** @deprecated Use `progress`. Kept so existing call sites compile. */
        violet: `border-transparent bg-progress-subtle text-progress ${dot}`,
        danger: `border-transparent bg-danger-subtle text-danger ${dot}`,
        muted: "border-transparent bg-muted text-muted-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export const Badge = ({ className, variant, ...props }: BadgeProps) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props} />
);
