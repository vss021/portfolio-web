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

// Refetch on window focus / reconnect.
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
