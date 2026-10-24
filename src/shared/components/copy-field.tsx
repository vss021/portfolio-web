import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

/** Read-only value with a copy button (keys, temporary passwords, links). */
export const CopyField = ({
  label,
  value,
  secret = false,
}: {
  label: string;
  value: string;
  secret?: boolean;
}) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (await copyToClipboard(value)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
        <code className={`min-w-0 flex-1 break-all text-sm ${secret ? "font-semibold" : ""}`}>{value}</code>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void copy()}
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check className="text-emerald-500" /> : <Copy />}
        </Button>
      </div>
    </div>
  );
};
