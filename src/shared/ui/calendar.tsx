import { ChevronLeft, ChevronRight } from "lucide-react";
import type * as React from "react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/shared/lib/utils";

import { buttonVariants } from "./button";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

/** react-day-picker v9 styled with the app's design tokens (shadcn/ui pattern). */
export const Calendar = ({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) => (
  <DayPicker
    showOutsideDays={showOutsideDays}
    className={cn("p-3", className)}
    classNames={{
      months: "relative flex flex-col gap-4",
      month: "space-y-3",
      month_caption: "flex h-9 items-center justify-center",
      caption_label: "text-sm font-semibold",
      nav: "absolute inset-x-0 top-0 flex items-center justify-between",
      button_previous: cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "h-9 w-9 text-muted-foreground",
      ),
      button_next: cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-9 w-9 text-muted-foreground"),
      month_grid: "w-full border-collapse",
      weekdays: "flex",
      weekday: "w-9 text-center text-[0.75rem] font-medium text-muted-foreground",
      week: "mt-1 flex w-full",
      day: "h-9 w-9 p-0 text-center text-sm",
      day_button: cn(
        buttonVariants({ variant: "ghost" }),
        "h-9 w-9 rounded-md p-0 font-normal aria-selected:opacity-100",
      ),
      selected:
        "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground",
      today: "[&>button]:border [&>button]:border-primary/50 [&>button]:font-semibold",
      outside: "text-muted-foreground/50",
      disabled: "text-muted-foreground/40 [&>button]:pointer-events-none [&>button]:line-through",
      hidden: "invisible",
      ...classNames,
    }}
    components={{
      Chevron: ({ orientation }) =>
        orientation === "left" ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />,
    }}
    {...props}
  />
);
