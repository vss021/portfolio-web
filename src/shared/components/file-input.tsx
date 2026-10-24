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
