import { Pencil } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { useBlocker } from "react-router-dom";

import { unsavedChanges, useHasUnsavedChanges } from "@/shared/hooks/unsaved-changes";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { ConfirmDialog } from "./confirm-dialog";

interface EditActionsProps {
  editing: boolean;
  dirty: boolean;
  saving?: boolean;
  onEdit: () => void;
  onCancel: () => void;
  /** Dialogs: a "Close" button next to "Edit" while read-only. */
  onClose?: () => void;
  editLabel?: string;
  saveLabel?: string;
  /** id of the <form> when these buttons render outside it (e.g. in a page or card header). */
  form?: string;
  /** Create forms: Save is always shown (there is nothing to compare against). */
  alwaysShowSave?: boolean;
  size?: "default" | "sm";
  className?: string;
}

/**
 * The buttons of the edit pattern: "Edit" while read-only; "Cancel" while
 * editing, plus "Save" once something actually changed.
 */
export const EditActions = ({
  editing,
  dirty,
  saving = false,
  onEdit,
  onCancel,
  onClose,
  editLabel = "Edit",
  saveLabel = "Save changes",
  form,
  alwaysShowSave = false,
  size = "default",
  className,
}: EditActionsProps) => (
  <div className={cn("flex flex-wrap items-center gap-2", className)}>
    {editing ? (
      <>
        <Button type="button" variant="outline" size={size} onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        {(dirty || alwaysShowSave) && (
          <Button type="submit" form={form} size={size} loading={saving}>
            {saveLabel}
          </Button>
        )}
      </>
    ) : (
      <>
        {onClose && (
          <Button type="button" variant="ghost" size={size} onClick={onClose}>
            Close
          </Button>
        )}
        <Button type="button" variant="outline" size={size} onClick={onEdit}>
          <Pencil /> {editLabel}
        </Button>
      </>
    )}
  </div>
);

/**
 * Wraps a form's fields: read-only until editing. A disabled <fieldset>
 * disables every native and Radix control inside it; index.css styles them as
 * read-only values rather than faded, unusable inputs.
 */
export const EditableFieldset = ({
  editing,
  className,
  children,
}: {
  editing: boolean;
  className?: string;
  children: ReactNode;
}) => (
  <fieldset
    disabled={!editing}
    data-readonly={editing ? undefined : ""}
    aria-readonly={!editing || undefined}
    className={cn("min-w-0", className)}
  >
    {children}
  </fieldset>
);

/** Confirmation before throwing edits away (Cancel with changes, closing a dialog). */
export const DiscardChangesDialog = (props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) => (
  <ConfirmDialog
    {...props}
    title="Discard changes?"
    description="Your unsaved changes will be lost."
    confirmLabel="Discard"
    destructive
  />
);

/**
 * Mounted once (dashboard shell): asks before leaving a page or closing the
 * tab while any edit-mode form has unsaved changes.
 */
export const UnsavedChangesGuard = () => {
  const hasUnsaved = useHasUnsavedChanges();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      unsavedChanges.any() &&
      currentLocation.pathname + currentLocation.search !== nextLocation.pathname + nextLocation.search,
  );

  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => !open && blocker.reset?.()}
      title="Leave without saving?"
      description="You have unsaved changes on this page. They will be lost if you leave."
      confirmLabel="Leave page"
      destructive
      onConfirm={() => blocker.proceed?.()}
    />
  );
};
