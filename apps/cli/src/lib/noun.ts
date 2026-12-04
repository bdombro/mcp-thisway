import { fail, ok, type Result } from "@toolway/shared";
import { isYes } from "@/lib/json-output";
import { confirm } from "@/lib/terminal";

/** Verb handlers for one noun, keyed by verb name. */
export type NounVerbs = Record<string, (args: string[]) => Promise<Result<null>>>;

export const runNoun = (noun: string, verbs: NounVerbs, args: string[]): Promise<Result<null>> => {
  const [verb, ...rest] = args;
  const handler = verb === undefined ? undefined : Object.hasOwn(verbs, verb) ? verbs[verb] : undefined;
  if (handler) return handler(rest);
  const usage = `Usage: toolway ${noun} <${Object.keys(verbs).join("|")}>`;
  process.stderr.write(`${usage}\n`);
  return Promise.resolve(fail("USAGE", usage));
};

export const confirmRemoval = async (args: string[], question: string): Promise<Result<null>> => {
  if (isYes(args) || !(process.stdin.isTTY && process.stdout.isTTY)) return ok(null);
  return (await confirm(question)) ? ok(null) : fail("INVALID_INPUT", "Cancelled.");
};
