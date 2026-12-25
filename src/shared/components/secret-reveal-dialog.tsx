import { ShieldAlert } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";

import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

import { CopyField } from "./copy-field";

interface SecretRevealDialogProps {
  /** The secret to show; the dialog is open while it is set. */
  secret: string | undefined;
  title: string;
  description?: ReactNode;
  label?: string;
  /** Extra copyable lines (e.g. an env var line). */
  children?: ReactNode;
  /** Called only from the explicit acknowledgement button. */
  onDone: () => void;
}

/**
 * Shows a secret exactly once. Esc, clicking outside and the corner X are
 * all disabled: the only way out is "I've stored it", which unlocks after
 * copying or ticking the confirmation. Nothing can dismiss it by accident.
 */
export const SecretRevealDialog = ({
  secret,
  title,
  description,
  label = "Key",
  children,
  onDone,
}: SecretRevealDialogProps) => {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setCopied(false);
    setSaved(false);
  }, [secret]);

  const block = (e: Event) => e.preventDefault();

  return (
    // Close requests are ignored: onOpenChange never closes it.
    <Dialog open={Boolean(secret)} onOpenChange={() => undefined}>
      <DialogContent hideClose onEscapeKeyDown={block} onInteractOutside={block} className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {secret && (
          <div className="grid gap-4">
            <p className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning-subtle p-3 text-sm">
              <ShieldAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <span>This is the only time it is shown. Store it somewhere safe before you close this.</span>
            </p>
            <CopyField label={label} value={secret} secret onCopied={() => setCopied(true)} />
            {children}
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={saved} onCheckedChange={(v) => setSaved(v === true)} />I saved it somewhere
              safe
            </label>
          </div>
        )}
        <DialogFooter>
          <Button onClick={onDone} disabled={!copied && !saved}>
            I&apos;ve stored it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
