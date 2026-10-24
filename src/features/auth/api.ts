import { baseApi, unwrap } from "@/shared/api/base-api";
import type { PanelPreferences } from "@/shared/config/panel-preferences";
import type { Permission, Role } from "@/shared/config/permissions";
import type { ApiSuccess } from "@/shared/types/api";

export interface SessionUser {
  _id: string;
  fullName: string;
  email: string;
  role: Role;
  tenantId: string | null;
  lastLoginAt: string | null;
  phone: string | null;
  jobTitle: string | null;
  bio: string | null;
  /** IANA zone used to display dashboard dates. */
  timezone: string | null;
  createdAt: string | null;
  preferences: PanelPreferences;
}

export type TenantStatus = "provisioning" | "active" | "suspended" | "offboarding" | "archived";

export interface SessionTenant {
  _id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  publicAccessEnabled: boolean;
  onboardingStatus: string;
}

export interface Session {
  user: SessionUser;
  permissions: Permission[];
  tenant: SessionTenant | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    me: build.query<Session, void>({
      query: () => "/auth/me",
      transformResponse: unwrap<Session>,
      providesTags: ["Session"],
    }),
    login: build.mutation<SessionUser, LoginInput>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      transformResponse: unwrap<SessionUser>,
      invalidatesTags: ["Session"],
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      // Drop every cached query: nothing from the previous session may leak into the next.
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await queryFulfilled.catch(() => undefined);
        dispatch(baseApi.util.resetApiState());
      },
    }),
    changePassword: build.mutation<ApiSuccess<undefined>, ChangePasswordInput>({
      query: (body) => ({ url: "/auth/password", method: "PUT", body }),
    }),
    forgotPassword: build.mutation<ApiSuccess<undefined>, { email: string }>({
      query: (body) => ({ url: "/auth/password/forgot", method: "POST", body }),
    }),
    resetPassword: build.mutation<SessionUser, { token: string; password: string; confirmPassword: string }>({
      query: ({ token, ...body }) => ({ url: `/auth/password/reset/${token}`, method: "POST", body }),
      transformResponse: unwrap<SessionUser>,
      invalidatesTags: ["Session"],
    }),
  }),
});

export const {
  useMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
