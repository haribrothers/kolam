// How the "AI & MCP" page shows each agent tool's setup. The tools, their config files and their
// commands come from the CLI's own definitions (`kolamui/reference.json`); these helpers only shape
// them for the page and its Markdown.

/** Where a tool keeps its MCP servers: a project file Kolam writes, or a snippet to paste. */
export type ClientSetup =
  | { kind: "file"; path: string; key: string; entry: { args: string[] } & Record<string, unknown> }
  | { kind: "snippet"; where: string; snippet: string };

/** The quickest way to connect a tool by hand: one command, or steps in its settings. */
export type ClientQuickest =
  | { kind: "command"; command: string; output?: string; note: string }
  | { kind: "steps"; steps: string[]; note: string };

export interface ClientTab {
  id: string;
  label: string;
  setup: ClientSetup;
  quickest: ClientQuickest;
}

export interface ToolCard {
  name: string;
  description: string;
  readOnly: boolean;
}

/** The flag that starts the server without the tools that write files. */
export const readOnlyFlag = "--read-only";

/** The hosted endpoint, for tools that only connect over HTTP. */
export const hostedEndpoint = "https://kolamui.com/mcp";

/**
 * Adds `--read-only` after the server's `mcp` when read-only mode is on: in JSON args
 * (`"mcp"` → `"mcp", "--read-only"`) or at the last `mcp` of a command line.
 */
export function withReadOnly(text: string, on: boolean): string {
  if (!on) return text;
  if (text.includes('"mcp"')) {
    return text.replace(/"mcp"(?![\s\S]*"mcp")/, (match) => {
      const indent = /\n(\s*)"mcp"(?![\s\S]*"mcp")/.exec(text)?.[1];
      return indent === undefined
        ? `${match}, "${readOnlyFlag}"`
        : `${match},\n${indent}"${readOnlyFlag}"`;
    });
  }
  return text.replace(/\bmcp\b(?!.*\bmcp\b)/, `mcp ${readOnlyFlag}`);
}

/** The file (or settings screen) a tool's server entry goes in, and the entry itself. */
export function clientConfig(
  setup: ClientSetup,
  readOnly: boolean,
): { where: string; text: string; json: boolean } {
  if (setup.kind === "snippet") {
    return {
      where: setup.where,
      text: withReadOnly(setup.snippet, readOnly),
      json: setup.snippet.trimStart().startsWith("{"),
    };
  }
  const entry = {
    ...setup.entry,
    args: readOnly ? [...setup.entry.args, readOnlyFlag] : setup.entry.args,
  };
  return {
    where: setup.path,
    text: JSON.stringify({ [setup.key]: { kolam: entry } }, null, 2),
    json: true,
  };
}

/** The "Quickest" terminal lines of a tool that connects with one command. */
export function quickestLines(
  quickest: Extract<ClientQuickest, { kind: "command" }>,
  readOnly: boolean,
): string {
  return [
    `$ ${withReadOnly(quickest.command, readOnly)}`,
    ...(quickest.output ? [`✔ ${quickest.output}`] : []),
  ].join("\n");
}

/** What the agent skill teaches, as the page lists it. */
export const skillTeaches: readonly string[] = [
  "The kolam CLI commands and when to use them",
  "Theme tokens instead of raw colours and sizes",
  "Base UI or Radix, and how they differ",
  "Reading and respecting kolam.json",
  "The MCP tools and what each one does",
];
