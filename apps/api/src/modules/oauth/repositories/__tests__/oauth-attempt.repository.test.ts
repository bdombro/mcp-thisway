import { expect, test } from "bun:test";
import {
  consumeOAuthAttempt,
  createOAuthAttempt,
  expireOAuthAttempts,
  findOAuthAttempt,
  type OAuthAttempt,
} from "@/modules/oauth/repositories/oauth-attempt.repository";
import { seal } from "@/shared/crypto";

const start = Date.UTC(2026, 0, 1);

const createAttempt = (overrides: Partial<OAuthAttempt> = {}): OAuthAttempt => {
  const attempt = {
    id: crypto.randomUUID(),
    organizationId: "org-oauth-attempt",
    sourceName: "oauth-source",
    sealedVerifier: seal("test-pkce-verifier"),
    redirectUri: "https://toolway.example:8443/callback/%6Fauth",
    createdAt: new Date(start).toISOString(),
    ...overrides,
  };
  expect(createOAuthAttempt(attempt)).toEqual({ data: null, error: null });
  return attempt;
};

test("keeps the exact redirect URI and sealed verifier bound to the initiating organization and source", () => {
  const first = createAttempt();
  const second = createAttempt({
    organizationId: "another-org-oauth-attempt",
    sourceName: "another-oauth-source",
    redirectUri: "https://toolway.example/callback",
  });

  expect(findOAuthAttempt(first.id, start)).toEqual({ data: first, error: null });
  expect(findOAuthAttempt(second.id, start)).toEqual({ data: second, error: null });
  expect(findOAuthAttempt(crypto.randomUUID(), start)).toEqual({ data: null, error: null });
  expect(consumeOAuthAttempt(first.id, start).data).toEqual(first);
  expect(consumeOAuthAttempt(second.id, start).data).toEqual(second);
});

test("rejects attempts at the exact expiry boundary and only purges expired rows", () => {
  const ttlMs = 1000;
  const atCutoff = createAttempt();
  const fresh = createAttempt({ createdAt: new Date(start + 1).toISOString() });
  const cutoff = start + ttlMs;

  expect(findOAuthAttempt(atCutoff.id, cutoff - 1, ttlMs)).toEqual({ data: atCutoff, error: null });
  expect(findOAuthAttempt(atCutoff.id, cutoff, ttlMs)).toEqual({ data: null, error: null });
  expect(consumeOAuthAttempt(atCutoff.id, cutoff, ttlMs)).toEqual({ data: null, error: null });
  expect(expireOAuthAttempts(cutoff, ttlMs)).toEqual({ data: 1, error: null });
  expect(findOAuthAttempt(atCutoff.id, cutoff - 1, ttlMs)).toEqual({ data: null, error: null });
  expect(consumeOAuthAttempt(fresh.id, cutoff, ttlMs)).toEqual({ data: fresh, error: null });
});

test("only one callback can consume the attempt after both read it", async () => {
  const attempt = createAttempt();
  const callbacks = await Promise.all(
    [1, 2].map(async () => {
      const read = findOAuthAttempt(attempt.id, start);
      await Promise.resolve();
      return { read, consumed: consumeOAuthAttempt(attempt.id, start) };
    }),
  );

  expect(callbacks.map(({ read }) => read)).toEqual([
    { data: attempt, error: null },
    { data: attempt, error: null },
  ]);
  expect(callbacks.filter(({ consumed }) => consumed.data !== null)).toHaveLength(1);
  expect(callbacks.map(({ consumed }) => consumed)).toContainEqual({ data: attempt, error: null });
  expect(callbacks.map(({ consumed }) => consumed)).toContainEqual({ data: null, error: null });
  expect(findOAuthAttempt(attempt.id, start)).toEqual({ data: null, error: null });
});
