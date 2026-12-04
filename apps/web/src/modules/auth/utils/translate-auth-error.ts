import { translate } from "@/lib/i18n";
import { authMessages } from "@/modules/auth/i18n";

type ServerErrorName = keyof (typeof authMessages)["pt-BR"]["serverErrors"];

export const translateAuthError = (message: string | undefined) => {
  if (!message) return translate("auth.fallbackError");
  for (const locale of ["en", "pt-BR"] as const) {
    const entry = Object.entries(authMessages[locale].serverErrors).find(([, text]) => text === message);
    if (entry) return translate(`auth.serverErrors.${entry[0] as ServerErrorName}`);
  }
  return message;
};
