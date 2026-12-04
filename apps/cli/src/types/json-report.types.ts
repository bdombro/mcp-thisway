import type { DoctorCheck } from "@/types/doctor.types";
import type { McpTargetDirs } from "@/types/mcp-target.types";

export type NativeMemoryState = "off" | "on" | "manual" | "n/a" | "error";

export interface AgentSpec {
  id: string;
  name: string;
  detect: string[];
  command?: string;
  mcpFile?: string;
  mcpFormat?: "json" | "toml";
}

export interface AgentReportInput {
  home: string;
  which: (command: string) => string | null;
  dirs?: McpTargetDirs;
}

export interface AgentReport {
  id: string;
  name: string;
  detected: boolean;
  mcpSupported: boolean;
  mcpRegistered: boolean;
  nativeMemory: NativeMemoryState;
  message: string | null;
  keyName: string | null;
}

export interface DoctorCheckReport {
  kind: string;
  status: DoctorCheck["status"];
  label: string;
  details: string[];
  fix: string | null;
  paths: string[];
}

export interface ConnectReport {
  /** Subcommand identifier. */
  command: "connect";
  /** Target Toolway server base URL. */
  url: string;
  /** Per-agent detection and registration status. */
  agents: AgentReport[];
}

export interface DoctorReport {
  /** Subcommand identifier. */
  command: "doctor";
  /** Count of non-passing diagnostic checks. */
  warnings: number;
  /** Per-agent detection and registration status. */
  agents: AgentReport[];
  /** Environment and connectivity diagnostic checks. */
  checks: DoctorCheckReport[];
}

export interface MigrateReport {
  /** Subcommand identifier. */
  command: "migrate";
  /** Whether the migration payload was sent to the server. */
  sent: boolean;
  /** Target organization display name. */
  organizationName: string;
  /** Counts of newly imported items by category. */
  imported: { sources: number; connected: number; memories: number; skills: number };
  /** Names of items skipped during import. */
  skipped: { sources: string[]; memories: string[]; skills: string[] };
  /** Names of items that matched existing server state. */
  unchanged: { memories: string[]; skills: string[] };
  /** Sources awaiting interactive OAuth login. */
  pendingLogins: string[];
  /** Browser URL to complete pending OAuth logins, or null when none are pending. */
  reconnectUrl: string | null;
  /** Number of macOS keychain prompts triggered during migration. */
  keychainPrompts: number;
  /** Summary of local config files moved to the archive directory. */
  archived: { path: string | null; moved: number; kept: string[] };
  /** Per-agent detection and registration status. */
  agents: AgentReport[];
  /** Environment and connectivity diagnostic checks. */
  checks: DoctorCheckReport[];
}

export interface PushReport {
  /** Subcommand identifier. */
  command: "push";
  /** Counts of newly imported items by category. */
  imported: { memories: number; skills: number };
  /** Names of items that matched existing server state. */
  unchanged: { memories: string[]; skills: string[] };
  /** Names of items skipped during push. */
  skipped: { memories: string[]; skills: string[] };
}

export interface JsonFailure {
  /** Machine-readable error code and human-readable message. */
  error: {
    /** Stable catalog error code. */
    code: string;
    /** Human-readable error description. */
    message: string;
  };
}

export interface SetupReport {
  /** Subcommand identifier. */
  command: "setup";
  /** Target Toolway server base URL. */
  url: string;
  /** Target organization display name. */
  organizationName: string;
  /** Whether the user completed authentication. */
  signedIn: boolean;
  /** Counts of newly imported items by category. */
  imported: MigrateReport["imported"];
  /** Sources awaiting interactive OAuth login. */
  pendingLogins: string[];
  /** Browser URL to complete pending OAuth logins, or null when none are pending. */
  reconnectUrl: string | null;
  /** Number of instruction files installed. */
  instructions: number;
  /** Count of non-passing diagnostic checks. */
  warnings: number;
  /** Per-agent detection and registration status. */
  agents: AgentReport[];
  /** Environment and connectivity diagnostic checks. */
  checks: DoctorCheckReport[];
  /** Suggested next command or action for the user. */
  next: string;
}
