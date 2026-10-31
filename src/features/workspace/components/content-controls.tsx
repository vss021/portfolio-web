import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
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
import { Switch } from "@/shared/ui/misc";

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
}: {
  status: ContentStatus;
  onChange: (status: ContentStatus) => Promise<unknown>;
  label: string;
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
        disabled={pending}
        onCheckedChange={(checked) => void toggle(checked)}
        aria-label={`Publish ${label}`}
      />
      <StatusBadge status={status} />
    </div>
  );
};

/** Row menu: view (read-only), edit (opens unlocked) and a named, confirmed delete. */
export const RowActions = ({
  name,
  onView,
  onEdit,
  onDelete,
}: {
  name: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => Promise<unknown>;
}) => {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    try {
      await onDelete();
      toast.success(`"${name}" deleted`);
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
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setConfirming(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete "${name}"?`}
        description="This permanently removes it from your portfolio, including any uploaded image."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void remove()}
      />
    </>
  );
};
