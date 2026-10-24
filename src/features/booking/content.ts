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
    text: "Update projects and skills from a simple dashboard. No code, no redeploys.",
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
  { title: "A short call", text: "15 minutes to understand what you need." },
  { title: "Your workspace is ready", text: "You get your sign-in details and start publishing." },
];
