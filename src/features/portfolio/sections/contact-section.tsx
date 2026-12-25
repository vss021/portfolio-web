import { Check, Copy, Github, Linkedin, type LucideIcon, Mail, Phone } from "lucide-react";
import { lazy, Suspense, useState } from "react";

import { LoadingState } from "@/shared/components/states";
import { cn, copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { type PublicProfile } from "../api";
import { SiteSection } from "../components/site-section";
import { contactFormEnabled } from "../lib/site-profile";

const FormUnavailable = () => (
  <p role="alert" className="mt-4 text-muted-foreground">
    The form couldn&apos;t load. Reload the page to try again.
  </p>
);

/** If its code can't be fetched, only the form is replaced, not the whole portfolio. */
const ContactForm = lazy(() =>
  import("./contact-form").then(
    (m) => ({ default: m.ContactForm }),
    () => ({ default: FormUnavailable }),
  ),
);

const stripProtocol = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** A direct contact method: label, value as a link, and an optional copy button. */
const ContactRow = ({
  icon: Icon,
  label,
  value,
  href,
  copy,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  href: string;
  copy?: boolean;
}) => {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    if (await copyToClipboard(value)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <li className="flex min-w-0 items-center gap-4 py-3.5">
      <Icon aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <a
          href={href}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel="noopener noreferrer"
          translate="no"
          className="block truncate font-medium underline decoration-border underline-offset-4 hover:decoration-primary"
        >
          {value}
        </a>
      </div>
      {copy && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-11 w-11"
          onClick={() => void onCopy()}
          aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        >
          {copied ? <Check className="text-primary" /> : <Copy />}
        </Button>
      )}
    </li>
  );
};

export const ContactSection = ({
  profile,
  eyebrow,
}: {
  profile?: PublicProfile | undefined;
  eyebrow?: string;
}) => {
  const formEnabled = contactFormEnabled(profile);
  const rows = [
    profile?.contactEmail && {
      icon: Mail,
      label: "Email",
      value: profile.contactEmail,
      href: `mailto:${profile.contactEmail}`,
      copy: true,
    },
    profile?.phone && {
      icon: Phone,
      label: "Phone",
      value: profile.phone,
      href: `tel:${profile.phone.replace(/[^\d+]/g, "")}`,
      copy: true,
    },
    profile?.linkedInURL && {
      icon: Linkedin,
      label: "LinkedIn",
      value: stripProtocol(profile.linkedInURL),
      href: profile.linkedInURL,
    },
    profile?.githubURL && {
      icon: Github,
      label: "GitHub",
      value: stripProtocol(profile.githubURL),
      href: profile.githubURL,
    },
  ].filter(Boolean) as Parameters<typeof ContactRow>[0][];

  return (
    <SiteSection
      id="contact"
      title="Get in touch"
      tone="band"
      {...(eyebrow && { eyebrow })}
      intro="Have a role, a project or a question? I'd like to hear about it."
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
        {/* Direct contact first: the fastest route for recruiters */}
        <div className={cn(formEnabled ? "lg:col-span-5" : "lg:col-span-7")}>
          {!rows.length && !formEnabled && (
            <p className="text-muted-foreground">Contact details aren&apos;t available yet.</p>
          )}
          {rows.length > 0 && (
            <>
              <h3 className="font-semibold">Reach me directly</h3>
              <ul className="mt-2 divide-y border-y">
                {rows.map((row) => (
                  <ContactRow key={row.label} {...row} />
                ))}
              </ul>
            </>
          )}
        </div>

        {formEnabled && (
          <div aria-live="polite" className="rounded-surface border bg-background p-6 sm:p-8 lg:col-span-7">
            <h3 className="text-lg font-semibold">Send a message</h3>
            <Suspense fallback={<LoadingState className="min-h-[30rem]" />}>
              <ContactForm />
            </Suspense>
          </div>
        )}
      </div>
    </SiteSection>
  );
};
