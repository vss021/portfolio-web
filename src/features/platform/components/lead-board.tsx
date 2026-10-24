import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CalendarClock, Copy, GripVertical } from "lucide-react";
import { useMemo, useState } from "react";

import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/misc";

import type { BoardColumn, Lead } from "../api";
import { allowedTargets, BOARD_ORDER, type LeadStage, STAGES } from "../lifecycle";

interface LeadBoardProps {
  columns: BoardColumn[] | undefined;
  loading: boolean;
  onOpen: (lead: Lead) => void;
  /** A card was dropped on a column it is allowed to move to. */
  onMove: (lead: Lead, to: LeadStage) => void;
  /** "+N more" in a column: show the full list in the table view. */
  onShowAll: (stage: LeadStage) => void;
}

const LeadCardBody = ({ lead }: { lead: Lead }) => (
  <>
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate font-medium">{lead.name}</p>
        <p className="truncate text-xs text-muted-foreground">{lead.portfolioName}</p>
      </div>
      <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/50" />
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
      <span className="ml-auto text-[11px] text-muted-foreground">{formatRelative(lead.updatedAt)}</span>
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
        // Enter opens; Space is reserved by dnd-kit's keyboard sensor for dragging.
        if (e.key === "Enter") onOpen(lead);
      }}
      aria-label={`${lead.name}, ${STAGES[lead.stage].label}. Press Enter to open, Space to move.`}
      className={cn(
        "cursor-grab touch-none p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing",
        isDragging && "opacity-30",
      )}
    >
      <LeadCardBody lead={lead} />
    </Card>
  );
};

const Column = ({
  column,
  dropState,
  onOpen,
  onShowAll,
}: {
  column: BoardColumn;
  dropState: "idle" | "allowed" | "blocked";
  onOpen: (lead: Lead) => void;
  onShowAll: (stage: LeadStage) => void;
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: column.stage, disabled: dropState === "blocked" });
  const meta = STAGES[column.stage];
  const hidden = column.total - column.items.length;

  return (
    <section
      ref={setNodeRef}
      aria-label={`${meta.label} (${column.total})`}
      className={cn(
        "flex w-72 shrink-0 flex-col rounded-lg border bg-muted/30 transition-all",
        dropState === "blocked" && "opacity-40",
        dropState === "allowed" && "border-dashed border-primary/60",
        isOver && dropState === "allowed" && "bg-primary/10 ring-2 ring-primary",
      )}
    >
      <header className="flex items-center gap-2 border-b p-3">
        <span className={cn("h-2 w-2 rounded-full", meta.accent)} />
        <h3 className="text-sm font-semibold">{meta.label}</h3>
        <span className="ml-auto rounded-full bg-background px-2 text-xs text-muted-foreground">
          {column.total}
        </span>
      </header>
      <div className="flex max-h-[calc(100vh-18rem)] min-h-24 flex-col gap-2 overflow-y-auto p-2">
        {column.items.map((lead) => (
          <DraggableCard key={lead._id} lead={lead} onOpen={onOpen} />
        ))}
        {column.total === 0 && (
          <p className="p-4 text-center text-xs text-muted-foreground">{meta.description}</p>
        )}
        {hidden > 0 && (
          <button
            type="button"
            onClick={() => onShowAll(column.stage)}
            className="rounded p-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            +{hidden} more in table view
          </button>
        )}
      </div>
    </section>
  );
};

/**
 * Kanban view of the onboarding pipeline. Dragging a card highlights only the
 * columns it may legally move to (mirrored lifecycle rules); dropping hands
 * over to the stage/provision dialog, which collects the required data.
 */
export const LeadBoard = ({ columns, loading, onOpen, onMove, onShowAll }: LeadBoardProps) => {
  const [dragging, setDragging] = useState<Lead>();
  const sensors = useSensors(
    // A small distance threshold keeps plain clicks working (open the drawer).
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const ordered = useMemo(
    () =>
      BOARD_ORDER.map((stage) => columns?.find((c) => c.stage === stage) ?? { stage, total: 0, items: [] }),
    [columns],
  );
  const targets = useMemo(() => (dragging ? allowedTargets(dragging) : []), [dragging]);

  const onDragStart = (e: DragStartEvent) => setDragging((e.active.data.current as { lead: Lead }).lead);
  const onDragEnd = (e: DragEndEvent) => {
    const lead = (e.active.data.current as { lead: Lead } | undefined)?.lead;
    const to = e.over?.id as LeadStage | undefined;
    setDragging(undefined);
    if (lead && to && to !== lead.stage && allowedTargets(lead).includes(to)) onMove(lead, to);
  };

  if (loading) {
    return (
      <div className="flex gap-4 overflow-hidden">
        {BOARD_ORDER.slice(0, 5).map((s) => (
          <Skeleton key={s} className="h-96 w-72 shrink-0" />
        ))}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(undefined)}
    >
      <div className="scrollbar-subtle flex gap-4 overflow-x-auto pb-4">
        {ordered.map((column) => (
          <Column
            key={column.stage}
            column={column}
            onOpen={onOpen}
            onShowAll={onShowAll}
            dropState={
              !dragging || column.stage === dragging.stage
                ? "idle"
                : targets.includes(column.stage)
                  ? "allowed"
                  : "blocked"
            }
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
