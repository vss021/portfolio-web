import { ImagePlus, Star, X } from "lucide-react";
import { type DragEvent, useEffect, useId, useMemo, useState } from "react";
import { toast } from "react-toastify";

import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";

import { type GalleryImage, MAX_GALLERY_IMAGES } from "../api";

const ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
const MAX_MB = 5;

interface GalleryFieldProps {
  /** Saved images still kept (removed ones already filtered out). */
  saved: GalleryImage[];
  /** Picked but not uploaded yet (uploaded on Save). */
  pending: File[];
  onAdd: (files: File[]) => void;
  onRemoveSaved: (imageId: string) => void;
  onRemovePending: (index: number) => void;
  editing: boolean;
  /** Most images the field holds (saved + pending). Defaults to the gallery limit. */
  max?: number;
  /** Singular noun for counts and messages, e.g. "image" or "banner image". */
  noun?: string;
  /** When set, saved images get a "Make cover" action (applied on Save). */
  onMakeCover?: (imageId: string) => void;
  /** Saved image picked as the next cover, highlighted until Save. */
  coverId?: string;
}

/** Object URLs for pending files, revoked when they change or the field unmounts. */
const usePreviews = (files: File[]) => {
  const urls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);
  return urls;
};

/**
 * Project screenshots besides the banner. Pick several at once (or drop them
 * on the tile), add more later, remove any; changes apply on Save.
 */
export const GalleryField = ({
  saved,
  pending,
  onAdd,
  onRemoveSaved,
  onRemovePending,
  editing,
  max = MAX_GALLERY_IMAGES,
  noun = "image",
  onMakeCover,
  coverId,
}: GalleryFieldProps) => {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const previews = usePreviews(pending);
  const total = saved.length + pending.length;
  const room = max - total;
  const label = noun.charAt(0).toUpperCase() + noun.slice(1);

  const accept = (list: FileList | File[]) => {
    const files = Array.from(list);
    const valid = files.filter((f) => ACCEPT.includes(f.type) && f.size <= MAX_MB * 1024 * 1024);
    if (valid.length < files.length) {
      toast.warn(
        `Skipped ${files.length - valid.length} file(s): use PNG, JPEG, WEBP, GIF or AVIF up to ${MAX_MB} MB.`,
      );
    }
    if (valid.length > room) {
      toast.warn(`A project holds up to ${max} ${noun}s; added the first ${room}.`);
    }
    if (room > 0 && valid.length) onAdd(valid.slice(0, room));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (editing) accept(e.dataTransfer.files);
  };

  const remove = (label: string, onClick: () => void) =>
    editing && (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Remove ${label}`}
        className="absolute right-1.5 top-1.5 rounded-full bg-background/90 p-1 text-foreground shadow-sm transition hover:bg-destructive hover:text-destructive-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    );

  if (!editing && !total) {
    return <p className="rounded-md bg-muted/35 p-3 text-sm text-muted-foreground">No {noun}s yet.</p>;
  }

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {saved.map((image, i) => {
          const isNextCover = coverId === image._id;
          return (
            <div
              key={image._id}
              className={cn(
                "group relative aspect-video overflow-hidden rounded-md border bg-muted",
                isNextCover && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              )}
            >
              <a href={image.url} target="_blank" rel="noreferrer" title="Open full size">
                <img
                  src={image.url}
                  alt={`${label} ${i + 1}`}
                  width={320}
                  height={180}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </a>
              {isNextCover ? (
                <Badge className="absolute bottom-1.5 left-1.5 px-1.5 py-0 text-[10px]">Cover on save</Badge>
              ) : (
                editing &&
                onMakeCover && (
                  <button
                    type="button"
                    onClick={() => onMakeCover(image._id)}
                    aria-label={`Make ${noun} ${i + 1} the cover`}
                    className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground shadow-sm transition hover:bg-primary hover:text-primary-foreground"
                  >
                    <Star aria-hidden className="h-3 w-3" /> Make cover
                  </button>
                )
              )}
              {remove(`${noun} ${i + 1}`, () => onRemoveSaved(image._id))}
            </div>
          );
        })}
        {pending.map((file, i) => (
          <div
            key={`${file.name}-${i}`}
            className="relative aspect-video overflow-hidden rounded-md border border-primary/50 bg-muted"
          >
            <img src={previews[i]} alt={file.name} className="h-full w-full object-cover" />
            <Badge className="absolute bottom-1.5 left-1.5 px-1.5 py-0 text-[10px]">New</Badge>
            {remove(file.name, () => onRemovePending(i))}
          </div>
        ))}

        {editing && room > 0 && (
          <label
            htmlFor={inputId}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "flex aspect-video cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-center text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground",
              dragging && "border-primary bg-primary/5 text-foreground",
            )}
          >
            <ImagePlus className="h-5 w-5" />
            <span className="font-medium">Add {noun}s</span>
            <span>or drop them here</span>
            <input
              id={inputId}
              type="file"
              multiple
              accept={ACCEPT.join(",")}
              className="sr-only"
              onChange={(e) => {
                if (e.target.files) accept(e.target.files);
                e.target.value = ""; // allow picking the same file again
              }}
            />
          </label>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {total} / {max} {noun}s{editing && ` · select several at once · up to ${MAX_MB} MB each`}
        {pending.length > 0 && ` · ${pending.length} new, uploaded when you save`}
      </p>
    </div>
  );
};
