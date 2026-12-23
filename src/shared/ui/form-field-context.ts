import { createContext, useContext } from "react";

export interface FormFieldContextValue {
  /** The control id the label points at. */
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
}

export const FormFieldContext = createContext<FormFieldContextValue | null>(null);

type AriaInvalid = boolean | "true" | "false" | "grammar" | "spelling" | undefined;

/**
 * ARIA wiring for a control rendered inside <FormField>: links the hint and
 * the error (aria-describedby), flags the error (aria-invalid) and the
 * requirement (aria-required). Applies only to the control whose id matches
 * the field's `htmlFor`, so nested or secondary controls are left alone.
 * Props passed explicitly always win.
 */
export const useFieldAria = (
  id: string | undefined,
  props: {
    "aria-describedby"?: string | undefined;
    "aria-invalid"?: AriaInvalid;
    "aria-required"?: boolean | "true" | "false" | undefined;
  },
) => {
  const field = useContext(FormFieldContext);
  if (!field || !id || field.id !== id) return {};
  return {
    "aria-describedby": props["aria-describedby"] ?? field.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (field.invalid || undefined),
    "aria-required": props["aria-required"] ?? (field.required || undefined),
  };
};
