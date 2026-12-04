import { hostname, userInfo } from "node:os";
import { type CliAuthPollView, fail, ok, type Result } from "@toolway/shared";
import { cliEnv } from "@/config/env";
import { NO_BROWSER_FLAG } from "@/constants/cli.constants";
import { openBrowser } from "@/lib/browser";
import { accent, bold, dim, hyperlink, mark } from "@/lib/terminal";
import { startStep } from "@/lib/ui";
import { readStoredConfig, saveConfig } from "@/services/config.service";
import { checkHealth, pollCliAuth, revokeCurrentKey, startCliAuth } from "@/services/toolway-api.service";

export interface SignInOptions {
  /** Open the verification page in the browser automatically. */
  browser?: boolean;
}

const deviceName = () => {
  const host = hostname().replace(/\.local$/, "");
  const user = (() => {
    if (process.env.USER) return process.env.USER;
    try {
      return userInfo().username;
    } catch {
      return "";
    }
  })();
  return (user ? `${user}@${host}` : host).slice(0, 80);
};

const waitForApproval = async (
  url: string,
  pollToken: string,
  intervalSeconds: number,
  expiresAt: string,
): Promise<Result<CliAuthPollView>> => {
  const step = startStep("Waiting for approval in the browser");
  while (Date.now() < Date.parse(expiresAt)) {
    await Bun.sleep(intervalSeconds * 1000);
    const polled = await pollCliAuth(url, pollToken);
    if (polled.error) {
      step.fail(polled.error.message);
      return polled;
    }
    if (polled.data.status === "approved") {
      step.done("approved");
      return polled;
    }
    if (polled.data.status === "expired") break;
  }
  step.fail("the code expired");
  return fail("CLI_AUTH_NOT_FOUND", "The code expired before it was approved. Run toolway login again.");
};

export const signIn = async ({ browser = true }: SignInOptions = {}): Promise<Result<null>> => {
  const url = cliEnv.TOOLWAY_URL;
  if (!(await checkHealth(url)))
    return fail("UPSTREAM_FAILED", `No toolway found at ${url}/health. Start the server or set TOOLWAY_URL.`);
  const started = await startCliAuth(url, deviceName());
  if (started.error) return started;
  const { code, pollToken, verificationUrl, expiresAt, intervalSeconds } = started.data;

  console.log(`\n${mark.step} Your code: ${bold(accent(code))}`);
  const opened = browser && openBrowser(verificationUrl);
  console.log(
    opened
      ? dim(`  Opened the browser. If it didn't open, go to ${hyperlink(verificationUrl, verificationUrl)}`)
      : `  Open ${bold(hyperlink(verificationUrl, verificationUrl))} and check the code.`,
  );

  const approved = await waitForApproval(url, pollToken, intervalSeconds, expiresAt);
  if (approved.error) return approved;
  const { apiKey, organizationName } = approved.data;
  if (!apiKey) return fail("UPSTREAM_FAILED", "The server approved but sent no key. Run toolway login again.");

  const previous = readStoredConfig();
  const saved = saveConfig({ apiKey, organizationName: organizationName ?? "" });
  if (saved.error) return saved;
  if (previous.data && previous.data.apiKey !== apiKey)
    await revokeCurrentKey({ url, apiKey: previous.data.apiKey, fromEnv: false });

  console.log(`${mark.ok} Signed in to ${bold(organizationName ?? url)}`);
  return ok(null);
};

export const loginCommand = async (args: string[] = []): Promise<Result<null>> => {
  const signedIn = await signIn({ browser: !args.includes(NO_BROWSER_FLAG) });
  if (signedIn.error) return signedIn;
  console.log(`${accent("→")} ${bold("Next step:")} toolway setup`);
  return ok(null);
};
