import { X } from "lucide-react";
import { type KeyboardEvent, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { useFieldAria } from "@/shared/ui/form-field-context";

/**
 * A list of short text items edited as chips. Enter (or comma) adds the typed
 * item, Backspace on an empty field removes the last one. Disabled when inside
 * a disabled fieldset, like any other input.
 */
export const TagInput = ({
  id,
  value = [],
  onChange,
  max = 10,
  maxLength = 60,
  placeholder = "Type and press Enter",
  invalid,
}: {
  id?: string;
  value?: string[] | undefined;
  onChange: (next: string[]) => void;
  max?: number;
  maxLength?: number;
  placeholder?: string;
  invalid?: boolean;
}) => {
  const [draft, setDraft] = useState("");
  const full = value.length >= max;
  const aria = useFieldAria(id, { "aria-invalid": invalid });

  const add = () => {
    const item = draft.trim();
    if (!item || full) return;
    if (!value.some((v) => v.toLowerCase() === item.toLowerCase())) onChange([...value, item]);
    setDraft("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add();
    } else if (e.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div
      className={cn(
        "flex min-h-10 w-full flex-wrap items-center gap-2 rounded-md border border-input bg-background px-2 py-1.5 text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
        invalid && "border-destructive",
      )}
    >
      {value.map((item, i) => (
        <span
          key={item}
          className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 py-0.5 pl-3 pr-1 font-medium text-primary"
        >
          {item}
          <button
            type="button"
            aria-label={`Remove ${item}`}
            onClick={() => onChange(value.filter((_, j) => j !== i))}
            className="rounded-full p-0.5 hover:bg-primary/20 disabled:pointer-events-none"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        maxLength={maxLength}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={add}
        placeholder={full ? `Up to ${max} items` : placeholder}
        // Not disabled: the field stays reachable, and Backspace still removes the last item.
        readOnly={full}
        aria-invalid={invalid}
        {...aria}
        className="h-7 min-w-[10rem] flex-1 bg-transparent px-1 outline-none placeholder:text-muted-foreground read-only:cursor-default disabled:cursor-not-allowed"
      />
    </div>
  );
};
