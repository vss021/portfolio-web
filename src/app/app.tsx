import "react-toastify/dist/ReactToastify.css";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";

import { baseApi } from "@/shared/api/base-api";
import { setSessionExpiredHandler } from "@/shared/api/session-expiry";
import { ThemeProvider } from "@/shared/components/theme-provider";
import { useTheme } from "@/shared/hooks/use-theme";

import { router } from "./router";
import { store } from "./store";

const SESSION_TOAST_ID = "session-expired";

/**
 * A 401 from any dashboard request means the session ended (expired, signed
 * out elsewhere, password changed). Clear every cached response so nothing
 * from the old session lingers, then send the user to sign in and bring them
 * back to where they were afterwards.
 */
const useSessionExpiryRedirect = () => {
  useEffect(() => {
    setSessionExpiredHandler(() => {
      const { pathname, search } = router.state.location;
      if (!pathname.startsWith("/dashboard")) return;
      store.dispatch(baseApi.util.resetApiState());
      void router.navigate("/login", { replace: true, state: { from: pathname + search } });
      toast.info("Your session ended. Sign in again.", { toastId: SESSION_TOAST_ID });
    });
    return () => setSessionExpiredHandler(null);
  }, []);
};

/** Toasts follow the applied theme instead of always being dark. */
const ThemedToasts = () => {
  const { resolvedTheme } = useTheme();
  return <ToastContainer position="bottom-right" theme={resolvedTheme} />;
};

const Shell = () => {
  useSessionExpiryRedirect();
  return (
    <>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
      <ThemedToasts />
    </>
  );
};

/** Composition root: providers + router. */
export const App = () => (
  <Provider store={store}>
    <ThemeProvider defaultTheme="system">
      <Shell />
    </ThemeProvider>
  </Provider>
);
