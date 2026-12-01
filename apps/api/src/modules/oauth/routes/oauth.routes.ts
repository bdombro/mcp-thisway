import { Hono } from "hono";
import { env } from "@/config/env";
import { requireSession } from "@/modules/auth/middlewares/authenticate";
import { CLAUDE_COMPAT_PORT, OAUTH_DONE_PATH } from "@/modules/oauth/constants/oauth.constants";
import { completeLogin } from "@/modules/oauth/services/oauth.service";
import { decodeOAuthState } from "@/modules/oauth/utils/oauth-broker";
import type { SessionEnv } from "@/shared/types/app.types";

const redirectAfterCallback = (requestUrl: string, target: URL) => {
  const path = target.pathname + target.search;
  const compatPort = String(CLAUDE_COMPAT_PORT);
  const crossPort = new URL(requestUrl).port === compatPort && new URL(env.PUBLIC_URL).port !== compatPort;
  return crossPort ? `${env.PUBLIC_URL}${path}` : path;
};

export const oauthRoutes = new Hono<SessionEnv>().get("/callback", requireSession, async (c) => {
  const name = decodeOAuthState(c.req.query("state") ?? "");
  const code = c.req.query("code");
  const target = new URL(`${OAUTH_DONE_PATH}/${encodeURIComponent(name)}`, c.req.url);
  target.searchParams.set("oauth", "done");
  if (!code) {
    target.searchParams.set("oauth_error", c.req.query("error_description") ?? c.req.query("error") ?? "missing code");
    return c.redirect(redirectAfterCallback(c.req.url, target));
  }
  const { error } = await completeLogin({ organizationId: c.var.organizationId, name }, code);
  if (error) target.searchParams.set("oauth_error", error.message);
  return c.redirect(redirectAfterCallback(c.req.url, target));
});
