import { Clock, MailCheck, RefreshCw, TriangleAlert } from "lucide-react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { type Lead, useResendInvitationMutation } from "../api";

/**
 * Approved leads wait for the client: they accept the emailed invitation and
 * that alone completes the lead. Shows where the invitation stands and
 * lets the team send a fresh link (e.g. expired, or the email was lost).
 */
export const InvitationStatus = ({ lead }: { lead: Lead }) => {
  const [resend, { isLoading }] = useResendInvitationMutation();
  const { sentAt, expiresAt } = lead.invitation ?? {};
  const expired = Boolean(expiresAt && new Date(expiresAt).getTime() < Date.now());

  const onResend = async () => {
    try {
      await resend(lead._id).unwrap();
      toast.success(`New invitation emailed to ${lead.email}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <section
      className={cn(
        "grid gap-3 rounded-lg border p-4",
        expired ? "border-amber-500/40 bg-amber-500/5" : "border-primary/30 bg-primary/5",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full [&_svg]:h-4 [&_svg]:w-4",
            expired ? "bg-amber-500/15 text-amber-500" : "bg-primary/15 text-primary",
          )}
        >
          {expired ? <TriangleAlert /> : sentAt ? <MailCheck /> : <Clock />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {expired
              ? "Invitation expired"
              : sentAt
                ? "Waiting for the client to accept"
                : "No invitation sent yet"}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            The lead moves to <span className="font-medium text-foreground">Completed</span> automatically
            when {lead.name} accepts the invitation; their workspace is created then.
          </p>
        </div>
      </div>

      {sentAt && (
        <dl className="grid gap-1 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Sent</dt>
            <dd title={formatDateTime(sentAt)}>{formatRelative(sentAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{expired ? "Expired" : "Expires"}</dt>
            <dd className={cn(expired && "text-amber-500")}>{formatDateTime(expiresAt)}</dd>
          </div>
        </dl>
      )}

      <Button
        variant={expired || !sentAt ? "default" : "outline"}
        size="sm"
        className="justify-self-start"
        loading={isLoading}
        onClick={() => void onResend()}
      >
        <RefreshCw /> {sentAt ? "Resend invitation" : "Send invitation"}
      </Button>
    </section>
  );
};
