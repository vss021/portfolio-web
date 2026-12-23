import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";

import { baseApi, publicApi } from "@/shared/api/base-api";

/**
 * Server state lives in RTK Query caches (session + public). There is no
 * hand-written slice: components read data through generated hooks.
 */
export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    [publicApi.reducerPath]: publicApi.reducer,
  },
  middleware: (getDefault) => getDefault().concat(baseApi.middleware, publicApi.middleware),
});

// Enables the focus/reconnect listeners. They only refetch for endpoints that opt in
// with `refetchOnFocus` / `refetchOnReconnect`; baseApi opts in to reconnect only (cheap,
// and it recovers pages that failed while offline). Focus refetch stays off by default.
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
