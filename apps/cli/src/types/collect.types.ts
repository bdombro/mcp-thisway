import type { ImportedMemoryInput, ImportedSkillInput } from "@toolway/shared";

export interface CollectLine {
  agent: string;
  kind: "memories" | "skills" | "instructions";
  added: number;
  found: number;
  path: string;
}

export interface CollectedContext {
  memories: ImportedMemoryInput[];
  skills: ImportedSkillInput[];
  lines: CollectLine[];
}
