import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Eye,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { cn } from "@/shared/lib/utils";
import type { ContentStatus } from "@/shared/types/api";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";

import type { MoveActions } from "../hooks/use-reorder";

export const StatusBadge = ({ status }: { status: ContentStatus }) =>
  status === "published" ? <Badge variant="success">Published</Badge> : <Badge variant="muted">Draft</Badge>;

/**
 * Publish/unpublish in one click. Drafts are visible only in the dashboard;
 * published items appear on the public portfolio (within ~1 minute of caching).
 */
export const PublishSwitch = ({
  status,
  onChange,
  label,
  disabled = false,
}: {
  status: ContentStatus;
  onChange: (status: ContentStatus) => Promise<unknown>;
  label: string;
  /** Read-only workspace (suspended or offboarding). */
  disabled?: boolean;
}) => {
  const [pending, setPending] = useState(false);
  const toggle = async (checked: boolean) => {
    setPending(true);
    try {
      await onChange(checked ? "published" : "draft");
      toast.success(checked ? `${label} published` : `${label} moved to drafts`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };
  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={status === "published"}
        disabled={pending || disabled}
        onCheckedChange={(checked) => void toggle(checked)}
        aria-label={`Publish ${label}`}
      />
      <StatusBadge status={status} />
    </div>
  );
};

/**
 * Create forms: whether the new item goes live straight away. Always visible,
 * so nobody is surprised by what visitors can see.
 */
export const PublishOnCreateField = ({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) => {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border p-3">
      <div className="grid gap-0.5">
        <Label htmlFor={id}>Publish on site</Label>
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {checked
            ? "Visitors see it as soon as you save."
            : "Saved as a draft. Only you can see it until you publish it."}
        </p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={`${id}-hint`} />
    </div>
  );
};

/**
 * Row menu: view (read-only), edit (opens unlocked), optional reordering and a
 * named, confirmed delete. In a read-only workspace only "View" remains.
 */
export const RowActions = ({
  name,
  onView,
  onEdit,
  onDelete,
  move,
  readOnly = false,
}: {
  name: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => Promise<unknown>;
  /** Keyboard-friendly alternative to drag and drop. Omitted actions show as disabled. */
  move?: MoveActions;
  readOnly?: boolean;
}) => {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    try {
      await onDelete();
      toast.success(`“${name}” deleted`);
      setConfirming(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${name}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onView}>
            <Eye /> View details
          </DropdownMenuItem>
          {!readOnly && (
            <>
              <DropdownMenuItem onSelect={onEdit}>
                <Pencil /> Edit
              </DropdownMenuItem>
              {move && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={!move.top} onSelect={move.top}>
                    <ArrowUpToLine /> Move to top
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={!move.up} onSelect={move.up}>
                    <ArrowUp /> Move up
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={!move.down} onSelect={move.down}>
                    <ArrowDown /> Move down
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={!move.bottom} onSelect={move.bottom}>
                    <ArrowDownToLine /> Move to bottom
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => setConfirming(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 /> Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete “${name}”?`}
        description="This permanently removes it from your portfolio, including any uploaded image."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void remove()}
      />
    </>
  );
};

/** Icon or logo for a content tile, framed so odd-sized uploads line up. */
export const TileMedia = ({ src, round = false }: { src: string; round?: boolean }) => (
  <span
    className={cn(
      "flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border bg-muted/40",
      // Light chip in dark mode too: many brand logos are black and vanish on dark surfaces.
      round ? "rounded-full" : "rounded-md p-1.5 dark:border-transparent dark:bg-slate-100",
    )}
  >
    <img
      src={src}
      alt=""
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
      className={cn("h-full w-full", round ? "object-cover" : "object-contain")}
    />
  </span>
);

/**
 * One card shape for every icon-led content type (skills, tools, coding
 * platforms): the title opens the details, the menu holds edit and delete,
 * and publishing sits in the footer where it reads as the item's state.
 */
export const ContentTile = ({
  media,
  title,
  meta,
  actions,
  footer,
  onOpen,
  handle,
}: {
  media: ReactNode;
  title: string;
  meta?: ReactNode;
  actions: ReactNode;
  footer: ReactNode;
  onOpen: () => void;
  /** Drag handle, when the list can be reordered. */
  handle?: ReactNode;
}) => (
  <article className="flex h-full min-w-0 flex-col rounded-lg border bg-card">
    <div className="flex items-start gap-3 p-[var(--card-pad)]">
      {handle && <div className="-ml-2 -mt-0.5">{handle}</div>}
      {media}
      <div className="min-w-0 flex-1 pt-0.5">
        <button
          type="button"
          onClick={onOpen}
          className="block max-w-full truncate text-left font-medium hover:underline"
        >
          {title}
        </button>
        {meta}
      </div>
      <div className="-mr-2 -mt-1">{actions}</div>
    </div>
    <div className="mt-auto border-t px-[var(--card-pad)] py-2.5">{footer}</div>
  </article>
);
