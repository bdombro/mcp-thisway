/** Authentication method (`user_key` is a CLI key bound to a user). */
export type AuthMethod = "session" | "api_key" | "user_key";

export interface Principal {
  organizationId: string;
  userId: string | null;
  apiKeyId: string | null;
  authMethod: AuthMethod;
}
