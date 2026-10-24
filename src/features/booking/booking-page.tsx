import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck, CheckCircle2, LayoutDashboard, Palette, Rocket } from "lucide-react";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";

import { apiErrorBody, getErrorMessage, getFieldErrors } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { Container } from "@/shared/components/layout";
import { toDateTimeLocal, userTimezone } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/misc";
import { Textarea } from "@/shared/ui/textarea";

import { useSubmitBookingMutation } from "./api";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.email("Enter a valid email."),
  phone: z.union([z.literal(""), z.string().regex(/^\+?[\d\s\-()]{7,20}$/, "Enter a valid phone number.")]),
  portfolioName: z.string().trim().min(2, "What should your portfolio be called?").max(120),
  profession: z.string().trim().max(120),
  message: z.string().trim().max(3000),
  preferredDemoAt: z
    .string()
    .refine((v) => !v || new Date(v).getTime() > Date.now(), "Choose a time in the future."),
  consent: z.boolean().refine((v) => v, "Please accept the privacy notice to continue."),
  /** Spam trap (see the hidden field below). */
  trap: z.string(),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = {
  name: "",
  email: "",
  phone: "",
  portfolioName: "",
  profession: "",
  message: "",
  preferredDemoAt: "",
  consent: false,
  trap: "",
};

const BENEFITS = [
  { icon: Palette, title: "Your own portfolio", text: "A fast, polished site you can share anywhere." },
  {
    icon: LayoutDashboard,
    title: "Easy dashboard",
    text: "Update projects, skills and experience yourself.",
  },
  { icon: Rocket, title: "We set it up", text: "We onboard you and hand over a ready workspace." },
];

/** "/booking": a prospect requests a demo. Creates a lead; never an account. */
export const BookingPage = () => {
  const [submit, { isLoading, isSuccess, error, reset: resetMutation }] = useSubmitBookingMutation();
  const {
    register,
    handleSubmit,
    control,
    reset: resetForm,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  // Earliest selectable demo time: now (local), recomputed per mount.
  const minDateTime = useMemo(() => toDateTimeLocal(new Date()), []);

  const serverFieldErrors = getFieldErrors(error);
  const fieldError = (name: keyof Values) => errors[name]?.message ?? serverFieldErrors[name];
  const rateLimited = apiErrorBody(error)?.code === "RATE_LIMITED";

  const onSubmit = handleSubmit(async ({ preferredDemoAt, phone, profession, message, trap, ...values }) => {
    await submit({
      ...values,
      consent: true,
      timezone: userTimezone(),
      ...(phone && { phone }),
      ...(profession && { profession }),
      ...(message && { message }),
      // The API calls the spam trap `website`; the DOM name avoids browser autofill.
      ...(trap && { website: trap }),
      ...(preferredDemoAt && { preferredDemoAt: new Date(preferredDemoAt).toISOString() }),
    })
      .unwrap()
      .catch(() => undefined); // rendered from `error`
  });

  const startOver = () => {
    resetForm(EMPTY);
    resetMutation();
  };

  return (
    <Container className="grid gap-10 py-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:py-20">
      <div className="space-y-8 lg:pt-6">
        <div className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Book a demo</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Get a portfolio like this one</h1>
          <p className="text-lg text-muted-foreground">
            Book a short demo. We&apos;ll walk you through the platform and set up your workspace.
          </p>
        </div>
        <ul className="space-y-5">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <Card>
        {isSuccess ? (
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <h2 className="text-2xl font-semibold">Request received</h2>
            <p className="max-w-sm text-muted-foreground">
              Thanks! We&apos;ll contact you shortly to schedule your demo.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={startOver}>
                Submit another
              </Button>
              <Button asChild>
                <Link to="/">Back to portfolio</Link>
              </Button>
            </div>
          </CardContent>
        ) : (
          <>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck className="h-5 w-5 text-primary" /> Your details
              </CardTitle>
              <CardDescription>Takes under a minute. Fields marked * are required.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void onSubmit(e)} className="relative grid gap-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Full name" htmlFor="name" required error={fieldError("name")}>
                    <Input
                      id="name"
                      autoComplete="name"
                      aria-invalid={!!fieldError("name")}
                      {...register("name")}
                    />
                  </FormField>
                  <FormField label="Email" htmlFor="email" required error={fieldError("email")}>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={!!fieldError("email")}
                      {...register("email")}
                    />
                  </FormField>
                  <FormField label="Phone" htmlFor="phone" error={fieldError("phone")}>
                    <Input id="phone" type="tel" autoComplete="tel" {...register("phone")} />
                  </FormField>
                  <FormField label="Profession" htmlFor="profession" error={fieldError("profession")}>
                    <Input id="profession" placeholder="e.g. Designer" {...register("profession")} />
                  </FormField>
                </div>
                <FormField
                  label="Portfolio / brand name"
                  htmlFor="portfolioName"
                  required
                  error={fieldError("portfolioName")}
                >
                  <Input
                    id="portfolioName"
                    aria-invalid={!!fieldError("portfolioName")}
                    {...register("portfolioName")}
                  />
                </FormField>
                <FormField
                  label="Preferred demo time"
                  htmlFor="preferredDemoAt"
                  hint={`Optional. Your timezone: ${userTimezone()}`}
                  error={fieldError("preferredDemoAt")}
                >
                  <Input
                    id="preferredDemoAt"
                    type="datetime-local"
                    min={minDateTime}
                    {...register("preferredDemoAt")}
                  />
                </FormField>
                <FormField label="Anything we should know?" htmlFor="message" error={fieldError("message")}>
                  <Textarea id="message" rows={4} {...register("message")} />
                </FormField>

                {/*
                  Spam trap: invisible to people and skipped by keyboard and screen
                  readers. Its name avoids words browsers autofill (url, website, company),
                  so real users never trip it by accident.
                */}
                <div aria-hidden className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
                  <label htmlFor="hp-field">Leave this field empty</label>
                  <input id="hp-field" tabIndex={-1} autoComplete="off" {...register("trap")} />
                </div>

                <Controller
                  control={control}
                  name="consent"
                  render={({ field }) => (
                    <div className="grid gap-1.5">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id="consent"
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                          aria-invalid={!!fieldError("consent")}
                          className="mt-0.5"
                        />
                        <label htmlFor="consent" className="text-sm leading-snug text-muted-foreground">
                          I agree that my details are stored and used to contact me about this request.
                        </label>
                      </div>
                      {fieldError("consent") && (
                        <p role="alert" className="text-xs text-destructive">
                          {fieldError("consent")}
                        </p>
                      )}
                    </div>
                  )}
                />

                {error && !Object.keys(serverFieldErrors).length && (
                  <p
                    role="alert"
                    className={
                      rateLimited
                        ? "rounded-md bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400"
                        : "rounded-md bg-destructive/10 p-3 text-sm text-destructive"
                    }
                  >
                    {getErrorMessage(error)}
                  </p>
                )}
                <Button type="submit" size="lg" loading={isLoading}>
                  Request my demo
                </Button>
              </form>
            </CardContent>
          </>
        )}
      </Card>
    </Container>
  );
};
