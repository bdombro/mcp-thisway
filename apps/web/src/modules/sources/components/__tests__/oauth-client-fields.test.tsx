import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import { callbackPathSchema, callbackUrl, DEFAULT_OAUTH_CALLBACK_PATH } from "@toolway/shared";
import { type Browser, chromium, type Page } from "playwright";

const origin = "http://toolway.test";
let browser: Browser;
let page: Page;
let bundle: string;

beforeAll(async () => {
  const result = await Bun.build({
    entrypoints: [import.meta.path],
    target: "browser",
    format: "iife",
    plugins: [
      {
        name: "oauth-client-fields-test-entry",
        setup(build) {
          build.onLoad({ filter: /oauth-client-fields\.test\.tsx$/ }, () => ({
            loader: "tsx",
            resolveDir: import.meta.dir,
            contents: `
            import { useState } from "react";
            import { createRoot } from "react-dom/client";
            import { OAuthClientFields } from "../oauth-client-fields";

            function App() {
              const [draft, setDraft] = useState({
                kind: "mcp", url: "", command: "", spec: "", baseUrl: "",
                headers: "", env: "", oauthClientId: "", oauthClientSecret: "",
                oauthClientScopes: "", callbackPath: "",
              });
              return <OAuthClientFields draft={draft} onChange={setDraft} />;
            }
            createRoot(document.getElementById("root")!).render(<App />);
          `,
          }));
        },
      },
    ],
  });
  if (!result.success) throw new AggregateError(result.logs, "Failed to bundle OAuth field test");
  const output = result.outputs[0];
  if (!output) throw new Error("Missing bundled OAuth field test output");
  bundle = await output.text();
  browser = await chromium.launch();
});

beforeEach(async () => {
  page = await browser.newPage({ locale: "en-US" });
  await page.route(`${origin}/`, (route) => route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }));
  await page.goto(`${origin}/`);
  await page.addScriptTag({ content: bundle });
});

afterEach(async () => {
  await page.close();
});

afterAll(async () => {
  await browser?.close();
});

test("callback path is inside own-client settings without Claude compatibility controls", async () => {
  const ownClient = page.getByRole("button", { name: "Use my own OAuth client" });
  await ownClient.waitFor();
  expect(await page.getByLabel("Callback Path").count()).toBe(0);
  expect(await page.getByText(/claude|compatibility/i).count()).toBe(0);

  await ownClient.click();
  await page.getByLabel("Callback Path").waitFor();
  expect(await page.getByLabel("Client ID").count()).toBe(1);
  expect(await page.getByLabel("Client secret").count()).toBe(1);
  expect(await page.getByLabel("Callback Path").getAttribute("placeholder")).toBe(DEFAULT_OAUTH_CALLBACK_PATH);
  expect(await page.getByText(/claude|compatibility/i).count()).toBe(0);
  expect(await page.getByRole("checkbox").count()).toBe(0);
  expect(await page.getByRole("switch").count()).toBe(0);
});

test("callback preview updates with the shared path validation and URL formatter", async () => {
  await page.getByRole("button", { name: "Use my own OAuth client" }).click();
  const input = page.getByLabel("Callback Path");
  const cases = [
    { path: "", valid: true },
    { path: "/callback", valid: true },
    { path: "/custom/oauth-return", valid: true },
    { path: DEFAULT_OAUTH_CALLBACK_PATH, valid: true },
    { path: "callback", valid: false },
    { path: "https://example.com/callback", valid: false },
    { path: "//example.com/callback", valid: false },
    { path: "/callback?state=1", valid: false },
    { path: "/callback#fragment", valid: false },
    { path: "/a/../callback", valid: false },
    { path: "/a%2fcallback", valid: false },
    { path: "/%2561pi", valid: false },
    { path: "/settings", valid: false },
    { path: "/callback", valid: true },
  ];

  for (const { path, valid } of cases) {
    expect(callbackPathSchema.safeParse(path).success).toBe(valid);
    await input.fill(path);
    const preview = valid ? callbackUrl(origin, path) : null;
    await page.waitForFunction(
      ({ preview }) =>
        preview
          ? document.querySelector("code")?.textContent === preview
          : document.body.textContent?.includes("Enter a valid local callback path."),
      { preview },
    );
    expect(await page.locator("code").count()).toBe(valid ? 1 : 0);
    expect(await page.getByText("Enter a valid local callback path.").count()).toBe(valid ? 0 : 1);
    if (preview) expect(await page.locator("code").textContent()).toBe(preview);
  }
});
