import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { ok } from "@toolway/shared";

const terminal = await import("@/lib/terminal");
const confirmMock = mock(async (_question: string) => false);
mock.module("@/lib/terminal", () => ({ ...terminal, confirm: confirmMock }));

const { confirmRemoval, runNoun } = await import("../noun");

const setTty = (value: boolean) => {
  Object.defineProperty(process.stdin, "isTTY", { value, configurable: true });
  Object.defineProperty(process.stdout, "isTTY", { value, configurable: true });
};

const original = { stdin: process.stdin.isTTY, stdout: process.stdout.isTTY };

afterEach(() => {
  Object.defineProperty(process.stdin, "isTTY", { value: original.stdin, configurable: true });
  Object.defineProperty(process.stdout, "isTTY", { value: original.stdout, configurable: true });
  confirmMock.mockClear();
});

test("forwards the remaining args to a known verb", async () => {
  const list = mock(async (_args: string[]) => ok(null));
  const result = await runNoun("tools", { list }, ["list", "github", "--json"]);
  expect(result).toEqual(ok(null));
  expect(list).toHaveBeenCalledWith(["github", "--json"]);
});

test("returns USAGE for a missing or unknown verb", async () => {
  const stderr = spyOn(process.stderr, "write").mockImplementation(() => true);
  const verbs = { list: async () => ok(null), rm: async () => ok(null) };
  expect((await runNoun("tools", verbs, ["nope"])).error?.code).toBe("USAGE");
  expect((await runNoun("tools", verbs, [])).error?.code).toBe("USAGE");
  expect(String(stderr.mock.calls[0]?.[0])).toContain("toolway tools <list|rm>");
  stderr.mockRestore();
});

test("skips the prompt without a TTY or with --yes", async () => {
  setTty(false);
  expect(await confirmRemoval([], "Remove?")).toEqual(ok(null));
  setTty(true);
  expect(await confirmRemoval(["--yes"], "Remove?")).toEqual(ok(null));
  expect(confirmMock).not.toHaveBeenCalled();
});

test("returns Cancelled when the prompt is declined", async () => {
  setTty(true);
  const result = await confirmRemoval([], "Remove?");
  expect(confirmMock).toHaveBeenCalledWith("Remove?");
  expect(result.error?.message).toBe("Cancelled.");
});
