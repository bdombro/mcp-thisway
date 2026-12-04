import { z } from "zod";

/** Default path for direct OAuth callbacks. */
export const DEFAULT_OAUTH_CALLBACK_PATH = "/v1/oauth/callback";

const reservedPaths = [
  "/api",
  "/v1",
  "/auth",
  "/health",
  "/login",
  "/setup",
  "/overview",
  "/activity",
  "/api-keys",
  "/connectors",
  "/sources",
  "/skills",
  "/memory",
  "/settings",
  "/cli",
  "/assets",
  "/logos",
  "/favicon.svg",
  "/apple-touch-icon.png",
];

/** Optional local callback path, excluding protected routes and ambiguous paths. */
export const callbackPathSchema = z
  .string()
  .optional()
  .refine((value) => {
    if (!value) return true;
    if (!value.startsWith("/") || value.startsWith("//") || /[\\?#]/.test(value)) return false;

    let decoded = value;
    try {
      // Inspect each encoding layer so encoded separators and traversal cannot bypass routing.
      while (/%[0-9a-f]{2}/i.test(decoded)) {
        if (/%(?:2f|5c)/i.test(decoded)) return false;
        decoded = decodeURIComponent(decoded);
      }
      if (decoded.includes("\\") || decoded.startsWith("//")) return false;
      if (decoded.split("/").some((segment) => segment === "." || segment === "..")) return false;
      if (new URL(value, "http://localhost").pathname !== value) return false;
    } catch {
      return false;
    }

    if (value === DEFAULT_OAUTH_CALLBACK_PATH) return true;
    if (decoded === "/") return false;
    return !reservedPaths.some((path) => decoded === path || decoded.startsWith(`${path}/`));
  }, "Enter a local callback path that does not collide with a protected route");

/** Return the configured callback path or the default for an omitted or empty value. */
export function effectiveCallbackPath(value?: string): string {
  return value || DEFAULT_OAUTH_CALLBACK_PATH;
}

/** Format a validated callback path against the public origin. */
export function callbackUrl(origin: string, value?: string): string {
  return new URL(effectiveCallbackPath(value), origin).href;
}
