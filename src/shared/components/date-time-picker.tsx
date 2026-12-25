import { CalendarDays, Clock, X } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";

import { userTimezone } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Input } from "@/shared/ui/input";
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
  /**
   * Expand the calendar in place instead of in a popover. Use it inside
   * dialogs: a modal dialog locks scrolling and focus outside itself, which
   * makes a popover's time list unusable.
   */
  inline?: boolean;
}

type SlotOptions = Required<
  Pick<DateTimePickerProps, "startHour" | "endHour" | "stepMinutes" | "leadMinutes" | "maxDays">
>;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
const pad = (n: number) => String(n).padStart(2, "0");

const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });
const longDateLabel = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const timeLabel = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/**
 * Arrow keys, Home and End move through the bookable slots; up and down stay
 * in the same column. Moving does not choose, because choosing closes the picker.
 */
const moveBetweenSlots = (e: KeyboardEvent<HTMLElement>) => {
  const slots = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=option]:enabled")];
  const i = slots.findIndex((slot) => slot === document.activeElement);
  if (i < 0) return;
  const sameColumn = (slot: HTMLButtonElement) => slot.offsetLeft === slots[i]!.offsetLeft;
  const targets: Record<string, HTMLButtonElement | undefined> = {
    ArrowRight: slots[i + 1],
    ArrowLeft: slots[i - 1],
    ArrowDown: slots.slice(i + 1).find(sameColumn),
    ArrowUp: slots.slice(0, i).reverse().find(sameColumn),
    Home: slots[0],
    End: slots[slots.length - 1],
  };
  if (!(e.key in targets)) return;
  e.preventDefault();
  targets[e.key]?.focus();
};

