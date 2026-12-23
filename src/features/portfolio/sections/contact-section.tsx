import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Github, Linkedin, type LucideIcon, Mail, Phone } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { cn, copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import { type PublicProfile, useSendMessageMutation } from "../api";
import { SiteSection } from "../components/site-section";
import { contactFormEnabled } from "../lib/site-profile";

const schema = z.object({
  /** Honeypot: hidden from people (and screen readers); bots tend to fill every field. */
  website: z.string().max(200),
  senderName: z.string().trim().min(2, "Enter your name.").max(100),
  senderEmail: z.email("Enter your email, like jane@company.com, so I can reply."),
  subject: z.string().trim().min(2, "Pick a topic above or write a subject.").max(200),
  message: z.string().trim().min(2, "Write a message.").max(5000),
});
type Values = z.infer<typeof schema>;

/** One-click topics: fill the subject so visitors only have to write the message. */
const TOPICS = [
  { label: "Job opportunity", subject: "Job opportunity" },
  { label: "Project enquiry", subject: "Project enquiry" },
  { label: "Just saying hi", subject: "Hello!" },
];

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
  const [send, { isLoading }] = useSendMessageMutation();
  const [sent, setSent] = useState<{ name: string } | null>(null);
  const formEnabled = contactFormEnabled(profile);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { website: "", senderName: "", senderEmail: "", subject: "", message: "" },
  });
  const subject = watch("subject");

  const onSubmit = handleSubmit(async ({ senderEmail, ...values }) => {
    try {
      await send({ ...values, senderEmail }).unwrap();
      setSent({ name: values.senderName.split(" ")[0] ?? values.senderName });
      reset();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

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
            {sent ? (
              <div
                role="status"
                className="mt-4 rounded-lg border border-l-[3px] border-l-primary bg-card p-6"
              >
                <p className="text-lg font-semibold">Message sent. Thanks, {sent.name}.</p>
                <p className="mt-1.5 text-muted-foreground">
                  I'll reply to the email you gave as soon as I can.
                </p>
                <Button variant="outline" className="mt-5" onClick={() => setSent(null)}>
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={(e) => void onSubmit(e)} className="mt-4 grid gap-5" noValidate>
                <div aria-hidden className="absolute -left-[10000px] h-px w-px overflow-hidden">
                  <label htmlFor="contact-website">Leave this field empty</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    {...register("website")}
                  />
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">Topic</legend>
                  <div className="flex flex-wrap gap-2">
                    {TOPICS.map(({ label, subject: s }) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={subject === s}
                        onClick={() => setValue("subject", s, { shouldValidate: true, shouldDirty: true })}
                        className={cn(
                          "min-h-11 rounded-md border px-3.5 text-sm transition-colors",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                          subject === s
                            ? "border-primary bg-primary text-primary-foreground"
                            : "bg-card hover:border-foreground/40",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Your name (required)"
                    htmlFor="senderName"
                    error={errors.senderName?.message}
                  >
                    <Input
                      id="senderName"
                      aria-required="true"
                      autoComplete="name"
                      placeholder="Jane Doe…"
                      {...register("senderName")}
                    />
                  </FormField>
                  <FormField
                    label="Email (required)"
                    htmlFor="senderEmail"
                    error={errors.senderEmail?.message}
                    hint="So I can reply."
                  >
                    <Input
                      id="senderEmail"
                      aria-required="true"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      spellCheck={false}
                      placeholder="jane@company.com…"
                      {...register("senderEmail")}
                    />
                  </FormField>
                </div>
                <FormField label="Subject (required)" htmlFor="subject" error={errors.subject?.message}>
                  <Input
                    id="subject"
                    aria-required="true"
                    autoComplete="off"
                    placeholder="A role at Acme…"
                    {...register("subject")}
                  />
                </FormField>
                <FormField label="Message (required)" htmlFor="message" error={errors.message?.message}>
                  <Textarea
                    id="message"
                    aria-required="true"
                    rows={6}
                    autoComplete="off"
                    placeholder="A few lines about the role or project…"
                    {...register("message")}
                  />
                </FormField>
                <Button
                  type="submit"
                  size="lg"
                  loading={isLoading}
                  className="w-full sm:w-auto sm:justify-self-start"
                >
                  {isLoading ? "Sending…" : "Send message"}
                </Button>
              </form>
            )}
          </div>
        )}
      </div>
    </SiteSection>
  );
};
