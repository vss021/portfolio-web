import { Link } from "react-router-dom";

import { useProfileQuery } from "../api";

/** Public site footer: links come from the profile; platform links for prospects and admins. */
export const SiteFooter = () => {
  const { data: profile } = useProfileQuery();
  const links = [
    { label: "LinkedIn", href: profile?.linkedInURL },
    { label: "GitHub", href: profile?.githubURL },
    { label: "Email", href: profile?.contactEmail && `mailto:${profile.contactEmail}` },
  ].filter((l): l is { label: string; href: string } => Boolean(l.href));

  return (
    <footer className="mx-auto mt-16 w-full max-w-[1050px] px-5 pb-8">
      <hr className="border-t-2" />
      <div className="mt-6 flex flex-col items-center gap-4 text-center">
        <p className="text-tubeLight-effect justify-center text-2xl tracking-[8px]">Thanks for scrolling</p>
        {links.length > 0 && (
          <nav aria-label="Social links" className="flex gap-6 text-sm">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} {profile?.fullName ?? ""}. All rights reserved.
        </p>
        <p className="text-xs text-muted-foreground">
          Want a portfolio like this?{" "}
          <Link to="/booking" className="font-medium text-foreground underline-offset-4 hover:underline">
            Book a demo
          </Link>
          {" · "}
          <Link to="/login" className="hover:text-foreground">
            Sign in
          </Link>
        </p>
      </div>
    </footer>
  );
};
