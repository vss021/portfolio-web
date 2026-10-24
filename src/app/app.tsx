import "react-toastify/dist/ReactToastify.css";

import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import { ThemeProvider } from "@/shared/components/theme-provider";

import { router } from "./router";
import { store } from "./store";

/** Composition root: providers + router. */
export const App = () => (
  <Provider store={store}>
    <ThemeProvider defaultTheme="dark">
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
      <ToastContainer position="bottom-right" theme="dark" />
    </ThemeProvider>
  </Provider>
);
