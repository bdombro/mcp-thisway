import { afterEach, beforeAll, describe, expect, spyOn, test } from "bun:test";
import type { VersionView } from "@mcp-thisway/shared";
import { GATEWAY_INFO } from "@/modules/gateway/constants/gateway.constants";
import { isNewerVersion, resetLatestCache } from "@/modules/system/services/version.service";
import { body, call, createApiKey, resetDatabase, signUp, type TestAccount } from "../../../../test/helpers";

let owner: TestAccount;
const restores: (() => void)[] = [];

const mockFetch = (handler: (url: string, init?: RequestInit) => Promise<Response>) => {
  const spy = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign((input: string | URL | Request, init?: RequestInit) => handler(String(input), init), {
      preconnect: globalThis.fetch.preconnect,
    }),
  );
  restores.push(() => spy.mockRestore());
  return spy;
};

const release = (tag: string, extra: Record<string, unknown> = {}) =>
  mockFetch(async () => Response.json({ tag_name: tag, ...extra }));

beforeAll(async () => {
  resetDatabase();
  owner = await signUp("System Owner");
});

afterEach(() => {
  for (const restore of restores.splice(0).reverse()) restore();
  resetLatestCache();
});

describe("version", () => {
  test("reports a newer release and caches the lookup", async () => {
    const spy = release("v99.0.0", {
      body: "  - New things\n",
      html_url: "https://github.com/runelay/runelay/releases/tag/v99.0.0",
    });
    const first = await body<VersionView>(await call("/v1/system/version", { cookie: owner.cookie }));
    await call("/v1/system/version", { cookie: owner.cookie });
    expect(first.data).toEqual({
      current: GATEWAY_INFO.version,
      latest: "99.0.0",
      notes: "- New things",
      releaseUrl: "https://github.com/runelay/runelay/releases/tag/v99.0.0",
      updateAvailable: true,
    });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test("reports no update when running the latest version", async () => {
    release(GATEWAY_INFO.version);
    const asOwner = await body<VersionView>(await call("/v1/system/version", { cookie: owner.cookie }));
    expect(asOwner.data.updateAvailable).toBe(false);
    expect([asOwner.data.notes, asOwner.data.releaseUrl]).toEqual([null, null]);
  });

  test("falls back to null when GitHub fails or has no tag", async () => {
    mockFetch(async () => new Response("down", { status: 503 }));
    const failed = await body<VersionView>(await call("/v1/system/version", { cookie: owner.cookie }));
    resetLatestCache();
    for (const restore of restores.splice(0).reverse()) restore();
    mockFetch(async () => Response.json({}));
    const untagged = await body<VersionView>(await call("/v1/system/version", { cookie: owner.cookie }));
    resetLatestCache();
    for (const restore of restores.splice(0).reverse()) restore();
    mockFetch(() => Promise.reject(new Error("offline")));
    const offline = await body<VersionView>(await call("/v1/system/version", { cookie: owner.cookie }));
    expect([failed.data.latest, untagged.data.latest, offline.data.latest]).toEqual([null, null, null]);
    expect(offline.data.updateAvailable).toBe(false);
  });

  test("rejects API keys", async () => {
    const key = await createApiKey(owner);
    const response = await call("/v1/system/version", { bearer: key.key });
    expect(response.status).toBe(401);
  });
});

test("compares versions numerically", () => {
  expect(isNewerVersion("0.1.10", "0.1.9")).toBe(true);
  expect(isNewerVersion("0.2", "0.1.9")).toBe(true);
  expect(isNewerVersion("0.1.2", "0.1.2")).toBe(false);
  expect(isNewerVersion("0.1.1", "0.1.2")).toBe(false);
});
