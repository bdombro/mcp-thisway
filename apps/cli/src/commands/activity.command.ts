import { parseArgs } from "node:util";
import { type ActivityCallView, type ActivitySummaryView, attemptSync, fail, ok, type Page } from "@toolway/shared";
import type { CommandRunner } from "@/constants/commands.constants";
import { printJson, wantsJson } from "@/lib/json-output";
import { type NounVerbs, runNoun } from "@/lib/noun";
import { renderDetail, renderTable } from "@/lib/table";
import { resolveConnection } from "@/services/config.service";
import { callApi } from "@/services/toolway-api.service";

const LIST_USAGE = "Usage: toolway activity [list] [--source <name>] [--limit <n>] [--json]";
const SUMMARY_USAGE = "Usage: toolway activity summary [--json]";

const CALL_COLUMNS = [
  { key: "createdAt", label: "TIME" },
  { key: "source", label: "SOURCE" },
  { key: "tool", label: "TOOL" },
  { key: "status", label: "STATUS" },
  { key: "durationMs", label: "MS" },
  { key: "keyName", label: "KEY" },
];

const list: NounVerbs[string] = async (args) => {
  const parsed = attemptSync(
    () =>
      parseArgs({
        args,
        options: { source: { type: "string" }, limit: { type: "string" }, json: { type: "boolean" } },
      }),
    "USAGE",
  );
  if (parsed.error) return fail("USAGE", LIST_USAGE);
  const { source, limit } = parsed.data.values;
  if (limit !== undefined && !/^\d+$/.test(limit)) return fail("USAGE", LIST_USAGE);

  const query = new URLSearchParams();
  if (source) query.set("source", source);
  if (limit) query.set("limit", limit);
  const suffix = query.size ? `?${query}` : "";

  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<Page<ActivityCallView>>(connection.data, "GET", `/activity/calls${suffix}`);
  if (result.error) return result;

  if (wantsJson(args)) printJson(result.data);
  else {
    const rows = result.data.items.map((call) => ({ ...call, status: call.ok ? "ok" : "error" }));
    console.log(renderTable(CALL_COLUMNS, rows));
  }
  return ok(null);
};

const summary: NounVerbs[string] = async (args) => {
  const parsed = attemptSync(() => parseArgs({ args, options: { json: { type: "boolean" } } }), "USAGE");
  if (parsed.error) return fail("USAGE", SUMMARY_USAGE);

  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<ActivitySummaryView>(connection.data, "GET", "/activity/summary");
  if (result.error) return result;

  if (wantsJson(args)) printJson(result.data);
  else {
    const { days, calls, errors, errorRate, changePercent, averageMs } = result.data;
    console.log(renderDetail({ days, calls, errors, errorRate, changePercent, averageMs }));
  }
  return ok(null);
};

export const activityCommand: CommandRunner = (args) => {
  // A bare `activity` or one starting with flags lists calls.
  if (!args.length || args[0]?.startsWith("-")) return list(args);
  return runNoun("activity", { list, summary }, args);
};
