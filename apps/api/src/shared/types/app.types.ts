import type { AuthUser, OrganizationRole } from "@toolway/shared";
import type { AuthMethod } from "@/modules/auth/types/auth.types";

export interface AppEnv {
  Variables: {
    organizationId: string;
    userId: string | null;
    apiKeyId: string | null;
    authMethod: AuthMethod;
    role: OrganizationRole | null;
  };
}

export interface AccountEnv {
  Variables: {
    user: AuthUser;
    userId: string;
    sessionOrganizationId: string | null;
  };
}

export interface SessionEnv {
  Variables: AccountEnv["Variables"] & {
    organizationId: string;
    /** Presenting API key ID when authenticated via a user key, or null for browser sessions. */
    apiKeyId: string | null;
    /** Authentication method used for the request (session or user_key). */
    authMethod: AuthMethod;
    role: OrganizationRole | null;
  };
}
