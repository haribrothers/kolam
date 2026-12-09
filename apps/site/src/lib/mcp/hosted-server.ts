import {
  fetchItem,
  type ItemFile,
  isKolamError,
  itemDocs,
  itemResult,
  KolamError,
  metadataOnlyResult,
  planItemFilesWith,
  type RegistryConfig,
  registryIndexUrl,
  searchEntries,
  selectFiles,
  selectPackages,
} from "@kolamui/registry";
import { itemKind, kolamJson, type RegistryIndexEntry, registryIndex } from "@kolamui/schema";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type {
  JsonSchemaValidator,
  jsonSchemaValidator,
} from "@modelcontextprotocol/sdk/validation";
import { z } from "../zod.ts";

/** The only tools the endpoint offers without a token; both read the public registry. */
export const hostedTools = ["kolam_search", "kolam_get_item"] as const;

export interface HostedServerOptions {
  /** The public registry: item files under `<baseUrl>/<name>.json`, the index beside them. */
  registry: RegistryConfig;
  /** How registry files are fetched (on the Worker, straight from the static assets). */
  fetch: typeof fetch;
  version: string;
}

/**
 * Where files go for `kolam_get_item` when there is no project to read: a project set up with
 * every default (`@/*` pointing at the project root).
 */
const defaultProject = kolamJson.parse({ tailwind: { css: "app/globals.css" } });
const defaultPaths = { "@/*": ["./*"] };

/** The server never asks the client for input, so it compiles no JSON Schemas. */
const noValidation: jsonSchemaValidator = {
  getValidator<T>(): JsonSchemaValidator<T> {
    return (input) => ({ valid: true, data: input as T, errorMessage: undefined });
  },
};

function success(result: object): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    structuredContent: result as Record<string, unknown>,
  };
}

/** A failed call as an error result whose content is `{ error: { code, message, fields? } }`. */
export function failure(error: unknown): CallToolResult {
  const known = isKolamError(error)
    ? error
    : new KolamError("E_REGISTRY", "The registry returned something unexpected. Try again.");
  const body = {
    error: {
      code: known.code,
      message: known.message,
      ...(known.fields ? { fields: known.fields } : {}),
    },
  };
  return {
    isError: true,
    content: [
      { type: "text", text: `${known.code}: ${known.message}\n\n${JSON.stringify(body, null, 2)}` },
    ],
    structuredContent: body,
  };
}

const wrap =
  <I>(tool: (input: I) => Promise<object>) =>
  async (input: I): Promise<CallToolResult> => {
    try {
      return success(await tool(input));
    } catch (error) {
      return failure(error);
    }
  };

async function readIndex(options: HostedServerOptions): Promise<RegistryIndexEntry[]> {
  const url = registryIndexUrl(options.registry);
  let response: Response;
  try {
    response = await options.fetch(url, { headers: options.registry.headers });
  } catch {
    throw new KolamError("E_REGISTRY", `Couldn’t reach the registry at ${url}.`);
  }
  if (!response.ok) throw new KolamError("E_REGISTRY", `Couldn’t reach the registry at ${url}.`);
  const parsed = registryIndex.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    throw new KolamError("E_REGISTRY", `${url} didn't return a valid Kolam index.`);
  }
  return parsed.data.items;
}

/** A request's registry settings with its own run id, so every call is counted on its own. */
function forCall(options: HostedServerOptions): HostedServerOptions {
  return {
    ...options,
    registry: {
      ...options.registry,
      headers: { ...options.registry.headers, "X-Kolam-Run": crypto.randomUUID() },
    },
  };
}

async function search(options: HostedServerOptions, input: { query: string; kind?: string }) {
  // Checks the query before any registry request.
  searchEntries([], input.query);
  const entries = await readIndex(options);
  return searchEntries([{ name: "kolam", entries }], input.query, input.kind);
}

async function getItem(options: HostedServerOptions, input: { name: string; version?: string }) {
  if (input.name.startsWith("@") || input.name.includes("/") || input.name.includes(":")) {
    throw new KolamError(
      "E_NOT_FOUND",
      `${input.name} isn't in Kolam's public registry. Run kolam mcp in your project to read items from other registries.`,
    );
  }
  const entries = await readIndex(options);
  const entry = entries.find((candidate) => candidate.name === input.name);
  // Pro items are listed in the public index, but their files need a licence.
  if (entry?.pro) return metadataOnlyResult(entry, "kolam");
  const item = await fetchItem(options.registry, input.name, {
    version: input.version,
    fetch: options.fetch,
  });
  const docs = await itemDocs(item, options.registry, options.fetch);
  // Planned files come in the order of the files selected for the project's primitives.
  const built = selectFiles(item, defaultProject);
  const files: ItemFile[] = planItemFilesWith(item, "/project", defaultProject, defaultPaths).map(
    (file, i) =>
      built[i]?.encoding === "base64"
        ? { path: file.path, encoding: "base64" }
        : { path: file.path, content: new TextDecoder().decode(file.content) },
  );
  return itemResult(item, {
    id: item.name,
    registry: "kolam",
    packages: selectPackages(item, defaultProject),
    files,
    docs,
  });
}

/**
 * The hosted, read-only Kolam MCP server: `kolam_search` and `kolam_get_item` over Kolam's public
 * registry, with the same result shapes as `kolam mcp`. It never reads or writes anyone's files.
 */
export function createHostedServer(options: HostedServerOptions): McpServer {
  const server = new McpServer(
    { name: "kolam", version: options.version },
    {
      instructions:
        "Kolam's public registry of components, blocks and themes, read-only. Search before you read an item, and install items with the command each result gives. Run kolam mcp in a project to add items with its kolam.json.",
      // Elicitation is never used, so no JSON Schema validator is compiled.
      jsonSchemaValidator: noValidation,
    },
  );
  const read = { readOnlyHint: true, destructiveHint: false, openWorldHint: true };

  server.registerTool(
    "kolam_search",
    {
      title: "Search Kolam",
      description:
        "Finds components, blocks, templates and themes in Kolam's public registry by what they do.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe("What the item should do, such as pricing monthly yearly switch."),
        kind: itemKind.optional().describe("Only items of this kind."),
      },
      annotations: read,
    },
    wrap((input: { query: string; kind?: string }) => search(forCall(options), input)),
  );

  server.registerTool(
    "kolam_get_item",
    {
      title: "Read an item",
      description:
        "Reads an item’s props, examples, dependencies, accessibility notes and, for an effect, its playground controls.",
      inputSchema: {
        name: z.string().min(1).describe("Item name, such as pricing-02."),
        version: z.string().optional().describe("An exact version; the latest when left out."),
      },
      annotations: read,
    },
    wrap((input: { name: string; version?: string }) => getItem(forCall(options), input)),
  );

  return server;
}
