import { ImageIcon, Upload } from "lucide-react";
import { type Ref, useEffect, useId, useState } from "react";

import { cn } from "@/shared/lib/utils";

interface FileInputProps {
  label: string;
  accept: string;
  /** Existing file URL, shown until a new file is picked. */
  currentUrl?: string | undefined;
  value: File | null;
  onChange: (file: File | null) => void;
  error?: string | undefined;
  hint?: string;
  preview?: "image" | "none";
  /** View mode of an edit form: shows the current file, no picker. */
  readOnly?: boolean;
  /** The file input, e.g. to focus it when a required file is missing. */
  inputRef?: Ref<HTMLInputElement>;
}

/** File picker with live image preview and object-URL cleanup. */
export const FileInput = ({
  label,
  accept,
  currentUrl,
  value,
  onChange,
  error,
  hint,
  preview = "image",
  readOnly = false,
  inputRef,
}: FileInputProps) => {
  const id = useId();
  const [objectUrl, setObjectUrl] = useState<string>();

  useEffect(() => {
    if (!value) {
      setObjectUrl(undefined);
      return;
    }
    const url = URL.createObjectURL(value);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const shown = objectUrl ?? currentUrl;

  if (readOnly) {
    return (
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">{label}</span>
        <div className="flex items-center gap-4 rounded-md bg-muted/35 p-3 text-sm">
          {preview === "image" && (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
              {currentUrl ? (
                <img
                  src={currentUrl}
                  alt=""
                  width={64}
                  height={64}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              ) : (
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
          )}
          {currentUrl ? (
            <a
              href={currentUrl}
              target="_blank"
              rel="noreferrer"
              className="truncate text-primary hover:underline"
            >
              View current file
            </a>
          ) : (
            <span className="text-muted-foreground">No file uploaded</span>
          )}
        </div>
      </div>
    );
  }

  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-center gap-4 rounded-md border border-dashed p-3 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 ring-offset-background hover:bg-muted/50",
          error && "border-destructive",
        )}
      >
        {preview === "image" && (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
            {shown ? (
              <img
                src={shown}
                alt=""
                width={64}
                height={64}
                decoding="async"
                className="h-full w-full object-contain"
              />
            ) : (
              <ImageIcon className="h-6 w-6 text-muted-foreground" />
            )}
          </div>
        )}
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <Upload className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{value ? value.name : shown ? "Replace file" : "Choose a file"}</span>
        </div>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
};
