import { useCallback, useEffect, useId, useState } from "react";

import { unsavedChanges } from "./unsaved-changes";

interface EditModeOptions {
  /** True when the form differs from the saved data. */
  dirty: boolean;
  /** Restore the saved values (reset the form, drop picked files). */
  onDiscard: () => void;
  /** Create forms start (and stay) editable; edit forms start read-only. */
  startEditing?: boolean;
  /**
   * Whether the form is on screen. Dialogs and panels stay mounted while
   * closed; a closed form never counts as unsaved (default true).
   */
  active?: boolean;
}

/**
 * View → Edit → Save/Cancel for every form that changes existing data:
 *  - fields are read-only until `edit()`;
 *  - `cancel()` (or `guard(action)`) with unsaved changes asks first (`discardDialog`);
 *  - `done()` after a successful save returns to read-only;
 *  - unsaved edits are reported to the app-wide navigation guard.
 */
export const useEditMode = ({ dirty, onDiscard, startEditing = false, active = true }: EditModeOptions) => {
  const id = useId();
  const [editing, setEditing] = useState(startEditing);
  // The action waiting for "Discard" to be confirmed (null = no dialog).
  const [pending, setPending] = useState<(() => void) | null>(null);
  const unsaved = active && editing && dirty;

  useEffect(() => {
    unsavedChanges.set(id, unsaved);
    return () => unsavedChanges.set(id, false);
  }, [id, unsaved]);

  const discard = useCallback(() => {
    unsavedChanges.set(id, false);
    onDiscard();
    setPending(null);
    setEditing(startEditing);
  }, [id, onDiscard, startEditing]);

  /** Runs `action` after discarding edits, asking first if there are unsaved changes. */
  const guard = (action?: () => void) => {
    if (unsaved) {
      setPending(() => action ?? (() => undefined));
      return;
    }
    discard();
    action?.();
  };

  /** Back to the initial mode (or straight to editing), e.g. when a panel opens for another record. */
  const reset = useCallback(
    (editNow?: boolean) => {
      setPending(null);
      setEditing(editNow ?? startEditing);
    },
    [startEditing],
  );

  return {
    editing,
    edit: () => setEditing(true),
    cancel: () => guard(),
    guard,
    /** Call after a successful save (synchronously clears the guard, so a redirect is not blocked). */
    done: () => {
      unsavedChanges.set(id, false);
      setEditing(startEditing);
    },
    reset,
    discardDialog: {
      open: pending !== null,
      onOpenChange: (open: boolean) => !open && setPending(null),
      onConfirm: () => {
        const action = pending;
        discard();
        action?.();
      },
    },
  };
};
