import { randomUUID } from "node:crypto";
import path from "node:path";
import { createOutput, type Output } from "./output";
import { cliVersion } from "./version";

/** Flags every command accepts. */
export interface GlobalOptions {
  cwd?: string;
  json?: boolean;
  yes?: boolean;
  strict?: boolean;
  verbose?: boolean;
  registry?: string;
}

/** What a command runs with: the project folder, how to talk to the user, and the environment. */
export interface Context {
  readonly cwd: string;
  readonly options: GlobalOptions;
  readonly out: Output;
  readonly env: Readonly<Record<string, string | undefined>>;
  /** Prompts are allowed only when stdin and stdout are terminals and CI is unset. */
  readonly interactive: boolean;
  readonly version: string;
  /** Sent as X-Kolam-Run with every registry request of this run (or of one MCP tool call). */
  readonly runId?: string;
}

export interface ContextOverrides {
  env?: Readonly<Record<string, string | undefined>>;
  stdinIsTTY?: boolean;
  stdoutIsTTY?: boolean;
}

export function createContext(options: GlobalOptions, overrides: ContextOverrides = {}): Context {
  const env = overrides.env ?? process.env;
  const stdinTTY = overrides.stdinIsTTY ?? Boolean(process.stdin.isTTY);
  const stdoutTTY = overrides.stdoutIsTTY ?? Boolean(process.stdout.isTTY);
  return {
    cwd: path.resolve(options.cwd ?? "."),
    options,
    out: createOutput({ json: Boolean(options.json), env }),
    env,
    interactive: stdinTTY && stdoutTTY && !env.CI && !options.json,
    version: cliVersion(),
    runId: randomUUID(),
  };
}
