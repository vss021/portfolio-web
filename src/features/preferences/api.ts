import { authApi } from "@/features/auth";
import { baseApi, unwrap } from "@/shared/api/base-api";
import type { PanelPreferences } from "@/shared/config/panel-preferences";

/**
 * `/account/preferences`. The session (`/auth/me`) carries the same data, so
 * writes patch that cache: updates optimistically (the panel restyles
 * instantly, rolled back on failure), resets from the response.
 */
export const preferencesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    updatePreferences: build.mutation<PanelPreferences, Partial<PanelPreferences>>({
      query: (body) => ({ url: "/account/preferences", method: "PATCH", body }),
      transformResponse: unwrap<PanelPreferences>,
      async onQueryStarted(changes, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          authApi.util.updateQueryData("me", undefined, (session) => {
            Object.assign(session.user.preferences, changes);
          }),
        );
        await queryFulfilled.catch(() => patch.undo());
      },
    }),
    resetPreferences: build.mutation<PanelPreferences, void>({
      query: () => ({ url: "/account/preferences", method: "DELETE" }),
      transformResponse: unwrap<PanelPreferences>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => undefined);
        if (!result) return;
        const preferences = result.data;
        dispatch(
          authApi.util.updateQueryData("me", undefined, (session) => {
            session.user.preferences = preferences;
          }),
        );
      },
    }),
  }),
});

export const { useUpdatePreferencesMutation, useResetPreferencesMutation } = preferencesApi;
