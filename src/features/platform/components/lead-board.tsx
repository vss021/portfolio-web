import {
  type Announcements,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { ArrowRight, CalendarClock, Copy, GripVertical } from "lucide-react";
import { useMemo, useState } from "react";

import { ErrorState } from "@/shared/components/states";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { formatDateTime, formatNumber, formatRelative } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/misc";

import type { BoardColumn, Lead } from "../api";
import { allowedTargets, BOARD_STAGES, type LeadStage, STAGES } from "../lifecycle";

interface LeadBoardProps {
  columns: BoardColumn[] | undefined;
  loading: boolean;
  /** A failed load must not look like an empty pipeline. */
  error?: unknown;
  onRetry?: () => void;
  onOpen: (lead: Lead) => void;
  /** A card was dropped on a column it is allowed to move to. */
  onMove: (lead: Lead, to: LeadStage) => void;
  /** Show leads in the table view, filtered to `stage` (or all when omitted). */
  onShowAll: (stage?: LeadStage) => void;
}

type DropState = "idle" | "allowed" | "blocked";

// ── Card ────────────────────────────────────────────────────────────────────

const LeadCardBody = ({ lead, draggable = true }: { lead: Lead; draggable?: boolean }) => (
  <>
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate font-medium">{lead.name}</p>
        <p className="truncate text-xs text-muted-foreground">{lead.portfolioName}</p>
      </div>
      {draggable && <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/50" />}
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      {lead.demo?.scheduledAt && lead.stage === "demo" && (
        <Badge variant="warning" className="font-normal">
          <CalendarClock className="h-3 w-3" /> {formatDateTime(lead.demo.scheduledAt)}
        </Badge>
      )}
      {lead.flags.includes("possible_duplicate") && (
        <Badge variant="outline" className="font-normal">
          <Copy className="h-3 w-3" /> Duplicate?
        </Badge>
      )}
      <span className="ml-auto text-xs text-muted-foreground">{formatRelative(lead.updatedAt)}</span>
    </div>
  </>
);

const DraggableCard = ({ lead, onOpen }: { lead: Lead; onOpen: (lead: Lead) => void }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead._id, data: { lead } });
  return (
    <Card
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(lead)}
      onKeyDown={(e) => {
        // Enter opens, unless this card is being moved (then it drops). Every other key goes to
        // dnd-kit's own handler, which this prop replaces: Space picks the card up.
        if (e.key === "Enter" && !isDragging) onOpen(lead);
        else listeners?.onKeyDown?.(e);
      }}
      aria-label={`${lead.name}, ${STAGES[lead.stage].label}. Press Enter to open, Space to move.`}
      className={cn(
        "cursor-grab touch-manipulation select-none p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing",
        isDragging && "opacity-30",
      )}
    >
      <LeadCardBody lead={lead} />
    </Card>
  );
};

/** Tap-to-open card used on phones (no drag; moves happen in the drawer). */
const StaticCard = ({ lead, onOpen }: { lead: Lead; onOpen: (lead: Lead) => void }) => (
  <button type="button" onClick={() => onOpen(lead)} className="w-full text-left">
    <Card className="p-3 shadow-sm transition-colors active:bg-muted/60">
      <LeadCardBody lead={lead} draggable={false} />
    </Card>
  </button>
);

// ── Column ──────────────────────────────────────────────────────────────────

const ColumnHeader = ({ column }: { column: BoardColumn }) => {
  const meta = STAGES[column.stage];
  return (
    <header className="flex items-center gap-2 border-b p-3">
      <span className={cn("h-2 w-2 shrink-0 rounded-full", meta.accent)} />
      <h2 className="truncate text-sm font-semibold">{meta.label}</h2>
      <span className="ml-auto rounded-full bg-background px-2 text-xs text-muted-foreground">
        {formatNumber(column.total)}
      </span>
    </header>
  );
};

const ColumnFooter = ({
  column,
  onShowAll,
}: {
  column: BoardColumn;
  onShowAll: (stage: LeadStage) => void;
}) => {
  const hidden = column.total - column.items.length;
  if (column.total === 0) {
    return (
      <p className="p-4 text-center text-xs text-muted-foreground">{STAGES[column.stage].description}</p>
    );
  }
  if (hidden <= 0) return null;
  return (
    <button
      type="button"
      onClick={() => onShowAll(column.stage)}
      className="rounded p-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      +{formatNumber(hidden)} more in table view
    </button>
  );
};

