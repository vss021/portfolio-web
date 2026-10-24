import { ImageIcon, Upload } from "lucide-react";
import { useEffect, useId, useState } from "react";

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
                <img src={currentUrl} alt="" className="h-full w-full object-contain" />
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

  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-center gap-4 rounded-md border border-dashed p-3 transition-colors hover:bg-muted/50",
          error && "border-destructive",
        )}
      >
        {preview === "image" && (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
            {shown ? (
              <img src={shown} alt="" className="h-full w-full object-contain" />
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
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
};
