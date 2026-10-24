import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Backend the dev server forwards /api to (see VITE_API_URL=/api/v1 in .env).
  const apiTarget = env.VITE_DEV_API_PROXY ?? "http://localhost:4000";

  return {
    plugins: [react()],
    resolve: {
      alias: { "@": path.resolve(import.meta.dirname, "./src") },
    },
    server: {
      port: 5173,
      strictPort: true,
      // Same-origin API in development: no CORS, and session cookies work
      // whether the app is opened on localhost or 127.0.0.1.
      proxy: { "/api": { target: apiTarget, changeOrigin: true } },
    },
  };
});
