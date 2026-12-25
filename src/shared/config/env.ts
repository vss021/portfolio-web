/**
 * Build-time configuration, validated once at startup so a misconfigured
 * deployment fails loudly instead of rendering an empty site. Checked by hand
 * rather than with zod: this file is in the public site's first bundle.
 */
const raw = import.meta.env as Record<string, unknown>;

const isApiUrl = (value: unknown): value is string =>
  typeof value === "string" && (/^\/[\w/-]*$/.test(value) || URL.canParse(value));

const isPortfolioKey = (value: unknown): value is string | undefined =>
  value === undefined || (typeof value === "string" && /^pk_[a-f0-9]{16}_[a-f0-9]{48}$/.test(value));

const readEnv = () => {
  /** Absolute URL (production) or a same-origin path like "/api/v1" (dev proxy). */
  const { VITE_API_URL: apiUrl, VITE_PUBLIC_PORTFOLIO_KEY: portfolioKey } = raw;
  const problems: string[] = [];
  if (!isApiUrl(apiUrl)) problems.push("VITE_API_URL: use an absolute URL or a path like /api/v1");
  if (!isPortfolioKey(portfolioKey)) {
    problems.push("VITE_PUBLIC_PORTFOLIO_KEY: expected a publishable key (pk_…)");
  }
  if (!isApiUrl(apiUrl) || !isPortfolioKey(portfolioKey)) {
    console.error("Invalid frontend environment:", problems);
    throw new Error("Invalid environment configuration. Check frontend/.env against .env.example.");
  }
  return { apiUrl: apiUrl.replace(/\/$/, ""), portfolioKey };
};

export const env: Readonly<{ apiUrl: string; portfolioKey: string | undefined }> = readEnv();
