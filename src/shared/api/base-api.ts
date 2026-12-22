import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import { env } from "@/shared/config/env";
import type { ApiSuccess, Paginated } from "@/shared/types/api";

/**
 * Session API (dashboard): cookies included, strict-CORS backend families
 * (/auth, /client, /admin). Features add endpoints with `injectEndpoints`.
 */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: env.apiUrl, credentials: "include" }),
  tagTypes: [
    "Session",
    "Profile",
    "Tenant",
    "Project",
    "Skill",
    "Timeline",
    "SoftwareApplication",
    "CodingPlatform",
    "Message",
    "Lead",
    "LeadBoard",
    "PlatformTenant",
    "PlatformDashboard",
  ],
  endpoints: () => ({}),
});

/**
 * Public API (portfolio site): NO credentials. The public backend family
 * does not accept cookies, and a credentialed request would be rejected by
 * CORS. The tenant is identified by the publishable key header instead.
 */
export const publicApi = createApi({
  reducerPath: "publicApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${env.apiUrl}/public`,
    credentials: "omit",
    prepareHeaders: (headers) => {
      if (env.portfolioKey) headers.set("X-Portfolio-Key", env.portfolioKey);
      return headers;
    },
  }),
  endpoints: () => ({}),
});

/** Unwraps `{ success, data }` → `data`. */
export const unwrap = <T>(response: ApiSuccess<T>): T => response.data;

/** Unwraps a paginated list → `{ items, meta }`. */
export const unwrapPage = <T>(response: ApiSuccess<T[]>): Paginated<T> => ({
  items: response.data,
  meta: response.meta ?? {
    page: 1,
    limit: response.data.length,
    total: response.data.length,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  },
});

/** Removes undefined/empty values so they are not sent as query params. */
export const cleanParams = <T extends object>(params: T): Partial<T> =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== "")) as Partial<T>;
