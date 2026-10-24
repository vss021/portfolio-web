import { baseApi } from "@/shared/api/base-api";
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

/** POST /public/demo-requests is key-less and cookie-less (CORS: any origin). */
export const bookingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    submitBooking: build.mutation<ApiSuccess<undefined>, BookingInput>({
      query: (body) => ({ url: "/public/demo-requests", method: "POST", body, credentials: "omit" }),
    }),
  }),
});

export const { useSubmitBookingMutation } = bookingApi;
