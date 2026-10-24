import type { SerializedError } from "@reduxjs/toolkit";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

import type { ApiErrorBody } from "@/shared/types/api";

type QueryError = FetchBaseQueryError | SerializedError | undefined;

const isApiErrorBody = (data: unknown): data is ApiErrorBody =>
  typeof data === "object" && data !== null && "message" in data && "code" in data;

/** The backend's error body, when the error came from the API. */
export const apiErrorBody = (error: QueryError): ApiErrorBody | undefined =>
  error && "status" in error && isApiErrorBody(error.data) ? error.data : undefined;

export const errorStatus = (error: QueryError): number | undefined =>
  error && "status" in error && typeof error.status === "number" ? error.status : undefined;

/** Human-readable message for toasts and inline errors. */
export const getErrorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string => {
  const body = apiErrorBody(error as QueryError);
  if (body) return body.message;
  if (error && typeof error === "object" && "status" in error && error.status === "FETCH_ERROR") {
    return "Cannot reach the server. Check your connection.";
  }
  return fallback;
};

/** Field errors keyed by field name (strips the `body.` prefix) for forms. */
export const getFieldErrors = (error: unknown): Record<string, string> =>
  Object.fromEntries(
    (apiErrorBody(error as QueryError)?.errors ?? []).map((e) => [
      e.field.replace(/^(body|query|params)\./, ""),
      e.message,
    ]),
  );
