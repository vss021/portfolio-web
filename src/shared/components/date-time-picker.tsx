import { CalendarDays, Clock, X } from "lucide-react";
import { useMemo, useState } from "react";

import { userTimezone } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

interface DateTimePickerProps {
  id: string;
  /** ISO string, or "" when nothing is selected. */
  value: string;
  onChange: (iso: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string | undefined;
  /** Bookable hours (local time), end exclusive. */
  startHour?: number;
  endHour?: number;
  stepMinutes?: number;
  /** Slots must start at least this long from now. */
  leadMinutes?: number;
  /** Furthest selectable day, in days from today. */
  maxDays?: number;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });
const longDateLabel = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const timeLabel = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/**
 * Calendar + time-slot picker in a popover. Past days and past slots are
 * disabled; the value is emitted as an ISO string in the user's timezone.
 */
export const DateTimePicker = ({
  id,
  value,
  onChange,
  onBlur,
  placeholder = "Pick a date and time",
  invalid = false,
  describedBy,
  startHour = 9,
  endHour = 20,
  stepMinutes = 30,
  leadMinutes = 60,
  maxDays = 365,
}: DateTimePickerProps) => {
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(value) : undefined;
  const [day, setDay] = useState<Date | undefined>(selected && startOfDay(selected));

  const today = startOfDay(new Date());
  const lastDay = new Date(today.getTime() + maxDays * 86_400_000);

  // Every slot of the chosen day, flagged when it is too soon to book.
  const slots = useMemo(() => {
    if (!day) return [];
    const earliest = Date.now() + leadMinutes * 60_000;
    const result: { at: Date; disabled: boolean }[] = [];
    for (let minutes = startHour * 60; minutes < endHour * 60; minutes += stepMinutes) {
      const at = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        Math.floor(minutes / 60),
        minutes % 60,
      );
      result.push({ at, disabled: at.getTime() < earliest });
    }
    return result;
  }, [day, startHour, endHour, stepMinutes, leadMinutes]);

  const noSlotsLeft = slots.length > 0 && slots.every((s) => s.disabled);

  const pickDay = (next: Date | undefined) => {
    setDay(next);
    // Keep the chosen time when switching days, if it is still bookable.
    if (next && selected) {
      const moved = new Date(
        next.getFullYear(),
        next.getMonth(),
        next.getDate(),
        selected.getHours(),
        selected.getMinutes(),
      );
      onChange(moved.getTime() > Date.now() + leadMinutes * 60_000 ? moved.toISOString() : "");
    }
  };

  const pickSlot = (at: Date) => {
    onChange(at.toISOString());
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onBlur?.();
      }}
    >
      <div className="relative">
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            aria-haspopup="dialog"
            className={cn(
              "flex h-11 w-full items-center gap-2.5 rounded-md border border-input bg-background px-3 text-left text-sm ring-offset-background transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              invalid && "border-destructive",
            )}
          >
            <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
            {selected ? (
              <span className="font-medium">
                {dateLabel.format(selected)} · {timeLabel.format(selected)}
              </span>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </button>
        </PopoverTrigger>
        {selected && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setDay(undefined);
            }}
            aria-label="Clear preferred time"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <PopoverContent className="w-auto max-w-[calc(100vw-2rem)]">
        <div className="flex flex-col sm:flex-row">
          <Calendar
            mode="single"
            selected={day}
            onSelect={pickDay}
            defaultMonth={day ?? today}
            startMonth={today}
            endMonth={lastDay}
            disabled={[{ before: today }, { after: lastDay }]}
            weekStartsOn={1}
          />

          <div className="flex w-full flex-col border-t sm:w-52 sm:border-l sm:border-t-0">
            <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
              <Clock className="h-4 w-4 text-muted-foreground" />
              {day ? longDateLabel.format(day) : "Time"}
            </div>
            <div className="max-h-64 flex-1 overflow-y-auto p-3 sm:max-h-[280px]">
              {!day ? (
                <p className="px-1 py-6 text-center text-sm text-muted-foreground">Pick a date first.</p>
              ) : noSlotsLeft ? (
                <p className="px-1 py-6 text-center text-sm text-muted-foreground">
                  No times left {sameDay(day, today) ? "today" : "on this day"}. Try another date.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-2">
                  {slots.map(({ at, disabled }) => {
                    const active = selected?.getTime() === at.getTime();
                    return (
                      <Button
                        key={at.getTime()}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        disabled={disabled}
                        aria-pressed={active}
                        onClick={() => pickSlot(at)}
                        className="h-9 font-normal tabular-nums"
                      >
                        {timeLabel.format(at)}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">Times shown in {userTimezone()}</p>
      </PopoverContent>
    </Popover>
  );
};
