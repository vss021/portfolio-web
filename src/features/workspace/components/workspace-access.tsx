import { Lock } from "lucide-react";

import { useWorkspaceAccess } from "../hooks/use-workspace-access";

/** Short inline explanation, shown where edit controls are disabled. */
export const ReadOnlyNote = () => {
  const { writable, reason } = useWorkspaceAccess();
  if (writable) return null;
  return (
    <p role="status" className="flex items-start gap-2 text-sm text-muted-foreground">
      <Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      {reason}
    </p>
  );
};
