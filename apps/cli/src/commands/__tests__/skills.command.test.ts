import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-skills-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

const skill = {
  slug: "pdf",
  name: "PDF",
  description: "Read PDFs",
  enabled: true,
  fileCount: 1,
  updatedAt: "2026-01-01T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  body: "Use pdftotext.",
  files: [{ path: "scripts/run.sh", size: 12 }],
};

let server: Bun.Server<undefined>;
const requests: { method: string; path: string; body: unknown }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const url = new URL(request.url);
      const body = request.method === "GET" || request.method === "DELETE" ? null : await request.json();
      requests.push({ method: request.method, path: `${url.pathname}${url.search}`, body });
      const data = (value: unknown, status = 200) => Response.json({ data: value, error: null }, { status });
      const key = `${request.method} ${url.pathname}`;
      if (key === "GET /v1/skills") return data({ items: [skill], nextCursor: null });
      if (key === "GET /v1/skills/pdf") return data(skill);
      if (key === "GET /v1/skills/pdf/files") return data({ path: url.searchParams.get("path"), content: "echo hi" });
      if (key === "PATCH /v1/skills/pdf") return data({ ...skill, ...(body as object) });
      if (key === "DELETE /v1/skills/pdf") return data(null);
      if (key === "POST /v1/skills/github/discover") return data([{ name: "PDF", path: "skills/pdf" }]);
      if (key === "POST /v1/skills/github/install") return data(skill, 201);
      if (key === "POST /v1/skills/upload") return data({ ...skill, slug: "notes", name: "Notes" }, 201);
      return Response.json(
        { data: null, error: { code: "SKILL_NOT_FOUND", status: 404, message: "Skill not found." } },
        { status: 404 },
      );
    },
  });
});

afterAll(() => {
  server.stop(true);
});

const runCli = async (args: string[], stdin?: string) => {
  const proc = Bun.spawn(["bun", cliEntry, ...args], {
    env: {
      PATH: process.env.PATH ?? "",
      HOME: home,
      TOOLWAY_HOME: home,
      XDG_CONFIG_HOME: join(home, ".config"),
      TOOLWAY_URL: `http://127.0.0.1:${server.port}`,
      TOOLWAY_API_KEY: "tw_test_key",
      TOOLWAY_SKIP_KEYCHAIN: "1",
      NO_COLOR: "1",
    },
    stdin: stdin === undefined ? "ignore" : new TextEncoder().encode(stdin),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { exitCode, stdout, stderr };
};

describe("skills command", () => {
  test("lists, gets and reads files", async () => {
    const table = await runCli(["skills", "list", "--query", "pdf"]);
    expect(table.exitCode).toBe(0);
    expect(table.stdout).toContain("SLUG");
    expect(table.stdout).toContain("pdf");
    expect(requests.at(-1)?.path).toBe("/v1/skills?query=pdf");

    const listed = await runCli(["skills", "list", "--json"]);
    expect(JSON.parse(listed.stdout)).toEqual({ items: [skill], nextCursor: null });

    const detail = await runCli(["skills", "get", "pdf"]);
    expect(detail.stdout).toContain("name: PDF");
    expect(detail.stdout).toContain("Use pdftotext.");

    const fileList = await runCli(["skills", "files", "pdf"]);
    expect(fileList.stdout).toContain("scripts/run.sh");

    const file = await runCli(["skills", "files", "pdf", "--path", "scripts/run.sh"]);
    expect(file.stdout).toBe("echo hi\n");
  });

  test("edits from stdin and removes with --yes", async () => {
    const edited = await runCli(["skills", "edit", "pdf", "-", "--json"], "New body.");
    expect(edited.exitCode).toBe(0);
    expect(JSON.parse(edited.stdout).body).toBe("New body.");
    expect(requests.at(-1)).toMatchObject({ method: "PATCH", body: { body: "New body." } });

    const removed = await runCli(["skills", "rm", "pdf", "--yes"]);
    expect(removed.exitCode).toBe(0);
    expect(requests.at(-1)).toMatchObject({ method: "DELETE", path: "/v1/skills/pdf" });
  });

  test("installs from GitHub and from a local file", async () => {
    const github = await runCli(["skills", "install", "owner/repo", "--json"]);
    expect(github.exitCode).toBe(0);
    expect(JSON.parse(github.stdout)).toEqual(skill);
    expect(requests.at(-1)?.body).toEqual({ source: "owner/repo", skill: "skills/pdf" });

    const path = join(home, "notes.md");
    writeFileSync(path, "# Notes\n");
    const local = await runCli(["skills", "install", path]);
    expect(local.exitCode).toBe(0);
    expect(local.stdout).toContain("Installed Notes (notes)");
    expect(requests.at(-1)?.body).toEqual({ filename: "notes.md", content: "# Notes\n" });
  });

  test("rejects the removed add verb and reports API errors", async () => {
    const add = await runCli(["skills", "add", "owner/repo"]);
    expect(add.exitCode).toBe(2);
    expect(add.stderr).toContain("Usage: toolway skills");

    const missing = await runCli(["skills", "get", "nope", "--json"]);
    expect(missing.exitCode).toBe(1);
    expect(JSON.parse(missing.stdout)).toEqual({ error: { code: "SKILL_NOT_FOUND", message: "Skill not found." } });
  });
});
