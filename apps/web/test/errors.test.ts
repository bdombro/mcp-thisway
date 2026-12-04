import { afterAll, expect, mock, test } from "bun:test";
import { appError } from "@toolway/shared";
import { ApiError } from "../src/lib/api-client";

let locale: "en" | "pt-BR" = "en";
mock.module("../src/lib/i18n/locale", () => ({
  getLocale: () => locale,
  setLocale: (next: "en" | "pt-BR") => {
    locale = next;
  },
  useLocale: () => locale,
  LOCALES: ["pt-BR", "en"],
}));
mock.module("../src/lib/query-client", () => ({ queryClient: { invalidateQueries: () => {} } }));
const messages: string[] = [];
mock.module("../src/lib/toast", () => ({ toast: (message: string) => messages.push(message) }));

const originalChannel = Object.getOwnPropertyDescriptor(globalThis, "BroadcastChannel");
let notify: ((event: MessageEvent<{ name: string; error?: string }>) => void) | undefined;
Object.defineProperty(globalThis, "BroadcastChannel", {
  configurable: true,
  value: class {
    addEventListener(_type: string, callback: NonNullable<typeof notify>) {
      notify = callback;
    }
  },
});
afterAll(() => {
  if (originalChannel) Object.defineProperty(globalThis, "BroadcastChannel", originalChannel);
  else Reflect.deleteProperty(globalThis, "BroadcastChannel");
});

const { translateError, translateMessage } = await import("../src/lib/i18n/errors");
const { translateAuthError } = await import("../src/modules/auth/utils/translate-auth-error");
await import("../src/lib/oauth-tab");

test("translates English API errors and validation messages to the selected locale", () => {
  const error = new ApiError(appError("SOURCE_NOT_FOUND"));
  const validation = "Use lowercase letters, numbers and hyphens";
  locale = "en";
  expect(translateError(error)).toBe("Connection not found.");
  expect(translateMessage(validation)).toBe(validation);

  locale = "pt-BR";
  expect(translateError(error)).toBe("Conexão não encontrada.");
  expect(translateMessage(validation)).toBe("Use letras minúsculas, números e hífen");
  expect(translateMessage("Invalid name or photo. The photo must be an image of at most 400 KB.")).toBe(
    "Nome ou foto inválidos. A foto precisa ser uma imagem de até 400 KB.",
  );
  expect(translateMessage("Unknown upstream error")).toBe("Unknown upstream error");
});

test("translates English authentication errors to the selected locale", () => {
  const message = "Sign-ups are closed. Ask whoever runs this Toolway for access.";
  locale = "en";
  expect(translateAuthError(message)).toBe(message);
  locale = "pt-BR";
  expect(translateAuthError(message)).toBe("Os cadastros estão fechados. Peça acesso a quem administra este Toolway.");
});

test("OAuth completion notifications use the selected language", () => {
  const event = new MessageEvent("message", { data: { name: "Slack", error: "Access denied" } });
  locale = "en";
  notify?.(event);
  expect(messages.pop()).toBe("Slack sign-in failed: Access denied");
  locale = "pt-BR";
  notify?.(event);
  expect(messages.pop()).toBe("O login de Slack falhou: Access denied");
});
