import { env } from "@/config/env";
import { googleTransport } from "@/modules/google/utils/google-fetch";
import { guardedFetch } from "@/modules/sources/utils/guarded-fetch";

export const GOOGLE_CODE = "google-code";
export const GOOGLE_ACCESS = "google-access";
export const GOOGLE_REFRESH = "google-refresh";
export const GOOGLE_CLIENT_ID = "test.apps.googleusercontent.com";

export interface RecordedRequest {
  /** Request method. */
  method: string;
  /** Original Google host. */
  host: string;
  /** Original request path. */
  path: string;
  /** Request query parameters. */
  query: URLSearchParams;
  /** Authorization header, if present. */
  authorization: string | null;
  /** Content type header, if present. */
  contentType: string | null;
  /** Request body. */
  body: string;
}

export type FakeReply = {
  /** HTTP status, defaulting to success. */
  status?: number;
  /** JSON response body. */
  body?: unknown;
  /** Text response body. */
  text?: string;
  /** Binary response body. */
  bytes?: Uint8Array;
  /** Response headers. */
  headers?: Record<string, string>;
};

export interface FakeGoogle {
  /** Local fake server origin. */
  base: string;
  /** Recorded API requests. */
  requests: RecordedRequest[];
  /** Recorded token request forms. */
  tokenForms: Record<string, string>[];
  /** Scopes returned in successful token responses. */
  grantedScope: string;
  /** Optional token response override. */
  tokenReply: ((form: Record<string, string>) => FakeReply) | null;
  /** API response handlers keyed by method, host and path. */
  routes: Map<string, (request: RecordedRequest) => FakeReply>;
  /** Hosts returning server errors. */
  failingHosts: Set<string>;
  /** Returns the latest recorded request, optionally for a host. */
  last: (host?: string) => RecordedRequest;
  /** Installs the transport and returns a restoration function. */
  install: () => () => void;
  /** Stops the fake server. */
  stop: () => void;
}

const reply = ({ status = 200, body = {}, text, bytes, headers }: FakeReply) => {
  if (bytes) return new Response(bytes, { status, headers });
  return text === undefined ? Response.json(body, { status, headers }) : new Response(text, { status, headers });
};

export const startFakeGoogle = (): FakeGoogle => {
  const fake = {
    requests: [],
    tokenForms: [],
    grantedScope: "",
    tokenReply: null,
    routes: new Map(),
    failingHosts: new Set(),
  } as unknown as FakeGoogle;

  const tokenEndpoint = (form: Record<string, string>): FakeReply => {
    fake.tokenForms.push(form);
    if (fake.tokenReply) return fake.tokenReply(form);
    const granted =
      (form.grant_type === "authorization_code" && form.code === GOOGLE_CODE) ||
      (form.grant_type === "refresh_token" && form.refresh_token === GOOGLE_REFRESH);
    if (!granted) return { status: 400, body: { error: "invalid_grant", error_description: "Bad Request" } };
    return {
      body: {
        access_token: GOOGLE_ACCESS,
        token_type: "Bearer",
        expires_in: 3600,
        scope: fake.grantedScope,
        ...(form.grant_type === "authorization_code" ? { refresh_token: GOOGLE_REFRESH } : {}),
      },
    };
  };

  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const url = new URL(request.url);
      if (url.pathname === "/oauth2.googleapis.com/token") {
        return reply(tokenEndpoint(Object.fromEntries(new URLSearchParams(await request.text()))));
      }
      const [, host = "", ...rest] = url.pathname.split("/");
      const path = `/${rest.join("/")}`;
      if (fake.failingHosts.has(host)) return new Response("down", { status: 500 });
      const recorded: RecordedRequest = {
        method: request.method,
        host,
        path,
        query: url.searchParams,
        authorization: request.headers.get("authorization"),
        contentType: request.headers.get("content-type"),
        body: await request.text(),
      };
      fake.requests.push(recorded);
      const handler = fake.routes.get(`${request.method} ${host}${path}`);
      return reply(handler ? handler(recorded) : {});
    },
  });

  fake.base = `http://127.0.0.1:${server.port}`;
  fake.last = (host?: string) => {
    const matching = fake.requests.filter((request) => !host || request.host === host);
    const found = matching.at(-1);
    if (!found) throw new Error(`no request to ${host ?? "google"}`);
    return found;
  };
  fake.install = () => {
    const previousFetch = googleTransport.fetch;
    const previousClientId = env.TOOLWAY_GOOGLE_CLIENT_ID;
    const previousPrivate = env.TOOLWAY_ALLOW_PRIVATE_URLS;
    env.TOOLWAY_GOOGLE_CLIENT_ID = GOOGLE_CLIENT_ID;
    env.TOOLWAY_ALLOW_PRIVATE_URLS = true;
    googleTransport.fetch = (input, init) => {
      const url = new URL(input);
      return guardedFetch(`${fake.base}/${url.host}${url.pathname}${url.search}`, init);
    };
    return () => {
      googleTransport.fetch = previousFetch;
      env.TOOLWAY_GOOGLE_CLIENT_ID = previousClientId;
      env.TOOLWAY_ALLOW_PRIVATE_URLS = previousPrivate;
    };
  };
  fake.stop = () => server.stop(true);
  return fake;
};
