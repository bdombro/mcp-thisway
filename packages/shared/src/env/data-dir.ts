const trimTrailingSlash = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

const joinSegments = (base: string, ...parts: string[]) =>
  [trimTrailingSlash(base), ...parts.map((part) => part.replace(/^\/+|\/+$/g, ""))].filter(Boolean).join("/");

/** Resolve Toolway's shared data directory from `TOOLWAY_DATA` and a home directory fallback. */
export const resolveDataDir = (raw: string | undefined, home: string) => {
  const trimmed = raw?.trim();
  if (!trimmed) return joinSegments(home, ".local", "share", "toolway");
  if (trimmed === "~") return trimTrailingSlash(home);
  if (trimmed.startsWith("~/")) return joinSegments(home, trimmed.slice(2));
  if (trimmed === "$HOME" || trimmed === "${HOME}") return trimTrailingSlash(home);
  if (trimmed.startsWith("$HOME/")) return joinSegments(home, trimmed.slice(6));
  if (trimmed.startsWith("${HOME}/")) return joinSegments(home, trimmed.slice(8));
  return trimTrailingSlash(trimmed);
};
