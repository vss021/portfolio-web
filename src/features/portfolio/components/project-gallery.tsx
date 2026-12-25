import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { type KeyboardEvent, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";

import { fitted, fittedSet } from "../lib/images";

const NavButtons = ({ onPrev, onNext }: { onPrev: () => void; onNext: () => void }) => (
  <>
    <Button
      variant="secondary"
      size="icon"
      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full opacity-90 shadow-md"
      onClick={onPrev}
      aria-label="Previous image"
    >
      <ChevronLeft />
    </Button>
    <Button
      variant="secondary"
      size="icon"
      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full opacity-90 shadow-md"
      onClick={onNext}
      aria-label="Next image"
    >
      <ChevronRight />
    </Button>
  </>
);

/**
 * Product-style media viewer: a thumbnail strip (vertical beside the image on
 * desktop, horizontal below it on phones), a large selected image with
 * previous/next arrows, and a full-size viewer on click. Arrow keys browse.
 */
export const ProjectGallery = ({ images, title }: { images: { url: string }[]; title: string }) => {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  if (!images.length) return null;

  const count = images.length;
  const current = images[Math.min(index, count - 1)]!;
  const go = (step: number) => setIndex((i) => (i + step + count) % count);
  const onKeyDown = (e: KeyboardEvent) => {
    if (count < 2) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  return (
    <div className="flex flex-col-reverse gap-4 sm:flex-row" onKeyDown={onKeyDown}>
      {count > 1 && (
        <div
          role="tablist"
          aria-label="Project images"
          className="scrollbar-subtle flex gap-3 overflow-x-auto pb-1 sm:max-h-[520px] sm:w-24 sm:shrink-0 sm:flex-col sm:overflow-y-auto sm:overflow-x-hidden sm:pb-0 sm:pr-1"
        >
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show image ${i + 1} of ${count}`}
              onClick={() => setIndex(i)}
              className={cn(
                "aspect-square w-20 shrink-0 overflow-hidden rounded-md border-2 bg-muted transition sm:w-full",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                i === index ? "border-primary" : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <img
                src={fitted(image.url, 240)}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      <div className="group relative min-w-0 flex-1 overflow-hidden rounded-surface border bg-muted">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label="Open full-size image"
          className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <img
            key={current.url}
            src={fitted(current.url, 1200)}
            srcSet={fittedSet(current.url)}
            sizes="(min-width: 1024px) 560px, 100vw"
            alt={count > 1 ? `${title}, image ${index + 1} of ${count}` : `${title}, screenshot`}
            className="aspect-[16/10] w-full object-cover object-left-top duration-200 animate-in fade-in"
          />
        </button>
        <span className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-background/80 px-3 py-1 text-xs font-medium opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
          <Expand className="h-3.5 w-3.5" /> {count > 1 ? `${index + 1} / ${count}` : "Enlarge"}
        </span>
        {count > 1 && <NavButtons onPrev={() => go(-1)} onNext={() => go(1)} />}
      </div>

      <Dialog open={zoomed} onOpenChange={setZoomed}>
        <DialogContent className="max-w-5xl gap-3 p-3 sm:p-4" onKeyDown={onKeyDown}>
          <DialogTitle className="sr-only">
            {title}: image {index + 1} of {count}
          </DialogTitle>
          <div className="relative flex items-center justify-center overflow-hidden rounded-md bg-black/90">
            <img
              src={fitted(current.url, 2000)}
              alt={count > 1 ? `${title}, image ${index + 1} of ${count}` : `${title}, screenshot`}
              className="max-h-[75vh] w-auto object-contain"
            />
            {count > 1 && <NavButtons onPrev={() => go(-1)} onNext={() => go(1)} />}
          </div>
          {count > 1 && (
            <p className="text-center text-sm text-muted-foreground">
              {index + 1} / {count}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
