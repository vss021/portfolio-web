import { Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { DateTimePicker } from "@/shared/components/date-time-picker";
import { FormField } from "@/shared/components/form-field";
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
 * lead. Used by the kanban drop, the table and the lead drawer.
 */
export const StageDialog = ({ lead, to, onClose }: StageDialogProps) => {
  const leadId = lead?._id;
  const [changeStage, { isLoading }] = useChangeLeadStageMutation();
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [outcome, setOutcome] = useState("");
  const [error, setError] = useState<string>();

  // Reset per lead + target, not per object reference: a background refetch of the
  // same lead must not wipe what the admin is typing.
  useEffect(() => {
    if (lead && to) {
      setNote("");
      setReason("");
      // Start from the existing demo time, or the time the prospect asked for (if still ahead).
      const initial = lead.demo?.scheduledAt ?? lead.preferredDemoAt;
      setScheduledAt(initial && new Date(initial).getTime() > Date.now() ? initial : "");
      setMeetingUrl(lead.demo?.meetingUrl ?? "");
      setOutcome(lead.demo?.outcome ?? "");
      setError(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId, to]);

  if (!lead || !to) return null;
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
      toast.success(`${lead.name} → ${STAGES[to].label}`);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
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
          <Button variant="outline" onClick={onClose}>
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
      </DialogContent>
    </Dialog>
  );
};
