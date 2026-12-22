import { zodResolver } from "@hookform/resolvers/zod";
import {
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Github,
  Hand,
  Linkedin,
  type LucideIcon,
  Mail,
  Phone,
  Rocket,
  Send,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { Section } from "@/shared/components/layout";
import { cn, copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import { type PublicProfile, useSendMessageMutation } from "../api";

const schema = z.object({
  senderName: z.string().trim().min(2, "Please enter your name.").max(100),
  senderEmail: z.union([z.literal(""), z.email("Enter a valid email.")]),
  subject: z.string().trim().min(2, "Please add a subject.").max(200),
  message: z.string().trim().min(2, "Please write a message.").max(5000),
});
type Values = z.infer<typeof schema>;

/** One-click topics: fill the subject so visitors only have to write the message. */
const TOPICS: { label: string; subject: string; icon: LucideIcon }[] = [
  { label: "Job opportunity", subject: "Job opportunity", icon: Briefcase },
  { label: "Freelance project", subject: "Freelance project enquiry", icon: Rocket },
  { label: "Just saying hi", subject: "Hello!", icon: Hand },
];

/** A contact method row: icon, label, value, and an optional copy button. */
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
    <div className="flex min-w-0 items-center gap-3 rounded-xl border bg-background/60 p-3 transition-colors hover:border-primary/50">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel="noopener noreferrer"
        className="min-w-0 flex-1"
      >
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-medium hover:text-primary">{value}</p>
      </a>
      {copy && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void onCopy()}
          aria-label={copied ? "Copied" : `Copy ${label.toLowerCase()}`}
        >
          {copied ? <Check className="text-emerald-500" /> : <Copy />}
        </Button>
      )}
    </div>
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
      value: profile.linkedInURL.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
      href: profile.linkedInURL,
    },
    profile?.githubURL && {
      icon: Github,
      label: "GitHub",
      value: profile.githubURL.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
      href: profile.githubURL,
    },
  ].filter(Boolean) as Parameters<typeof ContactRow>[0][];

  return (
    <Section
      id="contact"
      eyebrow="Contact"
      title="Let's work together"
      description="Hiring, have a project in mind, or just want to say hi? I'd love to hear from you."
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-8">
        {/* Left: availability and direct contact options */}
        <aside className="relative min-w-0 overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/15 via-card to-card p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/20 blur-3xl"
          />
          <div className="relative space-y-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Open to new opportunities
              </span>
              <h3 className="text-2xl font-bold tracking-tight">Get in touch directly</h3>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" /> I usually reply within 24 hours.
              </p>
            </div>

            {rows.length > 0 && (
              <div className="grid grid-cols-1 gap-3">
                {rows.map((row) => (
                  <ContactRow key={row.label} {...row} />
                ))}
              </div>
            )}

            {profile?.resume?.url && (
              <Button asChild variant="outline" className="w-full">
                <a href={profile.resume.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink /> View resume
                </a>
              </Button>
            )}
          </div>
        </aside>

        {/* Right: message form, replaced by a confirmation once sent */}
        <Card className="min-w-0 rounded-2xl">
          <CardContent className="p-6 sm:p-8">
            {sentTo ? (
              <div
                role="status"
                className="flex min-h-[420px] flex-col items-center justify-center gap-4 text-center duration-500 animate-in fade-in zoom-in-95"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                  <CheckCircle2 className="h-8 w-8" />
                </span>
                <h3 className="text-2xl font-bold">Thanks, {sentTo}!</h3>
                <p className="max-w-sm text-muted-foreground">
                  Your message is on its way. I&apos;ll get back to you as soon as I can.
                </p>
                <Button variant="outline" onClick={() => setSentTo(null)}>
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={(e) => void onSubmit(e)} className="grid gap-5" noValidate>
                <div className="space-y-2">
                  <p className="text-sm font-medium">What&apos;s this about?</p>
                  <div className="flex flex-wrap gap-2">
                    {TOPICS.map(({ label, subject: s, icon: Icon }) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={subject === s}
                        onClick={() => setValue("subject", s, { shouldValidate: true, shouldDirty: true })}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          subject === s
                            ? "border-primary bg-primary text-primary-foreground"
                            : "hover:border-primary/50 hover:text-primary",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" /> {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Your name" htmlFor="senderName" error={errors.senderName?.message}>
                    <Input
                      id="senderName"
                      autoComplete="name"
                      placeholder="Jane Doe"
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
                      autoComplete="email"
                      placeholder="jane@company.com"
                      {...register("senderEmail")}
                    />
                  </FormField>
                </div>
                <FormField label="Subject" htmlFor="subject" error={errors.subject?.message}>
                  <Input
                    id="subject"
                    placeholder="Pick a topic above or type your own"
                    {...register("subject")}
                  />
                </FormField>
                <FormField label="Message" htmlFor="message" error={errors.message?.message}>
                  <Textarea
                    id="message"
                    rows={6}
                    placeholder="Tell me a bit about the role or project…"
                    {...register("message")}
                  />
                </FormField>
                <Button
                  type="submit"
                  size="lg"
                  loading={isLoading}
                  className="w-full sm:w-auto sm:justify-self-end"
                >
                  <Send /> Send message
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </Section>
  );
};
