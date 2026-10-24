import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { Button } from "@/shared/ui/button";

import { BookingForm, type BookingValues } from "./components/booking-form";
import { NextSteps } from "./components/next-steps";
import { BENEFITS } from "./content";

/** Outcome-focused intro (left column on desktop). */
const Pitch = () => (
  <div className="space-y-5">
    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
      Your portfolio starts here
    </p>
    <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
      Your work deserves a <span className="underline-gradient">better home</span>.
    </h1>
    <p className="max-w-md text-lg text-muted-foreground">
      Request a portfolio workspace and bring your projects, skills and experience together in one place.
    </p>
  </div>
);

const Benefits = () => (
  <ul className="grid gap-5">
    {BENEFITS.map(({ icon: Icon, title, text }) => (
      <li key={title} className="flex gap-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-card text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{text}</p>
        </div>
      </li>
    ))}
  </ul>
);

/** Glowing surface shared by the form and the success state (reference: soft panel glow). */
const Panel = ({ children }: { children: React.ReactNode }) => (
  <div className="relative">
    <div
      aria-hidden
      className="absolute -inset-px -z-10 rounded-2xl bg-gradient-to-b from-primary/40 via-primary/10 to-transparent opacity-70 blur-xl"
    />
    <div className="rounded-2xl border bg-card/80 p-6 shadow-2xl shadow-black/20 backdrop-blur sm:p-8">
      {children}
    </div>
  </div>
);

const Success = ({ values, onReset }: { values: BookingValues; onReset: () => void }) => (
  <div className="space-y-6">
    <div className="space-y-3">
      <CheckCircle2 className="h-10 w-10 text-emerald-500" />
      <h2 className="text-2xl font-semibold tracking-tight">Request received</h2>
      <p className="text-muted-foreground">
        Thanks, {values.name.split(" ")[0]}. We&apos;ll contact you at{" "}
        <span className="font-medium text-foreground">{values.email}</span> about{" "}
        <span className="font-medium text-foreground">{values.portfolioName}</span>.
      </p>
    </div>
    <NextSteps completed={1} />
    <div className="flex flex-wrap gap-3 border-t pt-6">
      <Button asChild>
        <Link to="/">Back to portfolio</Link>
      </Button>
      <Button variant="ghost" onClick={onReset}>
        Submit another request
      </Button>
    </div>
  </div>
);

/**
 * "/booking": onboarding request. The platform reviews requests before a
 * workspace is created (lead → call → approval → provisioning), so this
 * collects only what's needed to start that conversation.
 */
export const BookingPage = () => {
  const [submitted, setSubmitted] = useState<BookingValues>();
  // Remount the form on "submit another" so every field and error is cleared.
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    document.title = "Request your portfolio workspace";
  }, []);

  return (
    <div className="relative isolate overflow-hidden">
      <div aria-hidden className="bg-grid absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="absolute left-1/2 top-24 -z-10 h-[480px] w-[900px] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <Container className="grid max-w-6xl items-start gap-10 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-24">
        {/* Left: outcome + proof. On mobile the form follows the headline directly. */}
        <div className="space-y-10 lg:sticky lg:top-28">
          <Pitch />
          <div className="hidden space-y-10 lg:block">
            <Benefits />
            <div className="space-y-4">
              <p className="text-sm font-semibold">What happens next</p>
              <NextSteps />
            </div>
          </div>
        </div>

        <Panel>
          {submitted ? (
            <Success
              values={submitted}
              onReset={() => {
                setSubmitted(undefined);
                setFormKey((k) => k + 1);
              }}
            />
          ) : (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-xl font-semibold tracking-tight">Request your workspace</h2>
                <p className="text-sm text-muted-foreground">
                  Start with three details. You can customise everything later.
                </p>
              </div>
              <BookingForm key={formKey} onSuccess={setSubmitted} />
              <p className="text-center text-sm text-muted-foreground">
                Already have a workspace?{" "}
                <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          )}
        </Panel>

        {/* Mobile: benefits and steps after the form. */}
        <div className="space-y-10 lg:hidden">
          <Benefits />
          <div className="space-y-4">
            <p className="text-sm font-semibold">What happens next</p>
            <NextSteps />
          </div>
        </div>
      </Container>
    </div>
  );
};
