import { translate } from "./i18n";
import { queryClient } from "./query-client";
import { toast } from "./toast";

/** Connector sign-in result delivered to the originating dashboard tab. */
interface OAuthDone {
  /** Name of the connection that started sign-in. */
  name: string;
  /** Provider error when sign-in did not finish. */
  error?: string;
}

const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("mcp-thisway-oauth");

channel?.addEventListener("message", ({ data }: MessageEvent<OAuthDone>) => {
  queryClient.invalidateQueries();
  if (data.error) toast(translate("sources.toasts.loginFailed", { name: data.name, error: data.error }), "error");
  else toast(translate("sources.toasts.connected", { name: data.name }));
});

export const openPendingTab = () => {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  return tab;
};

export const sendTab = (tab: Window | null, url: string | null) => {
  if (!url) {
    tab?.close();
    return false;
  }
  if (tab) tab.location.href = url;
  else window.location.assign(url);
  return true;
};

export const finishOAuthTab = (done: OAuthDone) => {
  channel?.postMessage(done);
  window.close();
};
