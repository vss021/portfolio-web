import {
  ArrowRight,
  CalendarClock,
  Inbox,
  Mail,
  MoreHorizontal,
  Pencil,
  PhoneCall,
  Pin,
  PinOff,
  Rocket,
  StickyNote,
  Trash2,
  Video,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, useCallback, useEffect, useId, useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { DiscardChangesDialog, EditActions } from "@/shared/components/edit-mode";
import { OptionGroup } from "@/shared/components/option-group";
import { UserAvatar } from "@/shared/components/user-avatar";
import { unsavedChanges } from "@/shared/hooks/unsaved-changes";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Textarea } from "@/shared/ui/textarea";

import {
  type Lead,
  type LeadActivity,
  type LeadNote,
  type LoggableActivity,
  useAddLeadActivityMutation,
  useAddLeadNoteMutation,
  useDeleteLeadNoteMutation,
  useUpdateLeadNoteMutation,
} from "../api";
import { StageBadge } from "./badges";

/* ------------------------------------------------------------------ shared */

const MAX_LENGTH = { activity: 2000, note: 5000 };

/**
 * Text box + footer used by BOTH tabs, so logging an activity and writing a
 * note look and behave the same. Ctrl/⌘ + Enter submits. Closing the lead or
 * leaving the page with text still in the box asks first.
 */
