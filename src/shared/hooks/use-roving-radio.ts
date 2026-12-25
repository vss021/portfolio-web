import { type KeyboardEvent, useRef } from "react";

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Button props for a custom radiogroup that behaves like native radios: one
 * tab stop, and the arrow keys move and select. Call the result with each
 * option's index and spread it on that option's <button>.
 */
export const useRovingRadio = <T>(values: readonly T[], value: T, onChange: (value: T) => void) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabStop = Math.max(0, values.indexOf(value));

  return (index: number) => ({
    ref: (el: HTMLButtonElement | null) => {
      refs.current[index] = el;
    },
    type: "button" as const,
    role: "radio",
    "aria-checked": values[index] === value,
    tabIndex: index === tabStop ? 0 : -1,
    onClick: () => onChange(values[index]!),
    onKeyDown: (e: KeyboardEvent) => {
      const step = STEPS[e.key];
      if (!step) return;
      e.preventDefault();
      const next = (index + step + values.length) % values.length;
      onChange(values[next]!);
      refs.current[next]?.focus();
    },
  });
};
