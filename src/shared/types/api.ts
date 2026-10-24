/** Shapes shared with the backend's response envelopes (see backend/docs/api-reference.md). */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiSuccess<T> {
  success: true;
  message?: string;
  data: T;
  meta?: PaginationMeta;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface ApiErrorBody {
  success: false;
  code: string;
  message: string;
  errors?: { field: string; message: string }[];
  requestId?: string;
}

export interface ListParams {
  page?: number;
  limit?: number;
  sort?: string;
  q?: string;
}

export interface MediaFile {
  public_id?: string;
  url: string;
}

export type ContentStatus = "draft" | "published";
