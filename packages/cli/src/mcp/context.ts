import { randomUUID } from "node:crypto";
import type { Context } from "../context";
import type { Output } from "../output";

/** What the server was started with; every tool call runs in this project with these settings. */
export interface ServerSettings {
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
  version: string;
  /** `--registry`: another Kolam registry for alpha testing. */
  registry?: string;
  verbose?: boolean;
}

/** A context for one tool call and the warnings the call produced. */
export interface CallContext {
  ctx: Context;
  warnings: string[];
}

/**
 * Builds the context one tool call runs with. It never prompts (there is no terminal: stdin and
 * stdout carry the protocol), answers like `--yes`, keeps human output out of stdout, collects
 * warnings for the result, and gives the call its own run id for the registry requests it makes.
 */
export function callContext(settings: ServerSettings): CallContext {
  const warnings: string[] = [];
  let warned = 0;
  const log = (text: string) => {
    if (settings.verbose) process.stderr.write(`${text}\n`);
  };
  const out: Output = {
    json: true,
    line: (text = "") => log(text),
    ok: (text) => log(`✔ ${text}`),
    warn: (text) => {
      warned++;
      warnings.push(text);
      log(`! ${text}`);
    },
    fail: (text) => log(`✖ ${text}`),
    muted: (text) => text,
    bold: (text) => text,
    danger: (text) => text,
    caution: (text) => text,
    get warnings() {
      return warned;
    },
  };
  const ctx: Context = {
    cwd: settings.cwd,
    options: {
      yes: true,
      json: true,
      ...(settings.registry ? { registry: settings.registry } : {}),
      ...(settings.verbose ? { verbose: true } : {}),
    },
    out,
    env: settings.env,
    interactive: false,
    version: settings.version,
    runId: randomUUID(),
  };
  return { ctx, warnings };
}
