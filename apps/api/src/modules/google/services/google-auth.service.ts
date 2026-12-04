import { createHash, randomBytes, randomUUID } from "node:crypto";
import { attempt, callbackUrl, fail, type GoogleConfig, type OAuthStartView, ok, type Result } from "@toolway/shared";
import { env } from "@/config/env";
import {
  GOOGLE_API,
  GOOGLE_AUTHORIZATION_URL,
  GOOGLE_REFRESH_MARGIN_MS,
  GOOGLE_SERVICE_LABELS,
  GOOGLE_TOKEN_URL,
} from "@/modules/google/constants/google.constants";
import type { GoogleOAuthState, GoogleTokenResponse } from "@/modules/google/types/google.types";
import { googleFetch } from "@/modules/google/utils/google-fetch";
import { missingScopes, scopesFor, splitScopes } from "@/modules/google/utils/google-scopes";
import { createOAuthAttempt, type OAuthAttempt } from "@/modules/oauth/repositories/oauth-attempt.repository";
import { findSource, updateOAuth, updateStatus } from "@/modules/sources/repositories/source.repository";
import type { OAuthState, SourceKey } from "@/modules/sources/types/source.types";
import { seal, unseal } from "@/shared/crypto";

const refreshing = new Map<string, Promise<Result<string>>>();

/** Returns the instance's configured Google OAuth client ID. */
export const googleClientId = (): string | undefined => env.TOOLWAY_GOOGLE_CLIENT_ID;

/** Credentials for the selected direct Google OAuth client. */
type GoogleClient = {
  /** Google OAuth client ID selected for this source. */
  clientId: string;
  /** Required for a source-level custom client; absent for the instance client. */
  clientSecret?: string;
};

/** Resolves the credentials used for direct Google requests. */
const clientOf = (oauth: OAuthState): Result<GoogleClient> => {
  const clientId = oauth.customClient?.clientId ?? googleClientId();
  if (!clientId) {
    return fail("OAUTH_FAILED", "Configure a Google OAuth client for this source or set TOOLWAY_GOOGLE_CLIENT_ID.");
  }
  if (oauth.customClient && !oauth.customClient.clientSecret) {
    return fail("OAUTH_FAILED", "Add the Google OAuth client secret to this source.");
  }
  const clientSecret = oauth.customClient?.clientSecret;
  return ok({ clientId, ...(clientSecret ? { clientSecret } : {}) });
};

const pkceChallenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

/** Lists configured Google services that still need consent. */
export const missingServicesMessage = (config: GoogleConfig, granted: string[]): string => {
  const pending = config.services.filter((service) => missingScopes([service], granted).length > 0);
  return `Connect Google to enable: ${pending.map((service) => GOOGLE_SERVICE_LABELS[service]).join(", ")}.`;
};

/** Saves the direct Google OAuth attempt before returning the authorization URL. */
export const startGoogleLogin = (key: SourceKey, config: GoogleConfig): Result<OAuthStartView> => {
  const source = findSource(key);
  if (source.error) return source;
  const { oauth } = source.data;
  const firstConnect = !oauth.tokens?.refresh_token;
  const extraScopes = oauth.customClient?.scopes ?? [];
  const scopes = firstConnect
    ? scopesFor(config.services, extraScopes)
    : missingScopes(config.services, oauth.google?.scopes ?? [], extraScopes);
  if (!firstConnect && scopes.length === 0) return ok({ authorizationUrl: null });
  const client = clientOf(oauth);
  if (client.error) return client;
  const id = randomUUID();
  const verifier = randomBytes(32).toString("base64url");
  const redirectUri = callbackUrl(env.TOOLWAY_URL, config.callbackPath);
  const url = new URL(GOOGLE_AUTHORIZATION_URL);
  url.searchParams.set("client_id", client.data.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes.join(" "));
  url.searchParams.set("state", id);
  url.searchParams.set("code_challenge", pkceChallenge(verifier));
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("access_type", "offline");
  if (firstConnect) url.searchParams.set("prompt", "consent select_account");
  else url.searchParams.set("include_granted_scopes", "true");
  const saved = createOAuthAttempt({
    id,
    organizationId: key.organizationId,
    sourceName: key.name,
    sealedVerifier: seal(verifier),
    redirectUri,
    createdAt: new Date().toISOString(),
  });
  return saved.error ? saved : ok({ authorizationUrl: url.toString() });
};

