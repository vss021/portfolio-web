import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

/** Copyable code block (what a developer pastes into the site). */
export const CodeBlock = ({ code, label }: { code: string; label: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyToClipboard(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error("Couldn’t copy. Select the text and copy it manually.");
    }
  };
  return (
    <div className="relative min-w-0">
      <pre
        role="region"
        aria-label={label}
        tabIndex={0}
        className="max-h-[28rem] overflow-auto rounded-md border bg-muted/50 p-3 pr-12 font-code text-xs leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <code>{code}</code>
      </pre>
      <Button
        size="icon"
        variant="ghost"
        className="absolute right-1.5 top-1.5"
        aria-label={copied ? "Copied" : `Copy ${label}`}
        onClick={() => void copy()}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  );
};
