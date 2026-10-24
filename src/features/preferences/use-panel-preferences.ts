import { useCallback } from "react";
import { toast } from "react-toastify";

import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/shared/api/errors";
import { DEFAULT_PREFERENCES, type PanelPreferences } from "@/shared/config/panel-preferences";

import { useUpdatePreferencesMutation } from "./api";

/** The signed-in user's saved panel preferences and a setter that persists them. */
export const usePanelPreferences = () => {
  const { user } = useSession();
  const [update, { isLoading: saving }] = useUpdatePreferencesMutation();

  const save = useCallback(
    async (changes: Partial<PanelPreferences>): Promise<boolean> => {
      try {
        await update(changes).unwrap();
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err));
        return false;
      }
    },
    [update],
  );

  return { preferences: user?.preferences ?? DEFAULT_PREFERENCES, timeZone: user?.timezone, save, saving };
};
