import { ChevronLeft, ChevronRight } from "lucide-react";
import { type KeyboardEvent, useState } from "react";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";

/** Project screenshots: thumbnails that open a full-size viewer (arrow keys / buttons to browse). */
export const ProjectGallery = ({ images, title }: { images: { url: string }[]; title: string }) => {
  const [index, setIndex] = useState<number | null>(null);
  if (!images.length) return null;

  const count = images.length;
  const go = (step: number) => setIndex((i) => (i === null ? i : (i + step + count) % count));
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Gallery</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((image, i) => (
          <button
            key={image.url}
            type="button"
            onClick={() => setIndex(i)}
            className="group aspect-video overflow-hidden rounded-lg border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Open image ${i + 1} of ${count}`}
          >
            <img
              src={image.url}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent className="max-w-5xl gap-3 p-3 sm:p-4" onKeyDown={onKeyDown}>
          <DialogTitle className="sr-only">
            {title}: image {index === null ? "" : index + 1} of {count}
          </DialogTitle>
          {index !== null && (
            <>
              <div className="relative flex items-center justify-center overflow-hidden rounded-md bg-black/90">
                <img
                  src={images[index]!.url}
                  alt={`${title}, image ${index + 1} of ${count}`}
                  className="max-h-[75vh] w-auto object-contain"
                />
                {count > 1 && (
                  <>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full opacity-90"
                      onClick={() => go(-1)}
                      aria-label="Previous image"
                    >
                      <ChevronLeft />
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full opacity-90"
                      onClick={() => go(1)}
                      aria-label="Next image"
                    >
                      <ChevronRight />
                    </Button>
                  </>
                )}
              </div>
              <p className="text-center text-sm text-muted-foreground">
                {index + 1} / {count}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};
