import { baseApi, unwrap } from "@/shared/api/base-api";
import type { ApiSuccess } from "@/shared/types/api";

export interface BookingInput {
  name: string;
  email: string;
  phone?: string;
  portfolioName: string;
  profession?: string;
  message?: string;
  preferredDemoAt?: string;
  timezone?: string;
  consent: true;
  /** Honeypot: always empty for humans. */
  website?: string;
}

export interface InvitationView {
  name: string;
  email: string;
  portfolioName: string;
  expiresAt: string;
}

export interface AcceptedInvitation {
  email: string;
  workspaceName: string;
  /** Whether the sign-in email (temporary password + login link) went out. */
  emailed: boolean;
}

/** /public/demo-requests and /public/invitations are key-less and cookie-less (CORS: any origin). */
export const bookingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    submitBooking: build.mutation<ApiSuccess<undefined>, BookingInput>({
      query: (body) => ({ url: "/public/demo-requests", method: "POST", body, credentials: "omit" }),
    }),
    invitation: build.query<InvitationView, string>({
      query: (token) => ({ url: `/public/invitations/${token}`, credentials: "omit" }),
      transformResponse: unwrap<InvitationView>,
    }),
    acceptInvitation: build.mutation<AcceptedInvitation, string>({
      query: (token) => ({ url: `/public/invitations/${token}/accept`, method: "POST", credentials: "omit" }),
      transformResponse: unwrap<AcceptedInvitation>,
    }),
  }),
});

export const { useSubmitBookingMutation, useInvitationQuery, useAcceptInvitationMutation } = bookingApi;
