import {
  type Announcements,
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

import { formatNumber } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";

import { sortableClasses, useSortableItem } from "../hooks/use-reorder";

/**
 * Drag-and-drop area for one list. Pointer and keyboard (Space to lift, arrows
 * to move, Space to drop) both work; screen readers hear item names.
 */
export const SortableArea = ({
  enabled,
  labelOf,
  onMove,
  children,
}: {
  enabled: boolean;
  labelOf: (id: string) => string;
  onMove: (activeId: string, overId: string) => void;
  children: ReactNode;
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${labelOf(String(active.id))}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${labelOf(String(active.id))} is over the position of ${labelOf(String(over.id))}.`
        : `${labelOf(String(active.id))} is no longer over a position.`,
    onDragEnd: ({ active, over }) =>
      over && over.id !== active.id
        ? `${labelOf(String(active.id))} moved to the position of ${labelOf(String(over.id))}.`
        : `${labelOf(String(active.id))} dropped in its original position.`,
    onDragCancel: ({ active }) => `Moving ${labelOf(String(active.id))} was cancelled.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && over.id !== active.id) onMove(String(active.id), String(over.id));
  };

  if (!enabled) return <>{children}</>;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "To reorder, press Space to pick up the item, use the arrow keys to move it, then press Space again to drop it. Press Escape to cancel.",
        },
      }}
    >
      {children}
    </DndContext>
  );
};

/** The grip users drag. Hidden from layout when reordering is off (search active, read-only). */
export const DragHandle = ({
  label,
  handleProps,
  disabled,
  disabledReason,
}: {
  label: string;
  handleProps: ReturnType<typeof useSortableItem>["handleProps"];
  disabled: boolean;
  disabledReason?: string;
}) => (
  <button
    type="button"
    {...(disabled ? {} : handleProps)}
    disabled={disabled}
    aria-label={`Reorder ${label}`}
    title={disabled ? disabledReason : "Drag to reorder"}
    className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
  >
    <GripVertical aria-hidden className="h-4 w-4" />
  </button>
);

/** "on": draggable · "off": handle shown but disabled (with a reason) · "hidden": no handle. */
export type HandleMode = "on" | "off" | "hidden";

/** Block wrapper for card grids and lists: renders `children(handle)`. */
export const SortableBlock = ({
  id,
  label,
  mode,
  offReason,
  className,
  children,
}: {
  id: string;
  label: string;
  mode: HandleMode;
  offReason?: string;
  className?: string;
  children: (handle: ReactNode) => ReactNode;
}) => {
  const sortable = useSortableItem(id, mode !== "on");
  const handle =
    mode === "hidden" ? null : (
      <DragHandle
        label={label}
        handleProps={sortable.handleProps}
        disabled={mode === "off"}
        disabledReason={offReason}
      />
    );
  return (
    <div
      ref={sortable.setNodeRef}
      style={sortable.style}
      className={cn("rounded-lg transition-shadow", sortableClasses(sortable), className)}
    >
      {children(handle)}
    </div>
  );
};

/** One line shown above lists that page beyond what was loaded. */
export const TruncatedNotice = ({ shown, total }: { shown: number; total: number }) =>
  total > shown ? (
    <p role="status" className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
      Showing the first {formatNumber(shown)} of {formatNumber(total)}. Reordering applies to the items shown.
    </p>
  ) : null;
