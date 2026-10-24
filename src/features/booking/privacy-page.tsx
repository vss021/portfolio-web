import { useEffect } from "react";

import { Container } from "@/shared/components/layout";

import { PRIVACY_NOTICE_VERSION } from "./content";

const ITEMS = [
  {
    title: "What we collect",
    text: "Your name, email address and portfolio name, plus anything you choose to add (phone number, role, preferred call time and notes).",
  },
  {
    title: "Why",
    text: "Only to contact you about setting up your portfolio workspace. We don't send marketing emails or sell your details.",
  },
  {
    title: "Who can see it",
    text: "Only the platform team that reviews onboarding requests.",
  },
  {
    title: "How long we keep it",
    text: "Until your request is completed or closed, then for a limited period for record keeping. Ask us any time to delete it.",
  },
  {
    title: "Your choices",
    text: "Reply to any of our emails to update or delete your details, or to withdraw your request.",
  },
];

/** "/privacy": the notice linked from the booking consent checkbox. */
export const PrivacyPage = () => {
  useEffect(() => {
    document.title = "Privacy notice";
  }, []);

  return (
    <Container className="max-w-3xl space-y-10 py-16 sm:py-24">
      <header className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Privacy notice</p>
        <h1 className="text-4xl font-bold tracking-tight">How we use your details</h1>
        <p className="text-muted-foreground">
          Applies to workspace requests submitted through this site. Version {PRIVACY_NOTICE_VERSION}.
        </p>
      </header>
      <dl className="divide-y rounded-2xl border">
        {ITEMS.map((item) => (
          <div key={item.title} className="grid gap-1 p-6 sm:grid-cols-[180px_1fr] sm:gap-6">
            <dt className="font-medium">{item.title}</dt>
            <dd className="text-muted-foreground">{item.text}</dd>
          </div>
        ))}
      </dl>
    </Container>
  );
};