const DroppableColumn = ({
  column,
  dropState,
  onOpen,
  onShowAll,
}: {
  column: BoardColumn;
  dropState: DropState;
  onOpen: (lead: Lead) => void;
  onShowAll: (stage: LeadStage) => void;
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: column.stage, disabled: dropState === "blocked" });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${STAGES[column.stage].label} (${column.total})`}
      className={cn(
        // Tablet: fixed-width snapping columns that scroll sideways. Large screens: 5 equal columns.
        "flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col rounded-lg border bg-muted/30 transition-[opacity,background-color,border-color,box-shadow] sm:w-72",
        "xl:w-auto xl:min-w-0 xl:max-w-none",
        dropState === "blocked" && "opacity-40",
        dropState === "allowed" && "border-dashed border-primary/60",
        isOver && dropState === "allowed" && "bg-primary/10 ring-2 ring-primary",
      )}
    >
      <ColumnHeader column={column} />
      <div className="flex max-h-[calc(100vh-19rem)] min-h-28 flex-col gap-2 overflow-y-auto p-2">
        {column.items.map((lead) => (
          <DraggableCard key={lead._id} lead={lead} onOpen={onOpen} />
        ))}
        <ColumnFooter column={column} onShowAll={onShowAll} />
      </div>
    </section>
  );
};

// ── Keyboard moves ──────────────────────────────────────────────────────────

/** Left and right arrows jump to the next column the lead may enter, instead of nudging by pixels. */
const nextColumn: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const step = event.code === "ArrowRight" ? 1 : event.code === "ArrowLeft" ? -1 : 0;
  const { collisionRect, droppableContainers, droppableRects } = context;
  if (!step || !collisionRect) return undefined;
  event.preventDefault();

  const cardCentre = collisionRect.left + collisionRect.width / 2;
  const distances = droppableContainers
    .getEnabled()
    .flatMap((container) => droppableRects.get(container.id) ?? [])
    .map((rect) => ({ rect, distance: rect.left + rect.width / 2 - cardCentre }))
    // Less than half a column away is the column the card is already over.
    .filter(({ rect, distance }) => distance * step > rect.width / 2)
    .sort((a, b) => Math.abs(a.distance) - Math.abs(b.distance));
  const target = distances[0];
  return target && { ...currentCoordinates, x: currentCoordinates.x + target.distance };
};

const leadName = (active: { data: { current?: unknown } }) =>
  (active.data.current as { lead: Lead } | undefined)?.lead.name ?? "Lead";
const columnName = (over: { id: string | number }) => STAGES[over.id as LeadStage].label;

const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${leadName(active)}.`,
  onDragOver: ({ active, over }) =>
    over ? `${leadName(active)} is over ${columnName(over)}.` : `${leadName(active)} is not over a stage.`,
  onDragEnd: ({ active, over }) =>
    over ? `${leadName(active)} dropped on ${columnName(over)}.` : `${leadName(active)} was not moved.`,
  onDragCancel: ({ active }) => `Moving ${leadName(active)} was cancelled.`,
};

const accessibility = {
  announcements,
  screenReaderInstructions: {
    draggable:
      "Press Enter to open the lead. To move it, press Space to pick it up, use the left and right arrow keys to choose a stage, then press Space again to drop it. Press Escape to cancel.",
  },
};

// ── Layouts ─────────────────────────────────────────────────────────────────

/** Tablet and desktop: drag and drop between pipeline columns. */
const DragBoard = ({
  columns,
  onOpen,
  onMove,
  onShowAll,
}: Omit<LeadBoardProps, "loading" | "columns" | "error" | "onRetry"> & { columns: BoardColumn[] }) => {
  const [dragging, setDragging] = useState<Lead>();
  const sensors = useSensors(
    // A small distance threshold keeps plain clicks working (open the drawer).
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // On touch screens a swipe scrolls the board, so a drag starts by holding the card.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: nextColumn }),
  );
  const targets = useMemo(() => (dragging ? allowedTargets(dragging) : []), [dragging]);

  const onDragStart = (e: DragStartEvent) => setDragging((e.active.data.current as { lead: Lead }).lead);
  const onDragEnd = (e: DragEndEvent) => {
    const lead = (e.active.data.current as { lead: Lead } | undefined)?.lead;
    const to = e.over?.id as LeadStage | undefined;
    setDragging(undefined);
    if (lead && to && to !== lead.stage && allowedTargets(lead).includes(to)) onMove(lead, to);
  };

  const dropState = (stage: LeadStage): DropState =>
    !dragging || stage === dragging.stage ? "idle" : targets.includes(stage) ? "allowed" : "blocked";

  return (
    <DndContext
      sensors={sensors}
      accessibility={accessibility}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(undefined)}
    >
      <div className="scrollbar-subtle flex snap-x gap-3 overflow-x-auto pb-3 xl:grid xl:grid-cols-5 xl:overflow-visible xl:pb-0">
        {columns.map((column) => (
          <DroppableColumn
            key={column.stage}
            column={column}
            dropState={dropState(column.stage)}
            onOpen={onOpen}
            onShowAll={onShowAll}
          />
        ))}
      </div>
      <DragOverlay>
        {dragging && (
          <Card className="w-72 rotate-2 cursor-grabbing p-3 shadow-xl">
            <LeadCardBody lead={dragging} />
          </Card>
        )}
      </DragOverlay>
    </DndContext>
  );
};

