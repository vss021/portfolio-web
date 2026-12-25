import { Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage, getFieldErrors } from "@/shared/api/errors";
import { DateTimePicker } from "@/shared/components/date-time-picker";
import { DiscardChangesDialog } from "@/shared/components/edit-mode";
import { FormField } from "@/shared/components/form-field";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { supportedTimeZones, userTimezone } from "@/shared/lib/format";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";

import { type Lead, type LeadDemo, useUpdateLeadMutation } from "../api";
import type { DemoStatus } from "../lifecycle";

/**
 * What the admin is doing to the demo:
 * - schedule: reschedule (date, time zone, meeting link); re-opens a no-show or cancelled demo
 * - completed / no_show / cancelled: record how it went
 */
export type DemoAction = "schedule" | Exclude<DemoStatus, "scheduled">;

const COPY: Record<
  DemoAction,
  { title: string; submit: string; outcomeLabel: string; outcomeRequired: boolean }
> = {
  schedule: {
    title: "Reschedule demo",
    submit: "Save demo details",
    outcomeLabel: "",
    outcomeRequired: false,
  },
  completed: {
    title: "Mark demo as completed",
    submit: "Mark completed",
    outcomeLabel: "How did it go?",
    outcomeRequired: true,
  },
  no_show: {
    title: "Mark as no-show",
    submit: "Mark no-show",
    outcomeLabel: "Note (optional)",
    outcomeRequired: false,
  },
  cancelled: {
    title: "Cancel demo",
    submit: "Cancel demo",
    outcomeLabel: "Why was it cancelled? (optional)",
    outcomeRequired: false,
  },
};

interface DemoDialogProps {
  lead: Lead;
  action: DemoAction;
  onClose: () => void;
}

/**
 * Manages a demo after it was booked: reschedule it, change the meeting
 * link, or record the result. Uses PATCH /admin/leads/:id. The backend emails
 * the prospect an updated invitation when the time or link changes while the
 * lead is in the Demo stage.
 */
export const DemoDialog = ({ lead, action, onClose }: DemoDialogProps) => {
  const [updateLead, { isLoading }] = useUpdateLeadMutation();
  const copy = COPY[action];
  const isSchedule = action === "schedule";

  const [initial] = useState(() => ({
    scheduledAt: lead.demo?.scheduledAt ?? "",
    timezone: lead.demo?.timezone ?? userTimezone(),
    meetingUrl: lead.demo?.meetingUrl ?? "",
    outcome: action === "completed" ? (lead.demo?.outcome ?? "") : "",
  }));
  const [scheduledAt, setScheduledAt] = useState(initial.scheduledAt);
  const [timezone, setTimezone] = useState(initial.timezone);
  const [meetingUrl, setMeetingUrl] = useState(initial.meetingUrl);
  const [outcome, setOutcome] = useState(initial.outcome);
  const [error, setError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const dirty =
    scheduledAt !== initial.scheduledAt ||
    timezone !== initial.timezone ||
    meetingUrl !== initial.meetingUrl ||
    outcome !== initial.outcome;
  const mode = useEditMode({ dirty, onDiscard: onClose, startEditing: true });
  /** Cancel, Esc, the X and clicking outside: asks first when something was changed. */
  const close = () => !isLoading && mode.guard();

  const zones = supportedTimeZones();
  const emailsProspect =
    isSchedule &&
    lead.stage === "demo" &&
    (scheduledAt !== (lead.demo?.scheduledAt ?? "") || meetingUrl.trim() !== (lead.demo?.meetingUrl ?? ""));

  const submit = async () => {
    setError(undefined);
    setFieldErrors({});
    if (isSchedule && !scheduledAt) return setError("Pick the demo date and time.");
    if (copy.outcomeRequired && !outcome.trim()) return setError("Summarise how the demo went.");

    const demo: LeadDemo = isSchedule
      ? {
          scheduledAt,
          timezone,
          meetingUrl: meetingUrl.trim(),
          // Rescheduling re-opens a demo that was missed or cancelled.
          ...(lead.demo?.status !== "scheduled" && { status: "scheduled" }),
        }
      : { status: action, ...(outcome.trim() && { outcome: outcome.trim() }) };

    try {
      await updateLead({ id: lead._id, demo }).unwrap();
      mode.done();
      toast.success(
        isSchedule ? "Demo details saved" : `Demo marked as ${copy.submit.replace(/^Mark /, "")}`,
      );
      onClose();
    } catch (err) {
      const fields = getFieldErrors(err);
      setFieldErrors(
        Object.fromEntries(Object.entries(fields).map(([k, v]) => [k.replace(/^demo\./, ""), v])),
      );
      setError(getErrorMessage(err));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className={isSchedule ? "max-w-2xl" : undefined}>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>
            {lead.name} · {lead.portfolioName}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          {isSchedule ? (
            <>
              <FormField
                label="Demo date & time"
                htmlFor="demo-scheduledAt"
                required
                error={fieldErrors.scheduledAt}
                hint="Choose a day, then a time slot or any other time."
              >
                <DateTimePicker
                  inline
                  id="demo-scheduledAt"
                  value={scheduledAt}
                  onChange={setScheduledAt}
                  placeholder="Pick the demo date and time"
                  startHour={8}
                  endHour={21}
                  leadMinutes={15}
                  invalid={Boolean(fieldErrors.scheduledAt)}
                  describedBy={
                    fieldErrors.scheduledAt
                      ? "demo-scheduledAt-hint demo-scheduledAt-error"
                      : "demo-scheduledAt-hint"
                  }
                />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Prospect's time zone"
                  htmlFor="demo-timezone"
                  hint="Used in the email to the prospect."
                  error={fieldErrors.timezone}
                >
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger id="demo-timezone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {(zones.includes(timezone) ? zones : [timezone, ...zones]).map((z) => (
                        <SelectItem key={z} value={z}>
                          {z.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField label="Meeting link" htmlFor="demo-meetingUrl" error={fieldErrors.meetingUrl}>
                  <Input
                    id="demo-meetingUrl"
                    type="url"
                    placeholder="https://meet…"
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                  />
                </FormField>
              </div>
              {emailsProspect && (
                <p className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
                  <Mail aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    An updated invitation is emailed to{" "}
                    <span className="font-medium text-foreground">{lead.email}</span>.
                  </span>
                </p>
              )}
            </>
          ) : (
            <FormField
              label={copy.outcomeLabel}
              htmlFor="demo-outcome"
              required={copy.outcomeRequired}
              error={fieldErrors.outcome}
              hint={action === "completed" ? "Required before you can approve the lead." : undefined}
            >
              <Textarea
                id="demo-outcome"
                rows={3}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
              />
            </FormField>
          )}

          {error && (
            <p role="alert" className="rounded-md bg-danger-subtle p-2 text-sm text-danger">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={isLoading}>
            {action === "cancelled" ? "Keep demo" : "Cancel"}
          </Button>
          <Button
            onClick={() => void submit()}
            loading={isLoading}
            variant={action === "cancelled" ? "destructive" : "default"}
          >
            {copy.submit}
          </Button>
        </DialogFooter>
        <DiscardChangesDialog {...mode.discardDialog} />
      </DialogContent>
    </Dialog>
  );
};
