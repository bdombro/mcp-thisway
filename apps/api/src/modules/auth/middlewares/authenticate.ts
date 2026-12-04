import { type AuthUser, fail, ok, type OrganizationRole, type Result } from "@toolway/shared";
import type { Context, Next } from "hono";
import { createMiddleware } from "hono/factory";
import { env } from "@/config/env";
import { recordAuditEvent } from "@/modules/api-keys/repositories/audit.repository";
import { MCP_PATH } from "@/modules/auth/constants/auth.constants";
import { findMembershipRole } from "@/modules/auth/repositories/membership.repository";
import { findUser } from "@/modules/auth/repositories/user.repository";
import { activeOrganizationOf, hasBearer, principalFromApiKey, sessionOf } from "@/modules/auth/services/auth.service";
import { consumeRateLimit } from "@/modules/auth/services/rate-limit.service";
import type { Principal } from "@/modules/auth/types/auth.types";
import { respondError } from "@/shared/http";
import type { AccountEnv, AppEnv, SessionEnv } from "@/shared/types/app.types";
import { clientIp } from "@/shared/utils/client-ip";

/** Verified key with its bound user and role, loaded fresh on every request. */
interface KeyAccess {
  /** Verified key principal. */
  principal: Principal;
  /** User bound to a CLI key; null for agent keys. */
  user: AuthUser | null;
  /** Bound user's current role in the key's organization; null for agent keys. */
  role: OrganizationRole | null;
}

/** Null when the bearer is not a valid key. */
const resolveKey = async (c: Context): Promise<Result<KeyAccess> | null> => {
  const principal = await principalFromApiKey(c.req.raw.headers);
  if (!principal) return null;
  const limit = consumeRateLimit(principal.apiKeyId ?? principal.organizationId, env.TOOLWAY_RATE_LIMIT_PER_MINUTE);
  if (!limit.allowed) {
    c.header("retry-after", String(limit.retryAfter));
    return fail("RATE_LIMITED");
  }
  if (principal.authMethod !== "user_key" || !principal.userId) return ok({ principal, user: null, role: null });
  const role = findMembershipRole(principal.userId, principal.organizationId);
  if (role.error) return role;
  const user = findUser(principal.userId);
  if (!user || !role.data) return fail("FORBIDDEN");
  return ok({ principal, user, role: role.data });
};

const nextAudited = async (c: Context, principal: Principal, next: Next) => {
  await next();
  if (c.req.path.startsWith(MCP_PATH)) return;
  recordAuditEvent({
    organizationId: principal.organizationId,
    apiKeyId: principal.apiKeyId,
    method: c.req.method,
    path: c.req.path,
    status: c.res.status,
    ip: clientIp(c.req.raw.headers),
  });
};

export const requireAccount = createMiddleware<AccountEnv>(async (c, next) => {
  if (hasBearer(c.req.raw.headers)) {
    const key = await resolveKey(c);
    if (!key) return respondError(c, "SESSION_REQUIRED");
    if (key.error) return respondError(c, key.error.code);
    const { principal, user } = key.data;
    if (!user) return respondError(c, "SESSION_REQUIRED");
    c.set("user", user);
    c.set("userId", user.id);
    c.set("sessionOrganizationId", principal.organizationId);
    return nextAudited(c, principal, next);
  }
  const session = await sessionOf(c.req.raw.headers);
  if (!session) return respondError(c, "SESSION_REQUIRED");
  c.set("user", session.user);
  c.set("userId", session.user.id);
  c.set("sessionOrganizationId", session.organizationId);
  await next();
});

export const requireSession = createMiddleware<SessionEnv>(async (c, next) => {
  if (hasBearer(c.req.raw.headers)) {
    const key = await resolveKey(c);
    if (!key) return respondError(c, "SESSION_REQUIRED");
    if (key.error) return respondError(c, key.error.code);
    const { principal, user, role } = key.data;
    if (!user) return respondError(c, "SESSION_REQUIRED");
    c.set("user", user);
    c.set("userId", user.id);
    c.set("sessionOrganizationId", principal.organizationId);
    c.set("organizationId", principal.organizationId);
    c.set("apiKeyId", principal.apiKeyId);
    c.set("authMethod", principal.authMethod);
    c.set("role", role);
    return nextAudited(c, principal, next);
  }
  const session = await sessionOf(c.req.raw.headers);
  if (!session) return respondError(c, "SESSION_REQUIRED");
  const organization = activeOrganizationOf(session.user.id, session.organizationId);
  if (organization.error) return respondError(c, organization.error.code);
  c.set("user", session.user);
  c.set("userId", session.user.id);
  c.set("sessionOrganizationId", organization.data);
  c.set("organizationId", organization.data);
  c.set("apiKeyId", null);
  c.set("authMethod", "session");
  c.set("role", findMembershipRole(session.user.id, organization.data).data ?? null);
  await next();
});

export const requireOrganization = createMiddleware<AppEnv>(async (c, next) => {
  const key = hasBearer(c.req.raw.headers) ? await resolveKey(c) : null;
  if (key) {
    if (key.error) return respondError(c, key.error.code);
    const { principal, user, role } = key.data;
    c.set("organizationId", principal.organizationId);
    c.set("userId", user?.id ?? null);
    c.set("apiKeyId", principal.apiKeyId);
    c.set("authMethod", principal.authMethod);
    c.set("role", role);
    return nextAudited(c, principal, next);
  }
  const session = hasBearer(c.req.raw.headers) ? null : await sessionOf(c.req.raw.headers);
  if (!session) return respondError(c, "UNAUTHORIZED");
  const organization = activeOrganizationOf(session.user.id, session.organizationId);
  if (organization.error) return respondError(c, organization.error.code);
  c.set("organizationId", organization.data);
  c.set("userId", session.user.id);
  c.set("apiKeyId", null);
  c.set("authMethod", "session");
  c.set("role", findMembershipRole(session.user.id, organization.data).data ?? null);
  await next();
});
