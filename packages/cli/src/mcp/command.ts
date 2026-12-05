import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import type { Context } from "../context";
import { createKolamServer } from "./server";

export interface McpOptions {
  readOnly?: boolean;
}

/**
 * `kolam mcp`: serves the Kolam tools over stdio for the project in the current folder until the
 * client disconnects. stdout carries only the protocol; anything for people goes to stderr.
 */
export async function mcp(ctx: Context, options: McpOptions): Promise<unknown> {
  const server = createKolamServer({
    cwd: ctx.cwd,
    env: ctx.env,
    version: ctx.version,
    ...(ctx.options.registry ? { registry: ctx.options.registry } : {}),
    ...(ctx.options.verbose ? { verbose: true } : {}),
    ...(options.readOnly ? { readOnly: true } : {}),
  });
  const transport = new StdioServerTransport();
  const closed = new Promise<void>((resolve) => {
    server.server.onclose = () => resolve();
    process.stdin.once("end", () => {
      void server.close();
    });
  });
  await server.connect(transport);
  if (ctx.options.verbose) {
    process.stderr.write(
      `kolam MCP server ${ctx.version} on stdio for ${ctx.cwd}${options.readOnly ? " (read-only)" : ""}\n`,
    );
  }
  await closed;
  return undefined;
}
