import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";

import { apiErrorBody, getErrorMessage, getFieldErrors } from "@/shared/api/errors";
import { DateTimePicker } from "@/shared/components/date-time-picker";
import { FormField } from "@/shared/components/form-field";
import { userTimezone } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/misc";
import { Textarea } from "@/shared/ui/textarea";

import { useSubmitBookingMutation } from "../api";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(100),
  email: z.email("Enter a valid email address, e.g. name@example.com."),
  portfolioName: z.string().trim().min(2, "Give your portfolio or workspace a name.").max(120),
  phone: z.union([z.literal(""), z.string().regex(/^\+?[\d\s\-()]{7,20}$/, "Enter a valid phone number.")]),
  profession: z.string().trim().max(120),
  preferredDemoAt: z
    .string()
    .refine((v) => !v || new Date(v).getTime() > Date.now(), "Choose a time in the future."),
  message: z.string().trim().max(3000),
  consent: z
    .boolean()
    .refine((v) => v, "Please accept to continue. We only use your details for this request."),
  /** Spam trap (see the hidden field). */
  trap: z.string(),
});
export type BookingValues = z.infer<typeof schema>;

const EMPTY: BookingValues = {
  name: "",
  email: "",
  portfolioName: "",
  phone: "",
  profession: "",
  preferredDemoAt: "",
  message: "",
  consent: false,
  trap: "",
};

const OPTIONAL_FIELDS = ["phone", "profession", "preferredDemoAt", "message"] as const;

/** Taller inputs on the marketing form (44px), consistent with the CTA. */
const fieldClass = "h-11";

/**
 * Three required fields; everything else is tucked into "optional details".
 * Server validation errors are mapped back onto the matching fields.
 */
export const BookingForm = ({ onSuccess }: { onSuccess: (values: BookingValues) => void }) => {
  const [submit, { isLoading, error }] = useSubmitBookingMutation();
  const optionalId = useId();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<BookingValues>({ resolver: zodResolver(schema), defaultValues: EMPTY, mode: "onTouched" });

  const serverErrors = getFieldErrors(error);
  const fieldError = (name: keyof BookingValues) => errors[name]?.message ?? serverErrors[name];
  const optionalHasError = OPTIONAL_FIELDS.some((f) => fieldError(f));
  const [showOptional, setShowOptional] = useState(false);
  const optionalOpen = showOptional || optionalHasError;
  const rateLimited = apiErrorBody(error)?.code === "RATE_LIMITED";

  const onSubmit = handleSubmit(async (values) => {
    const { preferredDemoAt, phone, profession, message, trap, ...required } = values;
    try {
      await submit({
        ...required,
        consent: true,
        timezone: userTimezone(),
        ...(phone && { phone }),
        ...(profession && { profession }),
        ...(message && { message }),
        // The API calls the spam trap `website`; the DOM name avoids browser autofill.
        ...(trap && { website: trap }),
        ...(preferredDemoAt && { preferredDemoAt: new Date(preferredDemoAt).toISOString() }),
      }).unwrap();
      onSuccess(values);
    } catch {
      // Rendered below from `error`; entered values are preserved.
    }
  });

  const aria = (name: keyof BookingValues) => ({
    "aria-invalid": Boolean(fieldError(name)),
    "aria-describedby": fieldError(name) ? `${name}-error` : undefined,
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="relative grid gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Full name" htmlFor="name" required error={fieldError("name")}>
          <Input
            id="name"
            autoComplete="name"
            className={fieldClass}
            {...aria("name")}
            {...register("name")}
          />
        </FormField>
        <FormField label="Email address" htmlFor="email" required error={fieldError("email")}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={fieldClass}
            {...aria("email")}
            {...register("email")}
          />
        </FormField>
      </div>

      <FormField
        label="Portfolio or workspace name"
        htmlFor="portfolioName"
        required
        error={fieldError("portfolioName")}
        hint="You can change this later."
      >
        <Input
          id="portfolioName"
          placeholder="e.g. Jane Doe Design"
          className={fieldClass}
          {...aria("portfolioName")}
          {...register("portfolioName")}
        />
      </FormField>

      {/* Optional details: collapsed by default so the form stays short. */}
      <div className="rounded-lg border border-dashed">
        <button
          type="button"
          onClick={() => setShowOptional((v) => !v)}
          aria-expanded={optionalOpen}
          aria-controls={optionalId}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Add optional details
          <span className="flex items-center gap-2 text-xs font-normal">
            Phone, role, preferred call time, notes
            <ChevronDown className={cn("h-4 w-4 transition-transform", optionalOpen && "rotate-180")} />
          </span>
        </button>
        {optionalOpen && (
          <div id={optionalId} className="grid gap-5 border-t border-dashed px-4 pb-4 pt-4">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Phone" htmlFor="phone" error={fieldError("phone")}>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  className={fieldClass}
                  {...aria("phone")}
                  {...register("phone")}
                />
              </FormField>
              <FormField label="What do you do?" htmlFor="profession" error={fieldError("profession")}>
                <Input
                  id="profession"
                  placeholder="e.g. Photographer"
                  className={fieldClass}
                  {...register("profession")}
                />
              </FormField>
            </div>
            <FormField
              label="Preferred call time"
              htmlFor="preferredDemoAt"
              error={fieldError("preferredDemoAt")}
              hint="Choose a day, then a time slot. We'll confirm by email."
            >
              <Controller
                control={control}
                name="preferredDemoAt"
                render={({ field }) => (
                  <DateTimePicker
                    id="preferredDemoAt"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={Boolean(fieldError("preferredDemoAt"))}
                    describedBy={fieldError("preferredDemoAt") ? "preferredDemoAt-error" : undefined}
                  />
                )}
              />
            </FormField>
            <FormField label="Anything we should know?" htmlFor="message" error={fieldError("message")}>
              <Textarea id="message" rows={3} {...register("message")} />
            </FormField>
          </div>
        )}
      </div>

      {/*
        Spam trap: invisible to people, skipped by keyboard and screen readers.
        Its name avoids words browsers autofill, so real users never trip it.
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
                onBlur={field.onBlur}
                {...aria("consent")}
                className="mt-0.5"
              />
              <label htmlFor="consent" className="text-sm leading-snug text-muted-foreground">
                Contact me about setting up my workspace. Details in the{" "}
                <Link
                  to="/privacy"
                  target="_blank"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  privacy notice
                </Link>
                .
              </label>
            </div>
            {fieldError("consent") && (
              <p id="consent-error" role="alert" className="text-xs text-destructive">
                {fieldError("consent")}
              </p>
            )}
          </div>
        )}
      />

      {error && !Object.keys(serverErrors).length && (
        <p
          role="alert"
          className={cn(
            "rounded-lg p-3 text-sm",
            rateLimited
              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
              : "bg-destructive/10 text-destructive",
          )}
        >
          {getErrorMessage(error)}
        </p>
      )}

      <div className="grid gap-3">
        <Button type="submit" variant="brand" size="xl" loading={isLoading} className="w-full">
          {isLoading ? "Sending request…" : "Request my workspace"}
          {!isLoading && <ArrowRight />}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Free to request · No payment details needed
        </p>
      </div>
    </form>
  );
};