const Composer = ({
  placeholder,
  submitLabel,
  maxLength,
  loading,
  onSubmit,
  toolbar,
}: {
  placeholder: string;
  submitLabel: string;
  maxLength: number;
  loading: boolean;
  onSubmit: (text: string) => Promise<boolean>;
  toolbar?: ReactNode;
}) => {
  const [text, setText] = useState("");
  const trimmed = text.trim();
  const id = useId();
  const unsaved = Boolean(trimmed);

  useEffect(() => {
    unsavedChanges.set(id, unsaved);
    return () => unsavedChanges.set(id, false);
  }, [id, unsaved]);

  const submit = async () => {
    if (!trimmed || loading) return;
    if (await onSubmit(trimmed)) setText("");
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <div className="rounded-lg border bg-card shadow-sm transition-shadow focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/30">
      {toolbar && <div className="border-b px-3 py-2">{toolbar}</div>}
      <Textarea
        rows={3}
        value={text}
        maxLength={maxLength}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        className="resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
      />
      <div className="flex items-center gap-2 border-t px-3 py-2">
        <span className="hidden text-xs text-muted-foreground sm:inline">
          <kbd className="rounded border bg-muted px-1 font-sans">Ctrl</kbd> +{" "}
          <kbd className="rounded border bg-muted px-1 font-sans">Enter</kbd> to save
        </span>
        {text && (
          <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => setText("")}>
            Clear
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          className={cn(!text && "ml-auto")}
          disabled={!trimmed}
          loading={loading}
          onClick={() => void submit()}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};

/** "2 hours ago" with the exact date on hover. */
const When = ({ at }: { at: string }) => (
  <time dateTime={at} title={formatDateTime(at)} className="text-xs text-muted-foreground">
    {formatRelative(at)}
  </time>
);

const EmptyList = ({ icon, title, hint }: { icon: ReactNode; title: string; hint: string }) => (
  <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-8 text-center">
    <span className="mb-1 text-muted-foreground [&_svg]:h-6 [&_svg]:w-6">{icon}</span>
    <p className="text-sm font-medium">{title}</p>
    <p className="text-xs text-muted-foreground">{hint}</p>
  </div>
);

/* ---------------------------------------------------------------- activity */

const ACTIVITY: Record<LeadActivity["type"], { label: string; icon: ReactNode; tone: string }> = {
  created: { label: "Request submitted", icon: <Inbox />, tone: "bg-muted text-muted-foreground" },
  note: { label: "Note", icon: <StickyNote />, tone: "bg-warning-subtle text-warning" },
  call: { label: "Call", icon: <PhoneCall />, tone: "bg-success-subtle text-success" },
  email: { label: "Email", icon: <Mail />, tone: "bg-info-subtle text-info" },
  meeting: { label: "Meeting", icon: <Video />, tone: "bg-progress-subtle text-progress" },
  stage_change: { label: "Stage changed", icon: <ArrowRight />, tone: "bg-primary/15 text-primary" },
  demo_updated: { label: "Demo updated", icon: <CalendarClock />, tone: "bg-warning-subtle text-warning" },
  provisioned: {
    label: "Workspace provisioned",
    icon: <Rocket />,
    tone: "bg-success-subtle text-success",
  },
};

const LOGGABLE: { value: LoggableActivity; label: string; icon: ReactNode; placeholder: string }[] = [
  { value: "call", label: "Call", icon: <PhoneCall />, placeholder: "What was discussed on the call?" },
  { value: "email", label: "Email", icon: <Mail />, placeholder: "What did the email say?" },
  { value: "meeting", label: "Meeting", icon: <Video />, placeholder: "How did the meeting go?" },
  { value: "note", label: "Other", icon: <StickyNote />, placeholder: "Anything else that happened…" },
];

const ActivityEntry = ({ activity }: { activity: LeadActivity }) => {
  const meta = ACTIVITY[activity.type];
  return (
    <li className="group relative flex gap-3 pb-6 last:pb-0">
      {/* Timeline rail between icons. */}
      <span aria-hidden className="absolute bottom-0 left-4 top-9 w-px bg-border group-last:hidden" />
      <span
        className={cn(
          "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full [&_svg]:h-4 [&_svg]:w-4",
          meta.tone,
        )}
      >
        {meta.icon}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {activity.type === "stage_change" && activity.fromStage && activity.toStage ? (
            <span className="flex flex-wrap items-center gap-1.5">
              <StageBadge stage={activity.fromStage} />
              <ArrowRight className="h-3 w-3 text-muted-foreground" />
              <StageBadge stage={activity.toStage} />
            </span>
          ) : (
            <span className="font-medium">{meta.label}</span>
          )}
          {activity.actorName && <span className="text-muted-foreground">by {activity.actorName}</span>}
          <span className="ml-auto">
            <When at={activity.createdAt} />
          </span>
        </div>
        {activity.note && (
          <p className="mt-2 whitespace-pre-line rounded-md bg-muted/40 px-3 py-2 text-sm">{activity.note}</p>
        )}
      </div>
    </li>
  );
};

/** Log calls, emails and meetings; full append-only history below. */
export const ActivityTab = ({ lead }: { lead: Lead }) => {
  const [type, setType] = useState<LoggableActivity>("call");
  const [add, { isLoading }] = useAddLeadActivityMutation();
  const current = LOGGABLE.find((t) => t.value === type) ?? LOGGABLE[0]!;
  const activities = lead.activities ?? [];

  const log = async (note: string) => {
    try {
      await add({ id: lead._id, type, note }).unwrap();
      toast.success(`${current.label === "Other" ? "Activity" : current.label} logged`);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  };

  return (
    <div className="grid gap-6">
      <Composer
        placeholder={current.placeholder}
        submitLabel={`Log ${current.label === "Other" ? "activity" : current.label.toLowerCase()}`}
        maxLength={MAX_LENGTH.activity}
        loading={isLoading}
        onSubmit={log}
        toolbar={
          <OptionGroup
            label="Activity type"
            value={type}
            onChange={setType}
            options={LOGGABLE.map(({ value, label, icon }) => ({ value, label, icon }))}
            className="border-0 bg-transparent p-0"
          />
        }
      />
      {activities.length ? (
        <ol>
          {activities.map((a) => (
            <ActivityEntry key={a._id} activity={a} />
          ))}
        </ol>
      ) : (
        <EmptyList
          icon={<CalendarClock />}
          title="No activity yet"
          hint="Calls, emails and stage changes show up here."
        />
      )}
    </div>
  );
};

/* ------------------------------------------------------------------- notes */

const NoteCard = ({ leadId, note }: { leadId: string; note: LeadNote }) => {
  const [update, { isLoading: saving }] = useUpdateLeadNoteMutation();
  const [remove, { isLoading: deleting }] = useDeleteLeadNoteMutation();
  const [draft, setDraft] = useState(note.body);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dirty = draft.trim() !== note.body;
  const restore = useCallback(() => setDraft(note.body), [note.body]);
  const mode = useEditMode({ dirty, onDiscard: restore });

  const run = async (action: Promise<unknown>, success: string) => {
    try {
      await action;
      toast.success(success);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  };

  const save = async () => {
    if (!draft.trim()) return;
    if (await run(update({ id: leadId, noteId: note._id, body: draft.trim() }).unwrap(), "Note updated")) {
      mode.done();
    }
  };

  return (
    <li
      className={cn(
        "rounded-lg border bg-card p-4 shadow-sm",
        note.pinned && "border-primary/40 bg-primary/[0.03]",
      )}
    >
      <div className="flex items-start gap-3">
        <UserAvatar name={note.authorName ?? "?"} className="h-8 w-8 text-xs" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="truncate text-sm font-medium">{note.authorName ?? "Platform team"}</span>
            <When at={note.createdAt} />
            {note.editedAt && (
              <span className="text-xs text-muted-foreground" title={formatDateTime(note.editedAt)}>
                · edited
              </span>
            )}
            {note.pinned && (
              <Badge variant="secondary" className="gap-1 px-1.5 py-0 text-xs">
                <Pin className="h-3 w-3" /> Pinned
              </Badge>
            )}
          </div>

          {mode.editing ? (
            <form
              className="mt-2 grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <Textarea
                rows={4}
                value={draft}
                maxLength={MAX_LENGTH.note}
                onChange={(e) => setDraft(e.target.value)}
                aria-label="Edit note"
                autoFocus
              />
              <EditActions
                editing
                dirty={dirty && Boolean(draft.trim())}
                saving={saving}
                onEdit={mode.edit}
                onCancel={mode.cancel}
                saveLabel="Save note"
                size="sm"
                className="justify-end"
              />
            </form>
          ) : (
            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm">{note.body}</p>
          )}
        </div>

        {!mode.editing && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="-mr-2 -mt-1 h-8 w-8" aria-label="Note actions">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() =>
                  void run(
                    update({ id: leadId, noteId: note._id, pinned: !note.pinned }).unwrap(),
                    note.pinned ? "Note unpinned" : "Note pinned",
                  )
                }
              >
                {note.pinned ? <PinOff /> : <Pin />} {note.pinned ? "Unpin" : "Pin to top"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={mode.edit}>
                <Pencil /> Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => setConfirmDelete(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <DiscardChangesDialog {...mode.discardDialog} />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this note?"
        description="It is removed for the whole platform team. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() =>
          void run(remove({ id: leadId, noteId: note._id }).unwrap(), "Note deleted").then(
            (ok) => ok && setConfirmDelete(false),
          )
        }
      />
    </li>
  );
};

/** Private notes: as many as needed, pinned first, each editable and deletable. */
export const NotesTab = ({ lead }: { lead: Lead }) => {
  const [add, { isLoading }] = useAddLeadNoteMutation();
  const notes = lead.notes ?? [];

  const addNote = async (body: string) => {
    try {
      await add({ id: lead._id, body }).unwrap();
      toast.success("Note added");
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  };

  return (
    <div className="grid gap-6">
      <Composer
        placeholder="Write a private note for the platform team…"
        submitLabel="Add note"
        maxLength={MAX_LENGTH.note}
        loading={isLoading}
        onSubmit={addNote}
      />
      {notes.length ? (
        <ul className="grid gap-3">
          {notes.map((note) => (
            <NoteCard key={note._id} leadId={lead._id} note={note} />
          ))}
        </ul>
      ) : (
        <EmptyList icon={<StickyNote />} title="No notes yet" hint="Only the platform team can see notes." />
      )}
    </div>
  );
};
