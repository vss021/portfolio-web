import { authApi, type SessionUser } from "@/features/auth";
import { baseApi, unwrap } from "@/shared/api/base-api";

export interface ProfileInput {
  fullName: string;
  phone: string;
  jobTitle: string;
  bio: string;
  timezone: string;
}

export interface EmailInput {
  fullName: string;
  email: string;
  currentPassword: string;
}

/** `/account/profile`: the signed-in user's own details. The session cache is patched from the response. */
export const settingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    updateProfile: build.mutation<SessionUser, Partial<ProfileInput> | EmailInput>({
      query: (body) => ({ url: "/account/profile", method: "PATCH", body }),
      transformResponse: unwrap<SessionUser>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => undefined); // errors are shown by the form
        if (!result) return;
        const user = result.data;
        dispatch(
          authApi.util.updateQueryData("me", undefined, (session) => {
            session.user = user;
          }),
        );
      },
    }),
    /** Ends every session of this user, including this one (the cookie is cleared too). */
    logoutAll: build.mutation<{ revoked: number }, void>({
      query: () => ({ url: "/auth/logout-all", method: "POST" }),
      transformResponse: unwrap<{ revoked: number }>,
      // Like logout: nothing from this session may stay cached once it has ended.
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => undefined);
        if (result) dispatch(baseApi.util.resetApiState());
      },
    }),
  }),
});

export const { useUpdateProfileMutation, useLogoutAllMutation } = settingsApi;
