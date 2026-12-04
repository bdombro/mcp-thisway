import { Hono } from "hono";

type Attempt = {
  path: string;
};

const attempts = new Map<string, Attempt>([
  ["custom-ok", { path: "/oauth/provider/complete" }],
  ["wrong-path", { path: "/oauth/expected" }],
  ["reserved-attempt", { path: "/v1/tools" }],
]);

const addProtectedRoutes = (app: Hono) => {
  app.get("/health", (c) => c.text("health"));
  app.get("/v1/tools", (c) => c.text("api-tools"));
  app.all("/v1/*", (c) => c.text("api-not-found", 404));
};

const dynamicApp = new Hono();
addProtectedRoutes(dynamicApp);
dynamicApp.get("*", async (c, next) => {
  const state = c.req.query("state");
  const attempt = state ? attempts.get(state) : undefined;
  if (!attempt) return next();
  if (attempt.path !== c.req.path) return c.text("callback-path-mismatch", 409);
  return c.text(`oauth-complete:${state}`);
});
dynamicApp.get("*", (c) => c.text("spa"));

const boundedApp = new Hono();
addProtectedRoutes(boundedApp);
boundedApp.get("/callback", (c) => c.text(`oauth-complete:${c.req.query("state") ?? ""}`));
boundedApp.get("/v1/oauth/callback", (c) => c.text(`oauth-complete:${c.req.query("state") ?? ""}`));
boundedApp.get("*", (c) => c.text("spa"));

const request = async (app: Hono, path: string) => {
  const response = await app.request(`http://localhost:4312${path}`);
  return { status: response.status, body: await response.text() };
};

const cases = [
  ["dynamic configured callback beats SPA", await request(dynamicApp, "/oauth/provider/complete?state=custom-ok")],
  ["dynamic unknown state falls through", await request(dynamicApp, "/oauth/provider/complete?state=unknown")],
  ["dynamic wrong path fails", await request(dynamicApp, "/oauth/provider/complete?state=wrong-path")],
  ["dynamic protected API wins", await request(dynamicApp, "/v1/tools?state=reserved-attempt")],
  ["dynamic unknown URL reaches SPA", await request(dynamicApp, "/not-oauth")],
  ["bounded custom callback reaches SPA", await request(boundedApp, "/oauth/provider/complete?state=custom-ok")],
  ["bounded known callback handles", await request(boundedApp, "/callback?state=custom-ok")],
] as const;

for (const [name, result] of cases) console.log(JSON.stringify({ name, ...result }));

const expected = {
  "dynamic configured callback beats SPA": { status: 200, body: "oauth-complete:custom-ok" },
  "dynamic unknown state falls through": { status: 200, body: "spa" },
  "dynamic wrong path fails": { status: 409, body: "callback-path-mismatch" },
  "dynamic protected API wins": { status: 200, body: "api-tools" },
  "dynamic unknown URL reaches SPA": { status: 200, body: "spa" },
  "bounded custom callback reaches SPA": { status: 200, body: "spa" },
  "bounded known callback handles": { status: 200, body: "oauth-complete:custom-ok" },
} as const;

for (const [name, result] of cases) {
  const wanted = expected[name];
  if (result.status !== wanted.status || result.body !== wanted.body) {
    throw new Error(`${name}: expected ${JSON.stringify(wanted)}, received ${JSON.stringify(result)}`);
  }
}
