import { ok, type Result } from "@toolway/shared";
import { cliEnv } from "@/config/env";
import { openBrowser } from "@/lib/browser";
import { hyperlink, mark } from "@/lib/terminal";

export const openCommand = async (): Promise<Result<null>> => {
  const url = cliEnv.TOOLWAY_URL;
  console.log(openBrowser(url) ? `${mark.ok} Opened ${hyperlink(url, url)}` : url);
  return ok(null);
};
