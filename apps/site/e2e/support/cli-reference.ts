import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export interface CliReferenceData {
  version: string;
  globalOptions: { long: string; flags: string }[];
  commands: { name: string; usage: string; description: string; group: boolean }[];
  mcpTools: { name: string; description: string; readOnly: boolean }[];
  aiTools: {
    id: string;
    label: string;
    setup: { kind: string; path?: string; where?: string };
    quickest: { kind: string; command?: string; steps?: string[]; note: string };
  }[];
  skill: { command: string; output: string; note: string };
}

/** What the CLI build wrote about its own commands, tools and agent setups. */
export function cliReference(): CliReferenceData {
  const file = fileURLToPath(
    new URL("../../../../packages/cli/dist/reference.json", import.meta.url),
  );
  return JSON.parse(readFileSync(file, "utf8")) as CliReferenceData;
}
