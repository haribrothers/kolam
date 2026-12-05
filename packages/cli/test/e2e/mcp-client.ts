import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { bin } from "./support";

export interface ToolResult {
  isError: boolean;
  /** The text the agent reads. */
  text: string;
  /** The structured result (or `{ error }` on failure). */
  data: Record<string, unknown>;
}

export interface Session {
  client: Client;
  call(name: string, args?: Record<string, unknown>): Promise<ToolResult>;
  tools(): Promise<string[]>;
  /** Package manager commands the server started, such as "npm install clsx". */
  installs(): Promise<string[]>;
  stderr(): string;
  close(): Promise<void>;
}

const open: Session[] = [];
const folders: string[] = [];

/** Closes every server the test started. */
export async function closeSessions(): Promise<void> {
  for (const session of open.splice(0)) await session.close();
  for (const dir of folders.splice(0)) await rm(dir, { recursive: true, force: true });
}

/**
 * Starts `kolam mcp` from the built CLI in `cwd` and connects an MCP client to it over stdio, the
 * way a coding agent does. Package managers are replaced by a stand-in that records its arguments.
 */
export async function connect(
  cwd: string,
  options: { args?: string[]; env?: Record<string, string> } = {},
): Promise<Session> {
  const fake = await mkdtemp(path.join(tmpdir(), "kolam-mcp-pm-"));
  folders.push(fake);
  const log = path.join(fake, "log");
  await writeFile(log, "");
  for (const manager of ["npm", "pnpm", "yarn", "bun"]) {
    const file = path.join(fake, manager);
    await writeFile(file, `#!/bin/sh\necho "${manager} $*" >> "${log}"\nexit 0\n`);
    await chmod(file, 0o755);
    await writeFile(`${file}.cmd`, `@echo off\r\necho ${manager} %*>> "${log}"\r\nexit /b 0\r\n`);
  }
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) if (value !== undefined) env[key] = value;
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [bin, "mcp", ...(options.args ?? [])],
    cwd,
    env: {
      ...env,
      CI: "1",
      NO_COLOR: "1",
      PATH: `${fake}${path.delimiter}${process.env.PATH}`,
      ...options.env,
    },
    stderr: "pipe",
  });
  let errors = "";
  transport.stderr?.on("data", (chunk: Buffer) => {
    errors += chunk.toString("utf8");
  });
  const client = new Client({ name: "kolam-test", version: "1.0.0" });
  await client.connect(transport);
  const session: Session = {
    client,
    async call(name, args = {}) {
      const result = await client.callTool({ name, arguments: args });
      const content = (result.content as { type: string; text?: string }[]) ?? [];
      return {
        isError: Boolean(result.isError),
        text: content.map((part) => part.text ?? "").join("\n"),
        data: (result.structuredContent as Record<string, unknown>) ?? {},
      };
    },
    async tools() {
      return (await client.listTools()).tools.map((tool) => tool.name);
    },
    async installs() {
      return (await readFile(log, "utf8"))
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    },
    stderr: () => errors,
    close: () => client.close(),
  };
  open.push(session);
  return session;
}
