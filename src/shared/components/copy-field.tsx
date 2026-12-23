import { Check, Copy } from "lucide-react";
import { useId, useState } from "react";

import { copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

/** Read-only value with a copy button (keys, temporary passwords, links). */
export const CopyField = ({
  label,
  value,
  secret = false,
  onCopied,
}: {
  label: string;
  value: string;
  secret?: boolean;
  /** Called after a successful copy (e.g. to unlock "I've stored the key"). */
  onCopied?: () => void;
}) => {
  const id = useId();
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    if (await copyToClipboard(value)) {
      setState("copied");
      onCopied?.();
      setTimeout(() => setState("idle"), 1500);
    } else {
      setState("failed");
    }
  };

  return (
    <div className="grid gap-1.5">
      <span id={id} className="text-sm font-medium">
        {label}
      </span>
      <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
        <code
          aria-labelledby={id}
          // Clicking selects the whole value, so a manual Ctrl+C works when the clipboard API doesn't.
          onClick={(e) => window.getSelection()?.selectAllChildren(e.currentTarget)}
          className={`min-w-0 flex-1 cursor-text select-all break-all font-code text-sm ${secret ? "font-semibold" : ""}`}
        >
          {value}
        </code>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void copy()}
          aria-label={`Copy ${label}`}
        >
          {state === "copied" ? <Check className="text-success" /> : <Copy />}
        </Button>
      </div>
      <p aria-live="polite" className="text-xs text-muted-foreground empty:hidden">
        {state === "copied"
          ? "Copied."
          : state === "failed"
            ? "Copy failed. Select the value and press Ctrl+C."
            : ""}
      </p>
    </div>
  );
};
