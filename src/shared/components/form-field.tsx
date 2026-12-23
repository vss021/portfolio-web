import { type ReactNode, useMemo } from "react";

import { cn } from "@/shared/lib/utils";
import { FormFieldContext } from "@/shared/ui/form-field-context";
import { Label } from "@/shared/ui/label";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string | undefined;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Label + control + hint/error. The hint stays visible next to an error (it
 * usually states the constraint that was broken), and both are linked to the
 * control for screen readers: Input, Textarea and SelectTrigger with
 * `id={htmlFor}` pick up aria-describedby / aria-invalid automatically.
 */
export const FormField = ({ label, htmlFor, error, hint, required, className, children }: FormFieldProps) => {
  const hintId = hint ? `${htmlFor}-hint` : undefined;
  const errorId = error ? `${htmlFor}-error` : undefined;
  const context = useMemo(
    () => ({
      id: htmlFor,
      describedBy: [hintId, errorId].filter(Boolean).join(" ") || undefined,
      invalid: Boolean(error),
      required: Boolean(required),
    }),
    [htmlFor, hintId, errorId, error, required],
  );

  return (
    <FormFieldContext.Provider value={context}>
      <div className={cn("grid content-start gap-1.5", className)}>
        <Label htmlFor={htmlFor}>
          {label}
          {required && (
            <span aria-hidden className="ml-0.5 text-destructive">
              *
            </span>
          )}
        </Label>
        {children}
        {hint && (
          <p id={hintId} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </FormFieldContext.Provider>
  );
};
