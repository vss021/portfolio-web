import type { PublicProfile } from "../api";
import { SiteSection } from "../components/site-section";

/** "What I can help with": the owner's offer, right before the contact form. */
export const ServicesSection = ({
  services,
  eyebrow,
}: {
  services: NonNullable<PublicProfile["services"]>;
  eyebrow?: string;
}) => (
  <SiteSection id="services" title="What I can help with" {...(eyebrow && { eyebrow })}>
    <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {services.map(({ title, description }) => (
        <li key={title} className="border-t pt-5">
          <h3 className="text-[1.0625rem] font-semibold leading-snug">{title}</h3>
          {description && <p className="mt-2 leading-[1.65] text-muted-foreground">{description}</p>}
        </li>
      ))}
    </ul>
  </SiteSection>
);
