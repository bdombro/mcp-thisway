import { z } from "zod";
import { callbackPathSchema } from "./oauth-callback";

const RESERVED_SOURCE_NAMES = ["summary", "import", "reconnect"];

const stringMap = z.record(z.string(), z.string()).default({});

export const sourceStatusSchema = z.enum(["idle", "ok", "error", "needs_auth"]);

export const mcpRemoteConfigSchema = z.strictObject({
  kind: z.literal("mcp"),
  url: z.url(),
  headers: stringMap,
  /** Local OAuth callback path; omitted or empty uses the default. */
  callbackPath: callbackPathSchema.optional(),
});

export const stdioConfigSchema = z.strictObject({
  kind: z.literal("stdio"),
  command: z.string().min(1),
  args: z.array(z.string()).default([]),
  env: stringMap,
});

export const openApiConfigSchema = z.strictObject({
  kind: z.literal("openapi"),
  spec: z.string().min(1),
  baseUrl: z.url().nullable().default(null),
  headers: stringMap,
  query: stringMap,
});

export const googleServiceSchema = z.enum(["calendar", "docs", "sheets", "slides", "drive", "gmail", "forms", "meet"]);

export const googleServicesSchema = z.array(googleServiceSchema).min(1, "Choose at least one Google service");

export const googleConfigSchema = z.strictObject({
  kind: z.literal("google"),
  services: googleServicesSchema,
  /** Local OAuth callback path; omitted or empty uses the default. */
  callbackPath: callbackPathSchema.optional(),
});

export const sourceConfigSchema = z.discriminatedUnion("kind", [
  mcpRemoteConfigSchema,
  stdioConfigSchema,
  openApiConfigSchema,
  googleConfigSchema,
]);

export const sourceNameSchema = z
  .string()
  .trim()
  .min(1)
  .transform((name) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, ""),
  )
  .pipe(
    z
      .string()
      .min(1, "Name needs letters or numbers")
      .refine((name) => !RESERVED_SOURCE_NAMES.includes(name), "This name is reserved"),
  );

export const addSourceAccountSchema = z.object({ name: sourceNameSchema });

export const oauthClientSchema = z.object({
  clientId: z.string().trim().min(1).max(500),
  clientSecret: z.string().trim().min(1).max(20_000).optional(),
  scopes: z.array(z.string().trim().min(1).max(500)).max(100).optional(),
});

export const createSourceSchema = z.object({
  name: sourceNameSchema,
  config: sourceConfigSchema,
  oauthClient: oauthClientSchema.optional(),
});

export const updateSourceSchema = z
  .object({
    /** New source name. */
    name: sourceNameSchema.optional(),
    /** Partial config merged into the stored config; the service validates the merged result. */
    config: z.record(z.string(), z.unknown()).optional(),
    /** Turns the source on or off. */
    enabled: z.boolean().optional(),
    /** OAuth client to store; null clears it. */
    oauthClient: oauthClientSchema.nullable().optional(),
  })
  .refine(
    (body) =>
      body.name !== undefined ||
      body.config !== undefined ||
      body.enabled !== undefined ||
      body.oauthClient !== undefined,
    "Send name, config, enabled or oauthClient",
  );

export const importedOAuthSchema = z
  .object({
    clientId: z.string().min(1).max(500),
    clientSecret: z.string().max(20_000).optional(),
    accessToken: z.string().max(20_000).optional(),
    refreshToken: z.string().max(20_000).optional(),
    expiresAt: z.number().int().positive().optional(),
    scope: z.string().max(20_000).optional(),
    tokenType: z.string().max(40).optional(),
  })
  .refine((oauth) => Boolean(oauth.accessToken || oauth.refreshToken), "Send accessToken or refreshToken");

export const importSourceSchema = createSourceSchema
  .omit({ oauthClient: true })
  .extend({ oauth: importedOAuthSchema.optional() });

export const sourceAuthKindSchema = z.enum(["oauth", "header", "none", "unknown"]);

export const detectSourceAuthSchema = z.object({ url: z.url() });

export const listSourcesSchema = z.object({ status: sourceStatusSchema.optional() });

export const callSourceToolSchema = z.object({
  /** Arguments forwarded to the tool; omitted for zero-argument calls. */
  args: z.record(z.string(), z.unknown()).default({}),
});

export const importSourcesSchema = z.union([
  z.object({ sources: z.array(importSourceSchema) }),
  z.object({ config: z.string().min(1) }),
]);
