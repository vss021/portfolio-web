import { Search, X } from "lucide-react";
import { type ReactNode, useRef } from "react";

import { cn } from "@/shared/lib/utils";
import { Input } from "@/shared/ui/input";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name, e.g. "Search projects". */
  label: string;
  placeholder?: string;
  className?: string;
}

/** Search field with a leading icon and a clear button once there is text. */
export const SearchInput = ({ value, onChange, label, placeholder, className }: SearchInputProps) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Esc clears first; a second Esc can still close a surrounding dialog.
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        className="pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

/**
 * The row above a list: search and filters on the left, the result count
 * on the right. Every list page uses it, so filtering works the same everywhere.
 */
export const FilterBar = ({
  children,
  count,
  className,
}: {
  children: ReactNode;
  /** e.g. "12 projects"; announced politely when it changes. */
  count?: ReactNode;
  className?: string;
}) => (
  <div className={cn("flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center", className)}>
    {children}
    {count !== undefined && (
      <p aria-live="polite" className="text-sm tabular-nums text-muted-foreground sm:ml-auto">
        {count}
      </p>
    )}
  </div>
);
