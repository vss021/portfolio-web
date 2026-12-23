import { type ReactNode, useEffect, useId, useRef, useState } from "react";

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

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  /**
   * Typed confirmation for irreversible actions: the confirm button stays
   * disabled until the user types this exact text (e.g. the tenant slug).
   */
  confirmText?: string;
  /** Extra inputs the action needs (e.g. a required reason). */
  children?: ReactNode;
  /** Disable confirm for reasons the caller owns (e.g. reason still empty). */
  confirmDisabled?: boolean;
}

/**
 * Explicit confirmation for destructive or irreversible actions. Cancel gets
 * initial focus, so a stray Enter never confirms.
 */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
  onConfirm,
  confirmText,
  children,
  confirmDisabled = false,
}: ConfirmDialogProps) => {
  const inputId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [typed, setTyped] = useState("");

  // Every opening starts from an empty confirmation.
  useEffect(() => {
    if (open) setTyped("");
  }, [open]);

  const matches = !confirmText || typed.trim() === confirmText;

  return (
    <Dialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
      <DialogContent
        className="max-w-md"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          cancelRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {(children ?? confirmText) && (
          <div className="grid gap-4">
            {children}
            {confirmText && (
              <div className="grid gap-1.5">
                <label htmlFor={inputId} className="text-sm">
                  Type <span className="font-code font-semibold">{confirmText}</span> to confirm
                </label>
                <Input
                  id={inputId}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  className="font-code"
                />
              </div>
            )}
          </div>
        )}
        <DialogFooter>
          <Button ref={cancelRef} variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            onClick={onConfirm}
            loading={loading}
            disabled={!matches || confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
