import { ok, type Result, type VersionView } from "@toolway/shared";
import { cliEnv } from "@/config/env";
import { printJson, wantsJson } from "@/lib/json-output";
import { accent, terminalColumns, truncate } from "@/lib/terminal";
import { formatNote, printCard, type Step, startStep, toneMark } from "@/lib/ui";
import { buildAgentReports, toCheckReport } from "@/services/agent-report.service";
import { resolveConnection } from "@/services/config.service";
import { runDoctor } from "@/services/doctor.service";
import { callApi } from "@/services/toolway-api.service";
import type { DoctorCheck } from "@/types/doctor.types";
import type { DoctorReport } from "@/types/json-report.types";

const TONES = { ok: "ok", warn: "warn", info: "skip" } as const;

const tildify = (text: string) => (cliEnv.TOOLWAY_HOME ? text.replaceAll(cliEnv.TOOLWAY_HOME, "~") : text);

export const doctorLines = (checks: DoctorCheck[], width = terminalColumns()) =>
  checks.flatMap(({ status, label, details, fix }) => [
    truncate(`  ${toneMark(TONES[status])} ${tildify(label)}`, width),
    ...details.map((detail) => formatNote(tildify(detail), width)),
    ...(fix ? [truncate(`    ${accent(`fix: ${fix}`)}`, width)] : []),
  ]);

export const countWarnings = (checks: DoctorCheck[]) => checks.filter((check) => check.status === "warn").length;

export const printDoctorChecks = (checks: DoctorCheck[], step?: Step) => {
  for (const line of doctorLines(checks)) step ? step.row(line) : console.log(line);
  return countWarnings(checks);
};

export const checkSetup = ({ verbose = true }: { verbose?: boolean } = {}) => {
  const step = startStep("Checking toolway on this computer");
  const checks = runDoctor();
  const warnings = printDoctorChecks(verbose ? checks : checks.filter(({ status }) => status !== "info"), step);
  const passed = checks.filter((check) => check.status === "ok").length;
  if (warnings) step.warn(`${passed} ok · ${warnings} ${warnings === 1 ? "warning" : "warnings"}`);
  else step.done(`${passed} ok`);
  return { checks, warnings, passed };
};

/** Fetches the server version; failures come back as a message instead of throwing. */
const fetchServerVersion = async (): Promise<Result<VersionView>> => {
  const connection = resolveConnection();
  if (connection.error) return connection;
  return callApi<VersionView>(connection.data, "GET", "/system/version");
};

export const doctorCommand = async (args: string[] = []): Promise<Result<null>> => {
  const { checks, warnings, passed } = checkSetup();
  const version = await fetchServerVersion();
  const server = version.error ? null : version.data;
  if (version.error) console.log(`  ${toneMark("warn")} Couldn't read the server version: ${version.error.message}`);
  if (wantsJson(args))
    printJson({
      command: "doctor",
      warnings,
      server,
      agents: buildAgentReports(),
      checks: checks.map(toCheckReport),
    } satisfies DoctorReport & { server: VersionView | null });
  const firstFix = checks.find((check) => check.status === "warn" && check.fix)?.fix;
  printCard({
    title: warnings ? "Needs attention" : "All good",
    stats: [
      [
        "Checks",
        `${passed} ok · ${warnings} ${warnings === 1 ? "warning" : "warnings"} · ${checks.length - passed - warnings} notes`,
      ],
      [
        "Server",
        server
          ? `${server.current}${server.updateAvailable && server.latest ? ` (update available: ${server.latest})` : ""}`
          : "unknown",
      ],
    ],
    next: warnings ? (firstFix ?? "fix the warnings above, then run toolway doctor again") : "nothing to do",
  });
  if (warnings) process.exitCode = 1;
  return ok(null);
};
