import { Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { DateTimePicker } from "@/shared/components/date-time-picker";
import { DiscardChangesDialog } from "@/shared/components/edit-mode";
import { FormField } from "@/shared/components/form-field";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { userTimezone } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import { type Lead, useChangeLeadStageMutation } from "../api";
import { isResume, type LeadStage, requirementsFor, STAGES } from "../lifecycle";
import { StageBadge } from "./badges";

interface StageDialogProps {
  lead: Lead | undefined;
  to: LeadStage | undefined;
  onClose: () => void;
}

/**
 * Collects exactly what the target stage requires (PRD §4.2) and moves the
 * lead. Used by the kanban drop, the table and the lead drawer. The form lives
 * in a child keyed by lead and target, so each opening starts fresh but a
 * background refetch of the same lead never wipes what the admin is typing.
 */
export const StageDialog = ({ lead, to, onClose }: StageDialogProps) =>
  lead && to ? <StageDialogBody key={`${lead._id}-${to}`} lead={lead} to={to} onClose={onClose} /> : null;

/** The saved demo time, or the time the prospect asked for (if still ahead). */
const initialDemoTime = (lead: Lead) => {
  const at = lead.demo?.scheduledAt ?? lead.preferredDemoAt;
  return at && new Date(at).getTime() > Date.now() ? at : "";
};

const StageDialogBody = ({ lead, to, onClose }: { lead: Lead; to: LeadStage; onClose: () => void }) => {
  const [changeStage, { isLoading }] = useChangeLeadStageMutation();
  const [initial] = useState(() => ({
    note: "",
    reason: "",
    scheduledAt: initialDemoTime(lead),
    meetingUrl: lead.demo?.meetingUrl ?? "",
    outcome: lead.demo?.outcome ?? "",
  }));
  const [note, setNote] = useState(initial.note);
  const [reason, setReason] = useState(initial.reason);
  const [scheduledAt, setScheduledAt] = useState(initial.scheduledAt);
  const [meetingUrl, setMeetingUrl] = useState(initial.meetingUrl);
  const [outcome, setOutcome] = useState(initial.outcome);
  const [error, setError] = useState<string>();

  const dirty =
    note.trim() !== initial.note ||
    reason.trim() !== initial.reason ||
    scheduledAt !== initial.scheduledAt ||
    meetingUrl !== initial.meetingUrl ||
    outcome !== initial.outcome;
  const mode = useEditMode({ dirty, onDiscard: onClose, startEditing: true });
  /** Cancel, Esc, the X and clicking outside: asks first when something was typed. */
  const close = () => !isLoading && mode.guard();

  const resume = isResume(lead, to);
  const req = resume
    ? { reason: false, contactNote: false, demoSchedule: false, demoCompleted: false }
    : requirementsFor(to);

  const submit = async () => {
    if (req.reason && !reason.trim()) return setError("Give a reason.");
    if (req.contactNote && !note.trim()) return setError("Describe the contact attempt.");
    if (req.demoSchedule && !scheduledAt) return setError("Pick the demo date and time.");
    if (req.demoCompleted && !outcome.trim()) return setError("Summarise how the demo went.");

    try {
      await changeStage({
        id: lead._id,
        stage: to,
        ...(reason.trim() && { reason: reason.trim() }),
        ...(note.trim() && { note: note.trim() }),
        ...(req.demoSchedule && {
          demo: {
            scheduledAt,
            timezone: userTimezone(),
            ...(meetingUrl.trim() && { meetingUrl: meetingUrl.trim() }),
          },
        }),
        ...(req.demoCompleted && { demo: { status: "completed", outcome: outcome.trim() } }),
      }).unwrap();
      mode.done();
      toast.success(`${lead.name} → ${STAGES[to].label}`);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      {/* Wider for the demo step: the calendar and time slots sit side by side. */}
      <DialogContent className={req.demoSchedule ? "max-w-2xl" : undefined}>
        <DialogHeader>
          <DialogTitle>
            {resume ? "Resume" : "Move"} {lead.name}
          </DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2">
            <StageBadge stage={lead.stage} /> → <StageBadge stage={to} />
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          {req.contactNote && (
            <FormField
              label="Contact attempt"
              htmlFor="note"
              required
              hint="Who you spoke to, how, and the outcome."
            >
              <Textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </FormField>
          )}
          {req.demoSchedule && (
            <>
              <FormField
                label="Demo date & time"
                htmlFor="scheduledAt"
                required
                hint="Choose a day, then a time slot or any other time."
              >
                <DateTimePicker
                  inline
                  id="scheduledAt"
                  value={scheduledAt}
                  onChange={setScheduledAt}
                  placeholder="Pick the demo date and time"
                  startHour={8}
                  endHour={21}
                  leadMinutes={15}
                />
              </FormField>
              <FormField label="Meeting link" htmlFor="meetingUrl">
                <Input
                  id="meetingUrl"
                  type="url"
                  placeholder="https://meet…"
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                />
              </FormField>
            </>
          )}
          {req.demoCompleted && (
            <FormField label="Demo outcome" htmlFor="outcome" required hint="Marks the demo as completed.">
              <Textarea id="outcome" rows={3} value={outcome} onChange={(e) => setOutcome(e.target.value)} />
            </FormField>
          )}
          {req.reason && (
            <FormField label="Reason" htmlFor="reason" required>
              <Textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </FormField>
          )}
          {!Object.values(req).some(Boolean) && (
            <FormField label="Note (optional)" htmlFor="note">
              <Textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </FormField>
          )}
          {!resume && (to === "demo" || to === "approved") && (
            <p className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
              <Mail className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {to === "demo"
                  ? "An invitation with the date, time and meeting link is emailed to "
                  : "An invitation to accept is emailed to "}
                <span className="font-medium text-foreground">{lead.email}</span>.
                {to === "approved" && " The lead moves to Completed only when they accept it."}
              </span>
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-md bg-danger-subtle p-2 text-sm text-danger">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={() => void submit()}
            loading={isLoading}
            variant={to === "rejected" || to === "cancelled" ? "destructive" : "default"}
          >
            Move to {STAGES[to].label}
          </Button>
        </DialogFooter>
        <DiscardChangesDialog {...mode.discardDialog} />
      </DialogContent>
    </Dialog>
  );
};
