import { randomUUID } from "node:crypto";
import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import { callbackUrl } from "@toolway/shared";
import { env } from "@/config/env";
import {
  AUTHORIZATION_HOSTS_WITHOUT_RESOURCE,
  AUTHORIZATION_PARAMS_BY_HOST,
  OAUTH_CLIENT_NAME,
  TOKEN_URLS_WITHOUT_RESOURCE,
} from "@/modules/oauth/constants/oauth.constants";
import { createOAuthAttempt, type OAuthAttempt } from "@/modules/oauth/repositories/oauth-attempt.repository";
import { findSource, markConnected, updateOAuth } from "@/modules/sources/repositories/source.repository";
import type { OAuthState, SourceKey } from "@/modules/sources/types/source.types";
import { seal, unseal } from "@/shared/crypto";

const CLEARED_BY_SCOPE = {
  all: { client: undefined, tokens: undefined },
  client: { client: undefined },
  tokens: { tokens: undefined },
} satisfies Record<"all" | "client" | "tokens", Partial<OAuthState>>;

const customClientInformation = (oauth: OAuthState | undefined) =>
  oauth?.customClient && {
    client_id: oauth.customClient.clientId,
    ...(oauth.customClient.clientSecret ? { client_secret: oauth.customClient.clientSecret } : {}),
  };

const withProviderParams = (url: URL, scopes: string[] | undefined) => {
  const rewritten = new URL(url);
  if (scopes?.length) rewritten.searchParams.set("scope", scopes.join(" "));
  for (const [name, value] of Object.entries(AUTHORIZATION_PARAMS_BY_HOST[url.hostname] ?? {})) {
    rewritten.searchParams.set(name, value);
  }
  if (AUTHORIZATION_HOSTS_WITHOUT_RESOURCE.has(url.hostname)) rewritten.searchParams.delete("resource");
  return rewritten;
};

const withoutResource = (init?: RequestInit): RequestInit | undefined => {
  if (!(init?.body instanceof URLSearchParams) && typeof init?.body !== "string") return init;
  const body = new URLSearchParams(init.body);
  body.delete("resource");
  return { ...init, body };
};

/** Sends OAuth requests directly, with token endpoint-specific parameter handling. */
export const createOAuthFetch =
  (_key: SourceKey): ((input: string | URL | Request, init?: RequestInit) => Promise<Response>) =>
  (input, init) => {
    const url = input instanceof Request ? input.url : new URL(input).href;
    return fetch(input, TOKEN_URLS_WITHOUT_RESOURCE.has(url) ? withoutResource(init) : init);
  };

/** Starts direct authorization or exchanges a code using a validated persisted attempt. */
export const createOAuthProvider = (
  key: SourceKey,
  onRedirect?: (url: URL) => void,
  attempt?: OAuthAttempt,
): OAuthClientProvider => {
  const source = () => findSource(key).data;
  const oauth = () => source()?.oauth;
  const save = (patch: Partial<OAuthState>) => {
    const result = updateOAuth(key, patch);
    if (result.error) throw new Error(result.error.message);
  };
  const config = source()?.config;
  const redirectUri =
    attempt?.redirectUri ?? callbackUrl(env.TOOLWAY_URL, config?.kind === "mcp" ? config.callbackPath : undefined);
  const state = attempt?.id ?? randomUUID();
  let savedAttempt = false;

  return {
    redirectUrl: redirectUri,
    clientMetadata: {
      client_name: OAUTH_CLIENT_NAME,
      redirect_uris: [redirectUri],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    state: () => state,
    clientInformation: () => {
      const current = oauth();
      return customClientInformation(current) ?? current?.client;
    },
    saveClientInformation: (client) => {
      if (!oauth()?.customClient) save({ client });
    },
    tokens: () => oauth()?.tokens,
    saveTokens: (tokens) => {
      const previous = oauth()?.tokens?.refresh_token;
      save({ tokens: tokens.refresh_token || !previous ? tokens : { ...tokens, refresh_token: previous } });
      // The callback connects the source only after it consumes the attempt.
      if (!attempt) markConnected(key);
    },
    redirectToAuthorization: (url) => {
      if (!savedAttempt) throw new Error("OAuth attempt must be saved before redirecting");
      onRedirect?.(withProviderParams(url, oauth()?.customClient?.scopes));
    },
    saveCodeVerifier: (verifier) => {
      if (attempt) throw new Error("Cannot replace the verifier for an existing OAuth attempt");
      const result = createOAuthAttempt({
        id: state,
        organizationId: key.organizationId,
        sourceName: key.name,
        sealedVerifier: seal(verifier),
        redirectUri,
        createdAt: new Date().toISOString(),
      });
      if (result.error) throw new Error(result.error.message);
      savedAttempt = true;
    },
    codeVerifier: () => {
      if (!attempt) throw new Error("OAuth attempt is required to exchange a code");
      const result = unseal<string>(attempt.sealedVerifier);
      if (result.error) throw new Error(result.error.message);
      return result.data;
    },
    invalidateCredentials: (scope) => {
      if (scope === "all" || scope === "client" || scope === "tokens") save(CLEARED_BY_SCOPE[scope]);
    },
  };
};