/** Calendar on the left; time slots of the chosen day plus a custom time on the right. */
const DateTimePanel = ({
  value,
  onChange,
  onPicked,
  maxDays,
  startHour,
  endHour,
  stepMinutes,
  leadMinutes,
}: SlotOptions & {
  value: string;
  onChange: (iso: string) => void;
  /** Called once a time is chosen, so the caller can close the picker. */
  onPicked: () => void;
}) => {
  const selected = value ? new Date(value) : undefined;
  const [day, setDay] = useState<Date | undefined>(selected && startOfDay(selected));
  const [custom, setCustom] = useState(
    selected ? `${pad(selected.getHours())}:${pad(selected.getMinutes())}` : "",
  );
  const [customError, setCustomError] = useState<string>();
  const customId = useId();

  // Follow the value when it is set from outside (e.g. a dialog prefilling a saved time).
  const selectedTime = selected?.getTime();
  useEffect(() => {
    if (selectedTime !== undefined) setDay(startOfDay(new Date(selectedTime)));
  }, [selectedTime]);

  const today = startOfDay(new Date());
  const lastDay = new Date(today.getTime() + maxDays * 86_400_000);
  const earliest = () => Date.now() + leadMinutes * 60_000;

  // Every slot of the chosen day, flagged when it is too soon to book.
  const slots = useMemo(() => {
    if (!day) return [];
    const soonest = Date.now() + leadMinutes * 60_000;
    const result: { at: Date; disabled: boolean }[] = [];
    for (let minutes = startHour * 60; minutes < endHour * 60; minutes += stepMinutes) {
      const at = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        Math.floor(minutes / 60),
        minutes % 60,
      );
      result.push({ at, disabled: at.getTime() < soonest });
    }
    return result;
  }, [day, startHour, endHour, stepMinutes, leadMinutes]);

  // One tab stop for the whole list: the slot last moved to, else the chosen one, else the first free one.
  const [focusedSlot, setFocusedSlot] = useState<number>();
  const free = slots.filter((s) => !s.disabled).map((s) => s.at.getTime());
  const tabStop = [focusedSlot, selectedTime].find((t) => t !== undefined && free.includes(t)) ?? free[0];

  const noSlotsLeft = slots.length > 0 && slots.every((s) => s.disabled);

  const pickDay = (next: Date | undefined) => {
    setDay(next);
    setCustomError(undefined);
    // Keep the chosen time when switching days, if it is still bookable.
    if (next && selected) {
      const moved = new Date(
        next.getFullYear(),
        next.getMonth(),
        next.getDate(),
        selected.getHours(),
        selected.getMinutes(),
      );
      onChange(moved.getTime() > earliest() ? moved.toISOString() : "");
    }
  };

  const pick = (at: Date) => {
    onChange(at.toISOString());
    onPicked();
  };

  const applyCustom = () => {
    if (!day) return setCustomError("Pick a date first.");
    const match = /^(\d{2}):(\d{2})$/.exec(custom);
    if (!match) return setCustomError("Enter a time.");
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(match[1]), Number(match[2]));
    if (at.getTime() < earliest()) return setCustomError("Choose a later time.");
    setCustomError(undefined);
    pick(at);
  };

  return (
    <div className="flex flex-col">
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

        <div className="flex min-w-0 flex-1 flex-col border-t sm:min-w-52 sm:border-l sm:border-t-0">
          <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
            <Clock className="h-4 w-4 text-muted-foreground" />
            {day ? longDateLabel.format(day) : "Time"}
          </div>
          <div className="scrollbar-subtle max-h-56 flex-1 overflow-y-auto overscroll-contain p-3">
            {!day ? (
              <p className="px-1 py-6 text-center text-sm text-muted-foreground">Pick a date first.</p>
            ) : noSlotsLeft ? (
              <p className="px-1 py-6 text-center text-sm text-muted-foreground">
                No slots left {sameDay(day, today) ? "today" : "on this day"}. Try another date or a custom
                time.
              </p>
            ) : (
              <div
                role="listbox"
                aria-label="Time slots"
                onKeyDown={moveBetweenSlots}
                className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2"
              >
                {slots.map(({ at, disabled }) => {
                  const active = selected?.getTime() === at.getTime();
                  return (
                    <Button
                      key={at.getTime()}
                      type="button"
                      size="sm"
                      role="option"
                      aria-selected={active}
                      tabIndex={at.getTime() === tabStop ? 0 : -1}
                      onFocus={() => setFocusedSlot(at.getTime())}
                      variant={active ? "default" : "outline"}
                      disabled={disabled}
                      onClick={() => pick(at)}
                      className="h-9 font-normal tabular-nums"
                    >
                      {timeLabel.format(at)}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Any exact time, for meetings outside the regular slots. */}
          <div className="grid gap-1.5 border-t p-3">
            <label htmlFor={customId} className="text-xs font-medium text-muted-foreground">
              Other time
            </label>
            <div className="flex gap-2">
              <Input
                id={customId}
                type="time"
                value={custom}
                disabled={!day}
                onChange={(e) => {
                  setCustom(e.target.value);
                  setCustomError(undefined);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCustom();
                  }
                }}
                className="h-9"
                aria-invalid={Boolean(customError)}
              />
              <Button
                type="button"
                size="sm"
                className="h-9"
                disabled={!day || !custom}
                onClick={applyCustom}
              >
                Set
              </Button>
            </div>
            {customError && (
              <p role="alert" className="text-xs text-destructive">
                {customError}
              </p>
            )}
          </div>
        </div>
      </div>
      <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">Times shown in {userTimezone()}</p>
    </div>
  );
};

interface FieldProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: Date | undefined;
  placeholder: string;
  open: boolean;
}

/** The field showing the chosen date and time (same look in both modes). Forwards its ref for the popover anchor. */
const Field = forwardRef<HTMLButtonElement, FieldProps>(({ selected, placeholder, open, ...button }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-expanded={open}
    {...button}
    className={cn(
      "flex h-11 w-full items-center gap-2.5 rounded-md border border-input bg-background px-3 text-left text-sm ring-offset-background transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-[invalid=true]:border-destructive",
      button.className,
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
));
Field.displayName = "DateTimeField";

/**
 * Date + time picker: pick a day, then a 30-minute slot or any custom time.
 * The picker closes once a time is chosen. Past days and times are disabled;
 * the value is an ISO string in the user's timezone.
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
  inline = false,
}: DateTimePickerProps) => {
  // Inline pickers start open only when nothing is chosen yet.
  const [open, setOpen] = useState(inline && !value);
  const selected = value ? new Date(value) : undefined;
  const panelProps = { value, onChange, maxDays, startHour, endHour, stepMinutes, leadMinutes };
  const close = () => {
    setOpen(false);
    onBlur?.();
  };
  const fieldProps = {
    id,
    selected,
    placeholder,
    open,
    "aria-invalid": invalid,
    "aria-describedby": describedBy,
  };
  const clear = selected && (
    <button
      type="button"
      onClick={() => onChange("")}
      aria-label="Clear date and time"
      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      <X className="h-4 w-4" />
    </button>
  );

  if (inline) {
    return (
      <div className="grid gap-2">
        <div className="relative">
          <Field
            {...fieldProps}
            onClick={() => (open ? close() : setOpen(true))}
            className={selected ? "pr-10" : undefined}
          />
          {clear}
        </div>
        {open && (
          <div className="overflow-hidden rounded-lg border shadow-sm">
            <DateTimePanel {...panelProps} onPicked={close} />
          </div>
        )}
      </div>
    );
  }

  return (
    <Popover open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <div className="relative">
        <PopoverTrigger asChild>
          <Field {...fieldProps} aria-haspopup="dialog" />
        </PopoverTrigger>
        {clear}
      </div>
      <PopoverContent className="w-auto max-w-[calc(100vw-2rem)]">
        <DateTimePanel {...panelProps} onPicked={close} />
      </PopoverContent>
    </Popover>
  );
};
