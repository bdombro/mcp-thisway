import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { callbackPathSchema, callbackUrl, DEFAULT_OAUTH_CALLBACK_PATH, effectiveCallbackPath } from "../oauth-callback";
import { sourceConfigSchema } from "../source.schema";

describe("OAuth callback paths", () => {
  test("defaults omitted and empty paths", () => {
    for (const value of [undefined, ""]) {
      expect(callbackPathSchema.safeParse(value).success).toBe(true);
      expect(effectiveCallbackPath(value)).toBe(DEFAULT_OAUTH_CALLBACK_PATH);
      expect(callbackUrl("https://example.com", value)).toBe("https://example.com/v1/oauth/callback");
    }
  });

  test("preserves valid local paths in the redirect URL", () => {
    for (const path of ["/callback", "/oauth2/callback", "/v1/oauth/callback"]) {
      expect(callbackPathSchema.safeParse(path).success).toBe(true);
      expect(callbackUrl("https://example.com/", path)).toBe(`https://example.com${path}`);
    }
  });

  test("rejects ambiguous paths and protected routes", () => {
    for (const path of [
      "oauth2/callback",
      "https://example.com/callback",
      "//evil.example/callback",
      "/callback?next=...",
      "/callback#fragment",
      "/a/../callback",
      "/a/%2e%2e/callback",
      "/%2f%2fevil.example/callback",
      "/%252f%252fevil.example/callback",
      "/v1/sources",
      "/v1/oauth/%63allback",
      "/connectors",
      "/connectors/example",
      "/api/auth",
      "/assets/app.js",
      "/favicon.svg",
    ]) {
      expect(callbackPathSchema.safeParse(path).success).toBe(false);
    }
  });

  test("reports an invalid path on the callbackPath field", () => {
    const result = z.object({ callbackPath: callbackPathSchema }).safeParse({ callbackPath: "/connectors" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(["callbackPath"]);
  });

  test("source config rejects the removed Claude compatibility option", () => {
    const legacyCompatKey = ["claude", "Compat"].join("");
    for (const input of [
      { kind: "mcp", url: "https://mcp.example.com", [legacyCompatKey]: true },
      { kind: "google", services: ["gmail"], [legacyCompatKey]: true },
    ]) {
      const result = sourceConfigSchema.safeParse(input);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(
          result.error.issues.some(
            (issue) => issue.code === "unrecognized_keys" && issue.keys.includes(legacyCompatKey),
          ),
        ).toBe(true);
      }
    }
  });
});
