import { FolderKanban, Globe, type LucideIcon, PenLine } from "lucide-react";

/** Bump together with the backend's CURRENT_CONSENT_VERSION when the notice changes. */
export const PRIVACY_NOTICE_VERSION = "2026-10";

export const BENEFITS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Globe,
    title: "A portfolio site of your own",
    text: "A fast, professional page for your projects, skills and experience.",
  },
  {
    icon: PenLine,
    title: "Edit everything yourself",
    text: "Update projects and skills from a simple dashboard. Changes show on your site within a minute.",
  },
  {
    icon: FolderKanban,
    title: "Set up with you",
    text: "We configure your workspace and hand it over ready to publish.",
  },
];

/** What happens after submitting: mirrors the onboarding lifecycle on the platform. */
export const NEXT_STEPS = [
  { title: "We review your request", text: "Usually within one business day." },
  { title: "A short demo", text: "We email you a time and a meeting link. About 30 minutes." },
  {
    title: "Your workspace is ready",
    text: "You accept the emailed invitation, choose a password and start publishing.",
  },
];
