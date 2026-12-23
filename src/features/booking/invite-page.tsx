import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  LinkIcon,
  Mail,
  PartyPopper,
  ShieldAlert,
} from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { z } from "zod";

import { passwordRule } from "@/features/auth";
import { apiErrorBody, getErrorMessage, getFieldErrors } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { LoadingState } from "@/shared/components/states";
import { formatDateTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import { useAcceptInvitationMutation, useInvitationQuery } from "./api";

const schema = z
  .object({ password: passwordRule, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
type Values = z.infer<typeof schema>;

/** Centered card, matching the booking page. */
const Shell = ({ children }: { children: ReactNode }) => (
  <section className="px-4 py-16 sm:py-24">
    <div className="mx-auto w-full max-w-lg rounded-lg border bg-card p-6 sm:p-10">{children}</div>
  </section>
);

const Icon = ({
  children,
  tone = "primary",
}: {
  children: ReactNode;
  tone?: "primary" | "success" | "warn";
}) => (
  <span
    aria-hidden
    className={
      "mb-6 flex h-12 w-12 items-center justify-center rounded-lg [&_svg]:h-6 [&_svg]:w-6 " +
      {
        primary: "bg-primary/15 text-primary",
        success: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        warn: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
      }[tone]
    }
  >
    {children}
  </span>
);

const Row = ({ icon, label, value }: { icon: ReactNode; label: string; value: string }) => (
  <div className="flex items-center gap-3 py-3 [&:not(:last-child)]:border-b">
    <span aria-hidden className="text-muted-foreground [&_svg]:h-4 [&_svg]:w-4">
      {icon}
    </span>
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="ml-auto truncate text-right text-sm font-medium">{value}</span>
  </div>
);

/**
 * /invite/:token: the link in the approval email. Accepting creates the
 * client's workspace (the only way an onboarding completes). The client
 * chooses their password here, so no password ever travels by email.
 */
export const InvitePage = () => {
  const { token = "" } = useParams();
  const invitation = useInvitationQuery(token);
  const [accept, accepted] = useAcceptInvitationMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  // Server-side policy messages land on the field they belong to.
  useEffect(() => {
    const message = getFieldErrors(accepted.error).password;
    if (message) setError("password", { message });
  }, [accepted.error, setError]);

  if (invitation.isLoading)
    return <LoadingState className="min-h-[60vh]" label="Checking your invitation…" />;

  if (accepted.data) {
    const { email, workspaceName } = accepted.data;
    return (
      <Shell>
        <Icon tone="success">
          <PartyPopper />
        </Icon>
        <h1 className="text-2xl font-semibold tracking-tight">Your workspace is ready</h1>
        <p className="mt-2 text-muted-foreground">
          <span className="font-medium text-foreground">{workspaceName}</span> has been created.
        </p>
        <div className="mt-6 flex items-start gap-3 rounded-lg border bg-muted/30 p-4 text-sm">
          <Mail aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            Sign in with <span className="font-medium">{email}</span> and the password you just chose.
          </p>
        </div>
        <Button asChild size="lg" className="mt-8 w-full">
          <Link to="/login" state={{ email }}>
            Go to sign in <ArrowRight />
          </Link>
        </Button>
      </Shell>
    );
  }

  // Unknown, used, expired or withdrawn invitation.
  const code = apiErrorBody(invitation.error)?.code;
  if (invitation.error || !invitation.data) {
    return (
      <Shell>
        <Icon tone="warn">{code === "INVITATION_EXPIRED" ? <CalendarClock /> : <ShieldAlert />}</Icon>
        <h1 className="text-2xl font-semibold tracking-tight">
          {code === "INVITATION_EXPIRED" ? "This invitation has expired" : "This invitation can't be used"}
        </h1>
        <p className="mt-2 text-muted-foreground">{getErrorMessage(invitation.error)}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="outline" className="flex-1">
            <Link to="/booking">Request a new invitation</Link>
          </Button>
          <Button asChild className="flex-1">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </Shell>
    );
  }

  const data = invitation.data;
  const fieldErrorShown = Boolean(getFieldErrors(accepted.error).password);
  const onSubmit = handleSubmit(async ({ password }) => {
    await accept({ token, password })
      .unwrap()
      .catch(() => undefined); // shown below (field or form error)
  });

  return (
    <Shell>
      <Icon>
        <CheckCircle2 />
      </Icon>
      <p className="text-sm font-medium text-primary">You&apos;re approved</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
        Hi {data.name}, set up your workspace
      </h1>
      <p className="mt-2 text-muted-foreground">
        Choose a password to create your portfolio workspace. You&apos;ll sign in with it straight away.
      </p>

      <div className="mt-6 rounded-lg border px-4">
        <Row icon={<LinkIcon />} label="Workspace" value={data.portfolioName} />
        <Row icon={<Mail />} label="Sign-in email" value={data.email} />
        <Row icon={<CalendarClock />} label="Invitation expires" value={formatDateTime(data.expiresAt)} />
      </div>

      <form onSubmit={(e) => void onSubmit(e)} noValidate className="mt-6 grid gap-4">
        {/* Lets password managers save the new credentials against the right account. */}
        <input type="email" name="username" autoComplete="username" value={data.email} readOnly hidden />
        <FormField
          label="Password"
          htmlFor="password"
          required
          error={errors.password?.message}
          hint="At least 8 characters, with upper- and lowercase letters and a number."
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...register("password")}
          />
        </FormField>
        <FormField
          label="Confirm password"
          htmlFor="confirmPassword"
          required
          error={errors.confirmPassword?.message}
        >
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
            {...register("confirmPassword")}
          />
        </FormField>

        {accepted.error && !fieldErrorShown && (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {getErrorMessage(accepted.error)}
          </p>
        )}

        <Button type="submit" size="lg" className="mt-2 w-full" loading={accepted.isLoading}>
          Create my workspace <ArrowRight />
        </Button>
      </form>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Not you, or didn&apos;t ask for this? You can leave this page; nothing happens until you accept.
      </p>
    </Shell>
  );
};
