import { describe, expect, test } from "bun:test";
import { resolveDataDir } from "../data-dir";

describe("resolveDataDir", () => {
  test("defaults omitted and blank values to ~/.local/share/toolway", () => {
    expect(resolveDataDir(undefined, "/Users/me")).toBe("/Users/me/.local/share/toolway");
    expect(resolveDataDir("", "/Users/me")).toBe("/Users/me/.local/share/toolway");
    expect(resolveDataDir("   ", "/Users/me/")).toBe("/Users/me/.local/share/toolway");
  });

  test("expands leading tilde and $HOME references", () => {
    expect(resolveDataDir("~/.local/share/toolway/", "/Users/me")).toBe("/Users/me/.local/share/toolway");
    expect(resolveDataDir("$HOME/.local/share/toolway", "/Users/me")).toBe("/Users/me/.local/share/toolway");
    expect(resolveDataDir("${HOME}/toolway-data/", "/Users/me")).toBe("/Users/me/toolway-data");
    expect(resolveDataDir("~", "/Users/me/")).toBe("/Users/me");
  });

  test("preserves explicit paths and strips trailing slashes", () => {
    expect(resolveDataDir("/var/lib/toolway/", "/Users/me")).toBe("/var/lib/toolway");
    expect(resolveDataDir("./data", "/Users/me")).toBe("./data");
    expect(resolveDataDir("/", "/Users/me")).toBe("/");
  });
});
