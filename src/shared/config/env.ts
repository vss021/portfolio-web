import { z } from "zod";

/**
 * Build-time configuration, validated once at startup so a misconfigured
 * deployment fails loudly instead of rendering an empty site.
 */
const schema = z.object({
  /** Absolute URL (production) or a same-origin path like "/api/v1" (dev proxy). */
  VITE_API_URL: z
    .union([z.url(), z.string().regex(/^\/[\w/-]*$/, "Use an absolute URL or a path like /api/v1")])
    .transform((url) => url.replace(/\/$/, "")),
  VITE_PUBLIC_PORTFOLIO_KEY: z
    .string()
    .regex(/^pk_[a-f0-9]{16}_[a-f0-9]{48}$/, "Expected a publishable key (pk_…)")
    .optional(),
});

const parsed = schema.safeParse(import.meta.env);

if (!parsed.success) {
  console.error("Invalid frontend environment:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment configuration. Check frontend/.env against .env.example.");
}

export const env = {
  apiUrl: parsed.data.VITE_API_URL,
  portfolioKey: parsed.data.VITE_PUBLIC_PORTFOLIO_KEY,
} as const;
