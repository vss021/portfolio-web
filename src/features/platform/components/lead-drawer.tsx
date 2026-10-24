import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  History,
  Mail,
  MessageSquare,
  Phone,
  PhoneCall,
  Rocket,
  StickyNote,
  Video,
} from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { DetailPanel } from "@/shared/components/detail-panel";
import { DiscardChangesDialog, EditActions } from "@/shared/components/edit-mode";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Textarea } from "@/shared/ui/textarea";

import {
  type Lead,
  type LeadActivity,
  useAddLeadActivityMutation,
  useLeadQuery,
  useUpdateLeadMutation,
} from "../api";
import { allowedTargets, DEMO_STATUS_LABEL, isResume, type LeadStage, STAGES } from "../lifecycle";
import { StageBadge } from "./badges";

interface LeadDrawerProps {
  leadId: string | undefined;
  onClose: () => void;
  onMove: (lead: Lead, to: LeadStage) => void;
  onProvision: (lead: Lead) => void;
}

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[120px_1fr] gap-2 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="min-w-0 break-words">{children ?? "—"}</span>
  </div>
);

const ACTIVITY_ICON: Record<LeadActivity["type"], ReactNode> = {
  created: <MessageSquare />,
  note: <StickyNote />,
  call: <PhoneCall />,
  email: <Mail />,
  meeting: <Video />,
  stage_change: <ArrowRight />,
  demo_updated: <CalendarClock />,
  provisioned: <Rocket />,
};

const ActivityItem = ({ activity }: { activity: LeadActivity }) => (
  <li className="relative flex gap-3 pb-5 last:pb-0">
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground [&_svg]:h-3.5 [&_svg]:w-3.5">
      {ACTIVITY_ICON[activity.type]}
    </span>
    <div className="min-w-0 flex-1 pt-0.5">
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        {activity.type === "stage_change" && activity.fromStage && activity.toStage ? (
          <>
            <StageBadge stage={activity.fromStage} /> → <StageBadge stage={activity.toStage} />
          </>
        ) : (
          <span className="font-medium capitalize">{activity.type.replace("_", " ")}</span>
        )}
        <span className="ml-auto text-xs text-muted-foreground">{formatRelative(activity.createdAt)}</span>
      </div>
      {activity.note && (
        <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{activity.note}</p>
      )}
    </div>
  </li>
);

