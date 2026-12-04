import { DEFAULT_OAUTH_CALLBACK_PATH } from "@toolway/shared";

export const OAUTH_CALLBACK_PATH = DEFAULT_OAUTH_CALLBACK_PATH;

export const OAUTH_CLIENT_NAME = "toolway";

export const OAUTH_DONE_PATH = "/connectors";

/** Google rejects the resource parameter on authorization requests. */
export const AUTHORIZATION_HOSTS_WITHOUT_RESOURCE = new Set(["accounts.google.com"]);

/** Google rejects the resource parameter on token requests. */
export const TOKEN_URLS_WITHOUT_RESOURCE = new Set(["https://oauth2.googleapis.com/token"]);

/** Google requires offline access and consent to issue refresh tokens. */
export const AUTHORIZATION_PARAMS_BY_HOST: Record<string, Record<string, string>> = {
  "accounts.google.com": { access_type: "offline", prompt: "consent" },
};
