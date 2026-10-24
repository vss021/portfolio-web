import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  LinkIcon,
  Mail,
  PartyPopper,
  ShieldAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";

import { apiErrorBody, getErrorMessage } from "@/shared/api/errors";
import { LoadingState } from "@/shared/components/states";
import { formatDateTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";

import { useAcceptInvitationMutation, useInvitationQuery } from "./api";

/** Centered card on the faint grid, matching the booking page. */
const Shell = ({ children }: { children: ReactNode }) => (
  <section className="relative overflow-hidden px-4 py-16 sm:py-24">
    <div aria-hidden className="bg-grid pointer-events-none absolute inset-0" />
    <div className="relative mx-auto w-full max-w-lg rounded-2xl border bg-card p-6 shadow-xl sm:p-10">
      {children}
    </div>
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
    className={
      "mb-6 flex h-12 w-12 items-center justify-center rounded-2xl [&_svg]:h-6 [&_svg]:w-6 " +
      {
        primary: "bg-primary/15 text-primary",
        success: "bg-emerald-500/15 text-emerald-500",
        warn: "bg-amber-500/15 text-amber-500",
      }[tone]
    }
  >
    {children}
  </span>
);

const Row = ({ icon, label, value }: { icon: ReactNode; label: string; value: string }) => (
  <div className="flex items-center gap-3 py-3 [&:not(:last-child)]:border-b">
    <span className="text-muted-foreground [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="ml-auto truncate text-right text-sm font-medium">{value}</span>
  </div>
);

/**
 * /invite/:token: the link in the approval email. Accepting creates the
 * client's workspace (the only way an onboarding completes) and emails
 * their sign-in details.
 */
export const InvitePage = () => {
  const { token = "" } = useParams();
  const invitation = useInvitationQuery(token);
  const [accept, accepted] = useAcceptInvitationMutation();

  if (invitation.isLoading)
    return <LoadingState className="min-h-[60vh]" label="Checking your invitation…" />;

  if (accepted.data) {
    const { email, workspaceName, emailed } = accepted.data;
    return (
      <Shell>
        <Icon tone="success">
          <PartyPopper />
        </Icon>
        <h1 className="text-2xl font-semibold tracking-tight">Your workspace is ready</h1>
        <p className="mt-2 text-muted-foreground">
          <span className="font-medium text-foreground">{workspaceName}</span> has been created.
        </p>
        <div className="mt-6 flex items-start gap-3 rounded-xl border bg-muted/30 p-4 text-sm">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            {emailed ? (
              <>
                We&apos;ve emailed your sign-in details and a temporary password to{" "}
                <span className="font-medium">{email}</span>. Change the password after you sign in.
              </>
            ) : (
              <>
                We couldn&apos;t send the sign-in email to <span className="font-medium">{email}</span>. Reply
                to our earlier email and we&apos;ll get you set up.
              </>
            )}
          </p>
        </div>
        <Button asChild variant="brand" size="xl" className="mt-8 w-full">
          <Link to="/login">
            Go to sign in <ArrowRight />
          </Link>
        </Button>
      </Shell>
    );
  }

  // Unknown, used, expired or withdrawn invitation (or the accept failed for one of those reasons).
  const failure = invitation.error ?? accepted.error;
  const code = apiErrorBody(invitation.error)?.code;
  if (invitation.error) {
    return (
      <Shell>
        <Icon tone="warn">{code === "INVITATION_EXPIRED" ? <CalendarClock /> : <ShieldAlert />}</Icon>
        <h1 className="text-2xl font-semibold tracking-tight">
          {code === "INVITATION_EXPIRED" ? "This invitation has expired" : "This invitation can't be used"}
        </h1>
        <p className="mt-2 text-muted-foreground">{getErrorMessage(failure)}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="outline" className="flex-1">
            <Link to="/">Back to home</Link>
          </Button>
          <Button asChild className="flex-1">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </Shell>
    );
  }

  const data = invitation.data!;
  return (
    <Shell>
      <Icon>
        <CheckCircle2 />
      </Icon>
      <p className="text-sm font-medium text-primary">You&apos;re approved</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
        Hi {data.name}, accept your invitation
      </h1>
      <p className="mt-2 text-muted-foreground">
        Accept to create your portfolio workspace. Your sign-in details arrive by email right after.
      </p>

      <div className="mt-6 rounded-xl border px-4">
        <Row icon={<LinkIcon />} label="Workspace" value={data.portfolioName} />
        <Row icon={<Mail />} label="Sign-in email" value={data.email} />
        <Row icon={<CalendarClock />} label="Invitation expires" value={formatDateTime(data.expiresAt)} />
      </div>

      {accepted.error && (
        <p role="alert" className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {getErrorMessage(accepted.error)}
        </p>
      )}

      <Button
        variant="brand"
        size="xl"
        className="mt-8 w-full"
        loading={accepted.isLoading}
        onClick={() =>
          void accept(token)
            .unwrap()
            .catch(() => undefined)
        }
      >
        Accept invitation <ArrowRight />
      </Button>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Not you, or didn&apos;t ask for this? You can ignore this page; nothing happens until you accept.
      </p>
    </Shell>
  );
};
