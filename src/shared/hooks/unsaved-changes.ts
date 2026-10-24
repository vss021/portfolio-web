import { useSyncExternalStore } from "react";

/**
 * App-wide registry of forms with unsaved edits. Every edit-mode form reports
 * here, and one <UnsavedChangesGuard/> (React Router allows a single blocker)
 * warns before navigation or closing the tab.
 */
const dirty = new Set<string>();
const listeners = new Set<() => void>();

export const unsavedChanges = {
  set: (id: string, isDirty: boolean): void => {
    if (isDirty === dirty.has(id)) return;
    if (isDirty) dirty.add(id);
    else dirty.delete(id);
    listeners.forEach((listener) => listener());
  },
  /** Read live (not from a render snapshot), e.g. inside a navigation blocker. */
  any: (): boolean => dirty.size > 0,
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export const useHasUnsavedChanges = (): boolean =>
  useSyncExternalStore(unsavedChanges.subscribe, unsavedChanges.any, () => false);
