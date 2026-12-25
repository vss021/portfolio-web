import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

const SEARCH_DELAY_MS = 300;

interface ListParamsOptions<S extends string> {
  /** Server-allowlisted sort keys, with or without a leading "-". The first is the default. */
  sorts: readonly S[];
}

type Changes = Record<string, string | undefined>;

/**
 * Search text, page and sort for a paginated list, kept in the URL so a
 * reload, the back button or a shared link restores the same view. Invalid
 * values (hand-edited URLs) fall back to defaults instead of causing a 400.
 * Changing search or sort resets to page 1.
 *
 * Filters replace the history entry; a details panel (`openPanel`) adds one,
 * so Back closes the panel instead of leaving the page.
 */
export const useListParams = <S extends string>({ sorts }: ListParamsOptions<S>) => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const q = params.get("q") ?? "";
  const pageParam = Number(params.get("page"));
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const sortParam = params.get("sort") as S | null;
  const sort: S = sortParam && sorts.includes(sortParam) ? sortParam : sorts[0]!;

  // Timers and awaited handlers can run after a later render, so they read the current URL from here.
  const latest = useRef({ params, setParams, state: location.state as unknown });
  useLayoutEffect(() => {
    latest.current = { params, setParams, state: location.state };
  });

  const write = useCallback((changes: Changes, options: { replace: boolean; state: unknown }) => {
    const next = new URLSearchParams(latest.current.params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    latest.current.setParams(next, { ...options, preventScrollReset: true });
  }, []);

  const update = useCallback(
    (changes: Changes) => write(changes, { replace: true, state: latest.current.state }),
    [write],
  );

  // The input updates instantly; the URL (and the query) follows after a pause.
  const [search, setText] = useState(q);
  const written = useRef(q);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const setSearch = useCallback(
    (text: string) => {
      setText(text);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        if (text === (latest.current.params.get("q") ?? "")) return;
        written.current = text;
        update({ q: text || undefined, page: undefined });
      }, SEARCH_DELAY_MS);
    },
    [update],
  );

  // The search changed elsewhere (Back, a nav link, "Clear filters"): show that, and drop pending typing.
  useEffect(() => {
    if (q === written.current) return;
    written.current = q;
    window.clearTimeout(timer.current);
    setText(q);
  }, [q]);

  const openPanel = useCallback(
    (key: string, id: string) => write({ [key]: id }, { replace: false, state: { panel: true } }),
    [write],
  );

  const closePanel = useCallback(
    (key: string) => {
      // Opened from this list: go back, so no closed-panel entry is left in the history.
      // Opened from a link or a reloaded tab without that entry: just drop the param.
      if ((latest.current.state as { panel?: boolean } | null)?.panel) navigate(-1);
      else update({ [key]: undefined });
    },
    [navigate, update],
  );

  return useMemo(
    () => ({
      /** Live input value. */
      search,
      setSearch,
      /** Search text in the URL: the value to send to the API. */
      q,
      page,
      setPage: (p: number) => update({ page: p > 1 ? String(p) : undefined }),
      sort,
      setSort: (s: S) => update({ sort: s === sorts[0] ? undefined : s, page: undefined }),
      /** Set other owned params; any change resets to page 1. */
      setFilter: (changes: Changes) => update({ ...changes, page: undefined }),
      params,
      update,
      /** Open and close a details panel whose record id lives in the `key` param. */
      openPanel,
      closePanel,
    }),
    [search, setSearch, q, page, sort, sorts, update, params, openPanel, closePanel],
  );
};
