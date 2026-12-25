import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { type CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { cn } from "@/shared/lib/utils";

import { type ReorderResource, useReorderContentMutation } from "../api";

/** Menu fallback for drag and drop. An undefined action is not possible (already first/last). */
export interface MoveActions {
  top?: () => void;
  up?: () => void;
  down?: () => void;
  bottom?: () => void;
}

const arrayMove = <T>(list: T[], from: number, to: number): T[] => {
  const next = list.slice();
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
};

/**
 * The order the client sees and edits, saved as one list (PUT …/order).
 * Moves apply immediately and roll back if the save fails.
 */
export const useReorder = <T extends { _id: string }>(resource: ReorderResource, items: T[] | undefined) => {
  const [save, { isLoading: saving }] = useReorderContentMutation();
  const [pending, setPending] = useState<string[] | null>(null);

  // Fresh data from the server (after the save, or any refetch) replaces the optimistic order.
  useEffect(() => setPending(null), [items]);

  const ordered = useMemo(() => {
    const list = items ?? [];
    if (!pending) return list;
    const byId = new Map(list.map((item) => [item._id, item]));
    const sorted = pending.map((id) => byId.get(id)).filter((item): item is T => Boolean(item));
    // Anything that appeared since the move keeps its place at the end.
    return [...sorted, ...list.filter((item) => !pending.includes(item._id))];
  }, [items, pending]);

  /** Moves `activeId` to the position of `overId` (both in the full list). */
  const moveTo = useCallback(
    async (activeId: string, overId: string) => {
      const ids = ordered.map((item) => item._id);
      const from = ids.indexOf(activeId);
      const to = ids.indexOf(overId);
      if (from < 0 || to < 0 || from === to) return;
      const next = arrayMove(ids, from, to);
      setPending(next);
      try {
        await save({ resource, ids: next }).unwrap();
      } catch (err) {
        setPending(null);
        toast.error(`Couldn’t save the new order. ${getErrorMessage(err)}`);
      }
    },
    [ordered, resource, save],
  );

  /** Menu actions for one item, moving within `siblings` (e.g. one timeline kind). */
  const moveActions = useCallback(
    (id: string, siblings: T[] = ordered): MoveActions => {
      const index = siblings.findIndex((item) => item._id === id);
      const first = siblings[0]?._id;
      const last = siblings[siblings.length - 1]?._id;
      const prev = siblings[index - 1]?._id;
      const next = siblings[index + 1]?._id;
      const go = (target: string | undefined) =>
        target && target !== id ? () => void moveTo(id, target) : undefined;
      return {
        top: index > 0 ? go(first) : undefined,
        up: go(prev),
        down: go(next),
        bottom: index < siblings.length - 1 ? go(last) : undefined,
      };
    },
    [ordered, moveTo],
  );

  return { items: ordered, moveTo, moveActions, saving };
};

/** One reorderable item: the node is both draggable (by its handle) and a drop target. */
export const useSortableItem = (id: string, disabled: boolean) => {
  const drag = useDraggable({ id, disabled });
  const drop = useDroppable({ id, disabled });
  const { setNodeRef: setDragRef } = drag;
  const { setNodeRef: setDropRef } = drop;
  const setNodeRef = useCallback(
    (node: HTMLElement | null) => {
      setDragRef(node);
      setDropRef(node);
    },
    [setDragRef, setDropRef],
  );

  const style: CSSProperties | undefined = drag.transform
    ? { transform: CSS.Translate.toString(drag.transform), position: "relative", zIndex: 20 }
    : undefined;

  return {
    setNodeRef,
    style,
    isDragging: drag.isDragging,
    /** Highlight for the position the dragged item will take. */
    isOver: drop.isOver && !drag.isDragging,
    handleProps: {
      ref: drag.setActivatorNodeRef,
      ...drag.attributes,
      ...drag.listeners,
    },
  };
};

/** Classes for a sortable item's container while dragging or hovered by a dragged item. */
export const sortableClasses = (state: { isDragging: boolean; isOver: boolean }) =>
  cn(
    state.isDragging && "opacity-80 shadow-lg ring-2 ring-primary/40",
    state.isOver && "ring-2 ring-primary ring-offset-2 ring-offset-background",
  );
