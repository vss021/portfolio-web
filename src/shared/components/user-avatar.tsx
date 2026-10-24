import { cn } from "@/shared/lib/utils";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";

/** Initials on the accent colour (follows the panel accent preference). */
export const UserAvatar = ({ name, className }: { name: string | undefined; className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground",
      className,
    )}
  >
    {initials(name)}
  </span>
);