const ActivityComposer = ({ leadId }: { leadId: string }) => {
  const [type, setType] = useState<"note" | "call" | "email" | "meeting">("note");
  const [note, setNote] = useState("");
  const [add, { isLoading }] = useAddLeadActivityMutation();

  const submit = async () => {
    try {
      await add({ id: leadId, type, note: note.trim() }).unwrap();
      setNote("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="grid gap-2 rounded-md border p-3">
      <Textarea
        rows={2}
        placeholder="Log a call, email or note…"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-label="Activity note"
      />
      <div className="flex items-center gap-2">
        <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
          <SelectTrigger className="h-9 w-32" aria-label="Activity type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="note">Note</SelectItem>
            <SelectItem value="call">Call</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="meeting">Meeting</SelectItem>
          </SelectContent>
        </Select>
        <Button
          size="sm"
          className="ml-auto"
          disabled={!note.trim()}
          loading={isLoading}
          onClick={() => void submit()}
        >
          Add
        </Button>
      </div>
    </div>
  );
};

const InternalNotes = ({ lead }: { lead: Lead }) => {
  const saved = lead.internalNotes ?? "";
  const [value, setValue] = useState(saved);
  const [update, { isLoading }] = useUpdateLeadMutation();
  useEffect(() => setValue(saved), [saved]);
  const dirty = value !== saved;
  const restore = useCallback(() => setValue(saved), [saved]);
  const mode = useEditMode({ dirty, onDiscard: restore });

  const onSave = async () => {
    try {
      await update({ id: lead._id, internalNotes: value }).unwrap();
      mode.done();
      toast.success("Notes saved");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <section className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Private to the platform team.</p>
        <form
          id={`notes-${lead._id}`}
          onSubmit={(e) => {
            e.preventDefault();
            void onSave();
          }}
        >
          <EditActions
            editing={mode.editing}
            dirty={dirty}
            saving={isLoading}
            onEdit={mode.edit}
            onCancel={mode.cancel}
            saveLabel="Save notes"
            size="sm"
          />
        </form>
      </div>
      {mode.editing ? (
        <Textarea
          rows={4}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Private notes for the platform team"
          aria-label="Internal notes"
          autoFocus
        />
      ) : (
        <p className="whitespace-pre-wrap rounded-md bg-muted/35 p-3 text-sm">
          {saved || <span className="text-muted-foreground">No notes yet.</span>}
        </p>
      )}
      <DiscardChangesDialog {...mode.discardDialog} />
    </section>
  );
};

/** Lead details (right-side panel, back arrow): request, demo, actions, notes and full activity history. */
export const LeadDrawer = ({ leadId, onClose, onMove, onProvision }: LeadDrawerProps) => {
  const { data: lead, isLoading, error, refetch } = useLeadQuery(leadId ?? "", { skip: !leadId });
  const targets = lead ? allowedTargets(lead).filter((t) => t !== "completed") : [];

  return (
    <DetailPanel
      open={Boolean(leadId)}
      onBack={onClose}
      backLabel="Back to onboarding"
      title={lead?.name ?? "Lead details"}
      description={lead && [lead.portfolioName, lead.profession].filter(Boolean).join(" · ")}
    >
      {isLoading || !lead ? (
        error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : (
          <LoadingState />
        )
      ) : (
        <div className="grid gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <StageBadge stage={lead.stage} />
            {lead.flags.includes("possible_duplicate") && <Badge variant="outline">Possible duplicate</Badge>}
          </div>

          <div className="flex flex-wrap gap-2">
            {lead.stage === "approved" && (
              <Button onClick={() => onProvision(lead)}>
                <Rocket /> Provision workspace
              </Button>
            )}
            {targets.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant={lead.stage === "approved" ? "outline" : "default"}>
                    Move to <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuLabel>Allowed next stages</DropdownMenuLabel>
                  {targets.map((to) => (
                    <DropdownMenuItem key={to} onSelect={() => onMove(lead, to)}>
                      {isResume(lead, to) ? `Resume → ${STAGES[to].label}` : STAGES[to].label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button variant="outline" asChild>
              <a href={`mailto:${lead.email}`}>
                <Mail /> Email
              </a>
            </Button>
            {lead.phone && (
              <Button variant="outline" asChild>
                <a href={`tel:${lead.phone}`}>
                  <Phone /> Call
                </a>
              </Button>
            )}
          </div>

          <section className="grid gap-2">
            <h3 className="text-sm font-semibold">Request</h3>
            <Detail label="Email">{lead.email}</Detail>
            <Detail label="Phone">{lead.phone}</Detail>
            <Detail label="Preferred demo">
              {lead.preferredDemoAt
                ? `${formatDateTime(lead.preferredDemoAt)} (${lead.timezone ?? "?"})`
                : undefined}
            </Detail>
            <Detail label="Message">
              {lead.message && <span className="whitespace-pre-line">{lead.message}</span>}
            </Detail>
            <Detail label="Requested">{formatDateTime(lead.createdAt)}</Detail>
            <Detail label="Consent">v{lead.consentVersion}</Detail>
          </section>

          {(lead.demo?.scheduledAt ?? lead.demo?.status) && (
            <section className="grid gap-2">
              <h3 className="text-sm font-semibold">Demo</h3>
              <Detail label="Status">{lead.demo?.status && DEMO_STATUS_LABEL[lead.demo.status]}</Detail>
              <Detail label="When">{lead.demo?.scheduledAt && formatDateTime(lead.demo.scheduledAt)}</Detail>
              <Detail label="Meeting">
                {lead.demo?.meetingUrl && (
                  <a href={lead.demo.meetingUrl} target="_blank" rel="noreferrer" className="underline">
                    Join link
                  </a>
                )}
              </Detail>
              <Detail label="Outcome">{lead.demo?.outcome}</Detail>
            </section>
          )}

          {lead.closedReason && (
            <section className="rounded-md border bg-muted/40 p-3 text-sm">
              <span className="font-medium">Reason: </span>
              {lead.closedReason}
            </section>
          )}

          {lead.tenantId && (
            <section className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
              Workspace provisioned {formatRelative(lead.provisionedAt)}. Manage it on the Tenants page.
            </section>
          )}

          <Tabs defaultValue="activity" className="grid gap-4">
            <TabsList className="w-full justify-start sm:w-fit">
              <TabsTrigger value="activity" className="flex-1 sm:flex-none">
                <History /> Activity
                <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px]">
                  {lead.activities?.length ?? 0}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="notes" className="flex-1 sm:flex-none">
                <StickyNote /> Notes
              </TabsTrigger>
            </TabsList>
            <TabsContent value="activity" className="mt-0 grid gap-3">
              <ActivityComposer leadId={lead._id} />
              <ol className="mt-2">
                {(lead.activities ?? []).map((a) => (
                  <ActivityItem key={a._id} activity={a} />
                ))}
              </ol>
            </TabsContent>
            {/* Kept mounted so switching tabs never drops unsaved note edits. */}
            <TabsContent value="notes" forceMount className="mt-0 data-[state=inactive]:hidden">
              <InternalNotes lead={lead} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </DetailPanel>
  );
};
