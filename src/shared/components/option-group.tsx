import type { ReactNode } from "react";

import { useRovingRadio } from "@/shared/hooks/use-roving-radio";
import { cn } from "@/shared/lib/utils";

export interface Option<T extends string> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
}

interface OptionGroupProps<T extends string> {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  /** "segmented": one compact row; "cards": larger tiles with descriptions. */
  variant?: "segmented" | "cards";
  className?: string;
}

/**
 * Single-choice control (ARIA radiogroup): arrow keys move and select,
 * like native radios. Used for settings with a handful of options.
 */
export const OptionGroup = <T extends string>({
  label,
  value,
  options,
  onChange,
  variant = "segmented",
  className,
}: OptionGroupProps<T>) => {
  const radio = useRovingRadio(
    options.map((o) => o.value),
    value,
    onChange,
  );

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        variant === "segmented"
          ? "inline-flex flex-wrap gap-1 rounded-lg border bg-muted/40 p-1"
          : "grid gap-3 sm:grid-cols-3",
        className,
      )}
    >
      {options.map((option, i) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            {...radio(i)}
            className={cn(
              "text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              variant === "segmented"
                ? cn(
                    "inline-flex items-center gap-2 rounded-md px-3 py-1.5 [&_svg]:size-4",
                    checked
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )
                : cn(
                    "grid gap-2 rounded-lg border p-3 text-left",
                    checked
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "hover:border-foreground/30",
                  ),
            )}
          >
            {option.icon}
            <span>{option.label}</span>
            {variant === "cards" && option.description && (
              <span className="text-xs font-normal text-muted-foreground">{option.description}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};
