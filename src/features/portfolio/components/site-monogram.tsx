import { Link } from "react-router-dom";

import { initialsOf } from "../lib/site-profile";

/**
 * The site's home link as the owner's initials ("Vijay Singh Saud" → "VSS"),
 * set in the mono face. Screen readers and the tooltip get the full name.
 */
export const SiteMonogram = ({ name }: { name: string | undefined }) => {
  const label = name ?? "Portfolio";
  return (
    <Link
      to="/"
      translate="no"
      title={label}
      aria-label={`${label}, home`}
      className="inline-flex h-9 shrink-0 items-center rounded-md border px-2.5 font-code text-sm font-medium tracking-[0.12em] transition-colors duration-150 hover:border-primary hover:text-primary"
    >
      <span aria-hidden>{name ? initialsOf(name, 3) : "Home"}</span>
    </Link>
  );
};