const requestToken = async (oauth: OAuthState, form: Record<string, string>): Promise<Result<GoogleTokenResponse>> => {
  const client = clientOf(oauth);
  if (client.error) return client;
  const { clientId, clientSecret } = client.data;
  const response = await attempt(
    () =>
      googleFetch(GOOGLE_TOKEN_URL, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
        body: new URLSearchParams({
          client_id: clientId,
          ...(clientSecret ? { client_secret: clientSecret } : {}),
          ...form,
        }).toString(),
      }),
    "OAUTH_FAILED",
  );
  if (response.error) return response;
  const payload = (await response.data.json().catch(() => ({}))) as GoogleTokenResponse;
  if (response.data.ok && payload.access_token) return ok(payload);
  const message = payload.error_description ?? payload.error ?? `HTTP ${response.data.status}`;
  return fail("OAUTH_FAILED", `Google rejected the sign-in: ${message}`, { error: payload.error });
};

const mergeTokens = (oauth: OAuthState, response: GoogleTokenResponse, now: number): Partial<OAuthState> => {
  const scopes = [...new Set([...(oauth.google?.scopes ?? []), ...splitScopes(response.scope)])];
  const refreshToken = response.refresh_token ?? oauth.tokens?.refresh_token;
  const google: GoogleOAuthState = {
    ...oauth.google,
    scopes,
    ...(response.expires_in ? { expiresAt: now + response.expires_in * 1000 } : { expiresAt: undefined }),
  };
  return {
    tokens: {
      access_token: response.access_token ?? "",
      token_type: response.token_type ?? "Bearer",
      scope: scopes.join(" "),
      ...(refreshToken ? { refresh_token: refreshToken } : {}),
    },
    google,
  };
};

const fetchProfile = async (accessToken: string) => {
  const response = await googleFetch(GOOGLE_API.userinfo, {
    headers: { authorization: `Bearer ${accessToken}`, accept: "application/json" },
  }).catch(() => null);
  if (!response?.ok) return {};
  const profile = (await response.json().catch(() => ({}))) as { email?: string; name?: string };
  return { email: profile.email, name: profile.name };
};

/** Exchanges a code using its saved attempt; the callback owns consumption and connection. */
export const completeGoogleLogin = async (
  key: SourceKey,
  code: string,
  attempt: OAuthAttempt,
): Promise<Result<null>> => {
  const verifier = unseal<string>(attempt.sealedVerifier);
  if (verifier.error) return verifier;
  const source = findSource(key);
  if (source.error) return source;
  const exchanged = await requestToken(source.data.oauth, {
    grant_type: "authorization_code",
    code,
    code_verifier: verifier.data,
    redirect_uri: attempt.redirectUri,
  });
  if (exchanged.error) return exchanged;
  const merged = mergeTokens(source.data.oauth, exchanged.data, Date.now());
  const profile = await fetchProfile(exchanged.data.access_token ?? "");
  const google = { ...merged.google, ...profile } as GoogleOAuthState;
  const saved = updateOAuth(key, { ...merged, google });
  return saved.error ? saved : ok(null);
};

const refreshAccessToken = async (key: SourceKey, oauth: OAuthState, refreshToken: string): Promise<Result<string>> => {
  const refreshed = await requestToken(oauth, { grant_type: "refresh_token", refresh_token: refreshToken });
  if (refreshed.error) {
    if ((refreshed.error.details as { error?: string } | undefined)?.error !== "invalid_grant") return refreshed;
    updateOAuth(key, { tokens: undefined, google: { ...oauth.google, scopes: [], expiresAt: undefined } });
    const message = "Google revoked access. Connect again.";
    updateStatus(key, { status: "needs_auth", error: message });
    return fail("NEEDS_AUTH", message);
  }
  const saved = updateOAuth(key, mergeTokens(oauth, refreshed.data, Date.now()));
  return saved.error ? saved : ok(refreshed.data.access_token ?? "");
};

export const getGoogleAccessToken = async (key: SourceKey): Promise<Result<string>> => {
  const source = findSource(key);
  if (source.error) return source;
  const { tokens, google } = source.data.oauth;
  if (!tokens?.access_token) return fail("NEEDS_AUTH", "Connect Google to use this connection.");
  if (!google?.expiresAt || google.expiresAt - GOOGLE_REFRESH_MARGIN_MS > Date.now()) return ok(tokens.access_token);
  if (!tokens.refresh_token) return fail("NEEDS_AUTH", "Google access expired. Connect again.");
  const id = `${key.organizationId}/${key.name}`;
  const pending =
    refreshing.get(id) ??
    refreshAccessToken(key, source.data.oauth, tokens.refresh_token).finally(() => refreshing.delete(id));
  refreshing.set(id, pending);
  return pending;
};