/** Phones: pick a stage, see its cards full width; tap a card to open and move it. */
const StageSwitcherBoard = ({
  columns,
  onOpen,
  onShowAll,
}: Pick<LeadBoardProps, "onOpen" | "onShowAll"> & { columns: BoardColumn[] }) => {
  const [active, setActive] = useState<LeadStage>(columns.find((c) => c.total > 0)?.stage ?? "new_request");
  const column = columns.find((c) => c.stage === active) ?? columns[0];

  return (
    <div className="grid gap-3">
      <div
        role="group"
        aria-label="Pipeline stage"
        className="scrollbar-none -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1"
      >
        {columns.map((c) => (
          <button
            key={c.stage}
            type="button"
            aria-pressed={c.stage === active}
            onClick={() => setActive(c.stage)}
            className={cn(
              "flex shrink-0 snap-start items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors",
              c.stage === active
                ? "border-primary bg-primary/10 font-medium text-foreground"
                : "text-muted-foreground",
            )}
          >
            <span aria-hidden className={cn("h-2 w-2 rounded-full", STAGES[c.stage].accent)} />
            {STAGES[c.stage].label}
            <span className="text-xs text-muted-foreground">{formatNumber(c.total)}</span>
          </button>
        ))}
      </div>
      {column && (
        <section aria-label={STAGES[column.stage].label} className="rounded-lg border bg-muted/30">
          <ColumnHeader column={column} />
          <div className="flex flex-col gap-2 p-2">
            {column.items.map((lead) => (
              <StaticCard key={lead._id} lead={lead} onOpen={onOpen} />
            ))}
            <ColumnFooter column={column} onShowAll={onShowAll} />
          </div>
        </section>
      )}
      <p className="text-center text-xs text-muted-foreground">Tap a lead to see details and move it.</p>
    </div>
  );
};

/**
 * Kanban view of the onboarding pipeline (New request → Contacted → Demo →
 * Approved → Completed). Paused and closed leads are kept out of the board and
 * linked to the table view.
 */
export const LeadBoard = ({
  columns,
  loading,
  error,
  onRetry,
  onOpen,
  onMove,
  onShowAll,
}: LeadBoardProps) => {
  const isTabletUp = useMediaQuery("(min-width: 768px)");

  const pipeline = useMemo(
    () =>
      BOARD_STAGES.map((stage) => columns?.find((c) => c.stage === stage) ?? { stage, total: 0, items: [] }),
    [columns],
  );
  const offBoard = useMemo(
    () => (columns ?? []).filter((c) => !BOARD_STAGES.includes(c.stage)).reduce((sum, c) => sum + c.total, 0),
    [columns],
  );

  if (loading) {
    return (
      <div className="flex gap-3 overflow-hidden xl:grid xl:grid-cols-5">
        {BOARD_STAGES.map((s) => (
          <Skeleton key={s} className="h-80 w-72 shrink-0 xl:w-auto" />
        ))}
      </div>
    );
  }

  if (error) return <ErrorState error={error} {...(onRetry && { onRetry })} />;

  return (
    <div className="grid gap-4">
      {isTabletUp ? (
        <DragBoard columns={pipeline} onOpen={onOpen} onMove={onMove} onShowAll={onShowAll} />
      ) : (
        <StageSwitcherBoard columns={pipeline} onOpen={onOpen} onShowAll={onShowAll} />
      )}
      {offBoard > 0 && (
        <button
          type="button"
          onClick={() => onShowAll()}
          className="inline-flex items-center gap-1.5 justify-self-start text-sm text-muted-foreground hover:text-foreground"
        >
          {formatNumber(offBoard)} paused or closed {offBoard === 1 ? "lead" : "leads"} not shown on the
          board. View in table
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
