/**
 * Standardized configuration for API services
 */

export function getApiBaseUrl(): string {
  const env = import.meta.env;
  const production = env.VITE_ENVIRONMENT
    ? env.VITE_ENVIRONMENT === "prod"
    : env.PROD;
  const defaultUrl = production
    ? env.VITE_PROD_API_URL || "https://portfolio-new-0m64.onrender.com"
    : env.VITE_DEV_API_URL || "http://localhost:3500";
  return (env.VITE_API_BASE_URL || defaultUrl).replace(/\/+$/, "");
}

// Returns the base URL for coding platforms API
export function getCodingPlatformsApiUrl(): string {
  const envUrl = import.meta.env.VITE_CODING_API_BASE_URL as string | undefined;
  return envUrl ? envUrl.replace(/\/+$/, "") : `${getApiBaseUrl()}/api`;
}
