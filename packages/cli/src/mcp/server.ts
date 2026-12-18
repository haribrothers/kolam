import { isKolamError } from "@kolamui/registry";
import { itemKind } from "@kolamui/schema";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { ServerSettings } from "./context";
import {
  addTool,
  applyThemeTool,
  auditTool,
  diffTool,
  getItemTool,
  getThemeTool,
  searchTool,
  ToolError,
  type ToolOutcome,
} from "./tools";

/** The tools that only read. */
export const readTools = [
  "kolam_search",
  "kolam_get_item",
  "kolam_diff",
  "kolam_audit",
  "kolam_get_theme",
] as const;
/** The tools that write files; `--read-only` leaves them out. */
export const writeTools = ["kolam_add", "kolam_apply_theme"] as const;

export interface KolamServerOptions extends ServerSettings {
  readOnly?: boolean;
}

function success(outcome: ToolOutcome): CallToolResult {
  const json = JSON.stringify(outcome.result, null, 2);
  const text = outcome.lines?.length ? `${outcome.lines.join("\n")}\n\n${json}` : json;
  return { content: [{ type: "text", text }], structuredContent: outcome.result };
}

function failure(error: unknown): CallToolResult {
  if (!isKolamError(error)) {
    const message = error instanceof Error ? error.message : String(error);
    return { isError: true, content: [{ type: "text", text: message }] };
  }
  const details = error instanceof ToolError ? error.details : {};
  const body = {
    error: {
      code: error.code,
      message: error.message,
      ...(error.fields ? { fields: error.fields } : {}),
      ...details,
    },
  };
  const lines =
    error instanceof ToolError && error.lines.length ? `${error.lines.join("\n")}\n` : "";
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: `${lines}${error.code}: ${error.message}\n\n${JSON.stringify(body, null, 2)}`,
      },
    ],
    structuredContent: body,
  };
}

const run =
  <I>(
    settings: ServerSettings,
    tool: (settings: ServerSettings, input: I) => Promise<ToolOutcome>,
  ) =>
  async (input: I): Promise<CallToolResult> => {
    try {
      return success(await tool(settings, input));
    } catch (error) {
      return failure(error);
    }
  };

/**
 * The Kolam MCP server for one project. Every call reads kolam.json and kolam.lock fresh, so the
 * agent always works with the project as it is now. With `readOnly`, the tools that write files
 * are not offered at all.
 */
export function createKolamServer(options: KolamServerOptions): McpServer {
  const settings: ServerSettings = {
    cwd: options.cwd,
    env: options.env,
    version: options.version,
    ...(options.registry ? { registry: options.registry } : {}),
    ...(options.verbose ? { verbose: true } : {}),
  };
  const server = new McpServer(
    { name: "kolam", version: options.version },
    {
      instructions:
        "Kolam components, blocks and themes for this project. Search before you add, read an item before you use it, and style with theme tokens instead of raw values. kolam_add follows kolam.json and never overwrites edited files without a choice.",
    },
  );
  const read = { readOnlyHint: true, destructiveHint: false, openWorldHint: true };

  server.registerTool(
    "kolam_search",
    {
      title: "Search Kolam",
      description:
        "Finds components, blocks, templates and themes by what they do, across every registry in kolam.json.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe("What the item should do, such as pricing monthly yearly switch."),
        kind: itemKind.optional().describe("Only items of this kind."),
      },
      annotations: read,
    },
    run(settings, searchTool),
  );

  server.registerTool(
    "kolam_get_item",
    {
      title: "Read an item",
      description:
        "Reads an item’s props, examples, dependencies, accessibility notes and, for an effect, its playground controls and named presets.",
      inputSchema: {
        name: z.string().min(1).describe("Item name, such as pricing-02 or @acme/data-card."),
        version: z.string().optional().describe("An exact version; the latest when left out."),
      },
      annotations: read,
    },
    run(settings, getItemTool),
  );

  server.registerTool(
    "kolam_diff",
    {
      title: "Compare with the registry",
      description: "Shows what changed between your copy of a file and the registry version.",
      inputSchema: {
        items: z
          .array(z.string().min(1))
          .optional()
          .describe("Installed item names; every installed item when left out."),
      },
      annotations: read,
    },
    run(settings, diffTool),
  );

  server.registerTool(
    "kolam_audit",
    {
      title: "Audit the project",
      description: "Finds hard-coded colours, missing labels and components you never use.",
      inputSchema: {
        path: z
          .string()
          .optional()
          .describe("A folder or file inside the project; the whole project when left out."),
      },
      annotations: { ...read, openWorldHint: false },
    },
    run(settings, auditTool),
  );

  server.registerTool(
    "kolam_get_theme",
    {
      title: "Read the theme",
      description: "Reads your theme and its current token values.",
      inputSchema: {
        themeId: z
          .string()
          .optional()
          .describe("A built-in theme id to read instead of the project's theme."),
      },
      annotations: { ...read, openWorldHint: false },
    },
    run(settings, getThemeTool),
  );

  if (options.readOnly) return server;

  server.registerTool(
    "kolam_add",
    {
      title: "Add items",
      description:
        "Runs kolam add with your settings and lists the files it changed. Never overwrites edited files without asking.",
      inputSchema: {
        items: z
          .array(z.string().min(1))
          .min(1)
          .describe("Item names from Kolam or a registry in kolam.json, such as pricing-02."),
        prefer: z
          .enum(["yours", "registry"])
          .optional()
          .describe("How to settle conflicts with local edits, once the person has chosen."),
        allowPackages: z
          .boolean()
          .optional()
          .describe("Install npm packages a non-Kolam registry asks for, once the person agreed."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    run(settings, addTool),
  );

  server.registerTool(
    "kolam_apply_theme",
    {
      title: "Apply a theme",
      description: "Applies a built-in theme to your CSS file.",
      inputSchema: {
        themeId: z.string().min(1).describe("A built-in theme id, such as peacock."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    run(settings, applyThemeTool),
  );

  return server;
}
