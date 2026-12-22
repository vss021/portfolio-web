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
import { personal } from "../config/personal";

const schema = z.object({
  senderName: z.string().trim().min(2, "Enter your name.").max(100),
  senderEmail: z.union([z.literal(""), z.email("Enter a valid email, like jane@company.com.")]),
  subject: z.string().trim().min(2, "Pick a topic above or write a subject.").max(200),
  message: z.string().trim().min(2, "Write a message.").max(5000),
});
type Values = z.infer<typeof schema>;

/** One-click topics: fill the subject so visitors only have to write the message. */
const TOPICS = [
  { label: "Job opportunity", subject: "Job opportunity" },
  { label: "Freelance project", subject: "Freelance project enquiry" },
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

export const ContactSection = ({ profile }: { profile?: PublicProfile | undefined }) => {
  const [send, { isLoading }] = useSendMessageMutation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { senderName: "", senderEmail: "", subject: "", message: "" },
  });
  const subject = watch("subject");

  const onSubmit = handleSubmit(async ({ senderEmail, ...values }) => {
    try {
      await send({ ...values, ...(senderEmail && { senderEmail }) }).unwrap();
      setSentTo(values.senderName.split(" ")[0] ?? values.senderName);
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
      title="Contact"
      tone="band"
      intro={
        personal.openToWork
          ? "Open to backend roles and freelance work. I usually reply within a day."
          : "I usually reply within a day."
      }
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
        {/* Direct contact first: the fastest route for recruiters */}
        <div className="lg:col-span-5">
          <p className="max-w-[30ch] [text-wrap:balance] text-[clamp(1.375rem,1.2rem+0.8vw,1.75rem)] font-medium leading-snug tracking-[-0.01em]">
            Hiring for a backend role, or need an API built? I&apos;d like to hear about it.
          </p>
          {rows.length > 0 && (
            <>
              <h3 className="mt-10 font-semibold">Reach me directly</h3>
              <ul className="mt-2 divide-y border-y">
                {rows.map((row) => (
                  <ContactRow key={row.label} {...row} />
                ))}
              </ul>
            </>
          )}
        </div>

        <div aria-live="polite" className="rounded-lg border bg-background p-6 sm:p-8 lg:col-span-7">
          <h3 className="text-lg font-semibold">Send a message</h3>
          {sentTo ? (
            <div role="status" className="mt-4 rounded-lg border border-l-[3px] border-l-primary bg-card p-6">
              <p className="text-lg font-semibold">Message sent. Thanks, {sentTo}.</p>
              <p className="mt-1.5 text-muted-foreground">
                I&apos;ll reply to the email you gave as soon as I can.
              </p>
              <Button variant="outline" className="mt-5" onClick={() => setSentTo(null)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={(e) => void onSubmit(e)} className="mt-4 grid gap-5" noValidate>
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
                <FormField label="Your name" htmlFor="senderName" error={errors.senderName?.message}>
                  <Input
                    id="senderName"
                    autoComplete="name"
                    placeholder="Jane Doe…"
                    {...register("senderName")}
                  />
                </FormField>
                <FormField
                  label="Email"
                  htmlFor="senderEmail"
                  error={errors.senderEmail?.message}
                  hint="Optional, but needed for a reply."
                >
                  <Input
                    id="senderEmail"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    placeholder="jane@company.com…"
                    {...register("senderEmail")}
                  />
                </FormField>
              </div>
              <FormField label="Subject" htmlFor="subject" error={errors.subject?.message}>
                <Input
                  id="subject"
                  autoComplete="off"
                  placeholder="Backend role at Acme…"
                  {...register("subject")}
                />
              </FormField>
              <FormField label="Message" htmlFor="message" error={errors.message?.message}>
                <Textarea
                  id="message"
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
      </div>
    </SiteSection>
  );
};
