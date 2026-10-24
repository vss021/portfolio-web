import { Check } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import { NEXT_STEPS } from "../content";

/** Vertical stepper. `completed` = number of steps already done. */
export const NextSteps = ({ completed = 0, className }: { completed?: number; className?: string }) => (
  <ol className={cn("space-y-0", className)}>
    {NEXT_STEPS.map((step, i) => {
      const done = i < completed;
      const current = i === completed;
      return (
        <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
          {i < NEXT_STEPS.length - 1 && (
            <span aria-hidden className="absolute left-[13px] top-8 h-[calc(100%-2rem)] w-px bg-border" />
          )}
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
              done && "border-primary bg-primary text-primary-foreground",
              current && "border-primary text-primary",
              !done && !current && "text-muted-foreground",
            )}
          >
            {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
          </span>
          <div className="pt-0.5">
            <p className={cn("text-sm font-medium", !done && !current && "text-muted-foreground")}>
              {step.title}
            </p>
            <p className="text-sm text-muted-foreground">{step.text}</p>
          </div>
        </li>
      );
    })}
  </ol>
);
