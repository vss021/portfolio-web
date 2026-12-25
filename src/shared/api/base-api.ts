import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

import { env } from "@/shared/config/env";
import type { ApiSuccess, Paginated } from "@/shared/types/api";

import { reportSessionExpired } from "./session-expiry";

const sessionQuery = fetchBaseQuery({ baseUrl: env.apiUrl, credentials: "include" });

/**
 * A 401 on these is an answer, not an expired session: wrong credentials,
 * the session probe that RequireAuth already handles, or flows that run
 * without a session.
 */
const SESSION_AGNOSTIC = /^\/auth\/(login|logout|me|password\/(forgot|reset))(\/|$|\?)/;

/**
 * Session base query: when a signed-in request comes back 401 (cookie
 * expired, session revoked, password changed elsewhere), hand over to the
 * app's session-expired handler instead of leaving each page to render
 * "Authentication required".
 */
const sessionBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await sessionQuery(args, api, extraOptions);
  if (result.error?.status === 401) {
    const url = typeof args === "string" ? args : args.url;
    if (!SESSION_AGNOSTIC.test(url)) reportSessionExpired();
  }
  return result;
};

/**
 * Session API (dashboard): cookies included, strict-CORS backend families
 * (/auth, /client, /admin). Features add endpoints with `injectEndpoints`.
 */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: sessionBaseQuery,
  // Recover queries that failed while offline. (Focus refetch is left off: it would
  // refetch every open list each time the tab regains focus.)
  refetchOnReconnect: true,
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
    "AuditEvent",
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
  // Kept for the visit: going Back shows the page at once, at its full height, so the scroll position holds.
  keepUnusedDataFor: 60 * 60,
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
