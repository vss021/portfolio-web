/**
 * Bridge between the API layer and the router: the base query reports an
 * expired session here, and the app (which owns navigation and toasts)
 * decides what to do. Keeps shared/api free of router imports.
 */
type SessionExpiredHandler = () => void;

let handler: SessionExpiredHandler | null = null;
let pending = false;

export const setSessionExpiredHandler = (next: SessionExpiredHandler | null): void => {
  handler = next;
};

/** Called for every 401 from a session endpoint; collapses bursts (parallel queries) into one call. */
export const reportSessionExpired = (): void => {
  if (pending || !handler) return;
  pending = true;
  const run = handler;
  queueMicrotask(() => {
    pending = false;
    run();
  });
};
