import { parseArgs } from "node:util";
import { attemptSync, fail, ok, type Result } from "@mcp-thisway/shared";
import { printJson, wantsJson } from "@/lib/json-output";
import { resolveConnection } from "@/services/config.service";
import { callSourceTool } from "@/services/mcp-thisway-api.service";

const USAGE = "Usage: mcp-thisway call <source.tool> [args] [--yaml] [--json]";

const parseToolTarget = (target: string): Result<{ source: string; tool: string }> => {
  const dot = target.indexOf(".");
  if (dot < 1 || dot === target.length - 1) {
    return fail("INVALID_INPUT", `Use <source.tool> (received "${target}").`);
  }
  return ok({ source: target.slice(0, dot), tool: target.slice(dot + 1) });
};

const parseToolArgs = (raw: string, yaml: boolean): Result<Record<string, unknown>> => {
  const trimmed = raw.trim();
  if (!trimmed) return ok({});
  const parsed = attemptSync<unknown>(() => (yaml ? Bun.YAML.parse(trimmed) : JSON.parse(trimmed)), "INVALID_INPUT");
  if (parsed.error)
    return fail("INVALID_INPUT", `Invalid ${yaml ? "YAML" : "JSON"} arguments: ${parsed.error.message}`);
  if (parsed.data === null || typeof parsed.data !== "object" || Array.isArray(parsed.data)) {
    return fail("INVALID_INPUT", "Tool arguments must be a JSON or YAML object.");
  }
  return ok(parsed.data as Record<string, unknown>);
};

const writeOutput = (value: unknown, { json, yaml }: { json: boolean; yaml: boolean }) => {
  if (json) {
    printJson({ ok: true, result: value });
    return;
  }
  if (typeof value === "string") {
    process.stdout.write(value.endsWith("\n") ? value : `${value}\n`);
    return;
  }
  if (yaml) {
    const rendered = Bun.YAML.stringify(value, null, 2).trimEnd();
    process.stdout.write(`${rendered}\n`);
    return;
  }
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
};

export const callCommand = async (args: string[] = []): Promise<Result<null>> => {
  const parsedFlags = attemptSync(
    () =>
      parseArgs({
        args,
        allowPositionals: true,
        options: {
          yaml: { type: "boolean" },
          json: { type: "boolean" },
        },
      }),
    "INVALID_INPUT",
  );
  if (parsedFlags.error) return fail("INVALID_INPUT", USAGE);
  const { positionals, values } = parsedFlags.data;
  if (positionals.length < 1 || positionals.length > 2) return fail("INVALID_INPUT", USAGE);
  const json = wantsJson(args);
  const yaml = Boolean(values.yaml);
  if (json && yaml) return fail("INVALID_INPUT", "Use either --json or --yaml, not both.");

  const target = parseToolTarget(positionals[0] ?? "");
  if (target.error) return target;

  const rawInput = positionals[1] ?? (process.stdin.isTTY ? "" : await Bun.stdin.text());
  const toolArgs = parseToolArgs(rawInput, yaml);
  if (toolArgs.error) return toolArgs;

  const connection = resolveConnection();
  if (connection.error) return connection;

  const result = await callSourceTool(connection.data, target.data.source, target.data.tool, toolArgs.data);
  if (result.error) return result;

  writeOutput(result.data, { json, yaml });
  return ok(null);
};
