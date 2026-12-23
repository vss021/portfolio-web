import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { useDebounce } from "./use-debounce";

interface ListParamsOptions<S extends string> {
  /** Server-allowlisted sort keys, with or without a leading "-". The first is the default. */
  sorts: readonly S[];
  /** Search-param names this list owns besides q/page/sort (e.g. "status"), validated by the caller. */
  prefix?: string;
}

/**
 * Search text, page and sort for a paginated list, kept in the URL so a
 * reload, the back button or a shared link restores the same view. Invalid
 * values (hand-edited URLs) fall back to defaults instead of causing a 400.
 * Changing search or sort resets to page 1.
 */
export const useListParams = <S extends string>({ sorts }: ListParamsOptions<S>) => {
  const [params, setParams] = useSearchParams();

  const urlQ = params.get("q") ?? "";
  const pageParam = Number(params.get("page"));
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const sortParam = params.get("sort") as S | null;
  const sort: S = sortParam && sorts.includes(sortParam) ? sortParam : sorts[0]!;

  // The input updates instantly; the URL (and the query) follows after a pause.
  const [search, setSearch] = useState(urlQ);
  const q = useDebounce(search);

  const update = useCallback(
    (changes: Record<string, string | undefined>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(changes)) {
            if (v) next.set(k, v);
            else next.delete(k);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  useEffect(() => {
    if (q !== urlQ) update({ q: q || undefined, page: undefined });
    // urlQ is intentionally not a dependency: only the debounced input drives this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, update]);

  return useMemo(
    () => ({
      /** Live input value. */
      search,
      setSearch,
      /** Debounced value to send to the API. */
      q,
      page,
      setPage: (p: number) => update({ page: p > 1 ? String(p) : undefined }),
      sort,
      setSort: (s: S) => update({ sort: s === sorts[0] ? undefined : s, page: undefined }),
      /** Set other owned params; any change resets to page 1. */
      setFilter: (changes: Record<string, string | undefined>) => update({ ...changes, page: undefined }),
      params,
      update,
    }),
    [search, q, page, sort, sorts, update, params],
  );
};
