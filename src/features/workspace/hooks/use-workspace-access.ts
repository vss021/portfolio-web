import { useSession } from "@/features/auth";

/**
 * Mirrors the API's tenant policy: provisioning and active workspaces can be
 * edited; suspended and offboarding ones are read-only (the API refuses writes).
 */
export const useWorkspaceAccess = () => {
  const { tenant } = useSession();
  const status = tenant?.status;
  const writable = status === "active" || status === "provisioning";
  return {
    status,
    writable,
    reason: writable
      ? undefined
      : `Editing is paused while your workspace is ${status ?? "unavailable"}. Contact the platform team to change this.`,
  };
};
