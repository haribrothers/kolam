import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { closeSessions, connect } from "./mcp-client";
import { cleanup, kolam, project, readJson } from "./support";

afterEach(async () => {
  await closeSessions();
  await cleanup();
});

const allTools = [
  "kolam_search",
  "kolam_get_item",
  "kolam_diff",
  "kolam_audit",
  "kolam_get_theme",
  "kolam_add",
  "kolam_apply_theme",
];
const readTools = allTools.slice(0, 5);
const npxKolam = { command: "npx", args: ["-y", "kolamui", "mcp"] };

async function setUp(): Promise<string> {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true }),
  );
  return dir;
}

describe("US-CLI-26 Start the Kolam MCP server", () => {
  it("is what npx -y kolamui mcp runs, and starts over stdio on the agent's first call", async () => {
    const pkg = await readJson(fileURLToPath(new URL("../../package.json", import.meta.url)));
    expect(pkg.name).toBe("kolamui");
    expect(pkg.bin.kolam).toBe("./dist/bin.js");
    const session = await connect(await setUp());
    const server = session.client.getServerVersion();
    expect(server).toMatchObject({ name: "kolam", version: pkg.version });
    expect(session.client.getServerCapabilities()?.tools).toBeDefined();
  });

  it("is set up in .mcp.json when Claude Code is picked in kolam init", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--ai", "claude-code"], { cwd: dir });
    expect(run.exitCode, run.stdout).toBe(0);
    expect(run.stdout).toMatch(/\.mcp\.json\s+Kolam MCP server\s+New/);
    expect(await readJson(path.join(dir, ".mcp.json"))).toEqual({
      mcpServers: { kolam: npxKolam },
    });
  });

  it("gives the other picked tools the files and snippets of the AI tool files table", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--ai", "cursor,vscode,windsurf,zed,other"], {
      cwd: dir,
    });
    expect(run.exitCode, run.stdout).toBe(0);
    expect(await readJson(path.join(dir, ".cursor/mcp.json"))).toEqual({
      mcpServers: { kolam: npxKolam },
    });
    expect(await readJson(path.join(dir, ".vscode/mcp.json"))).toEqual({
      servers: { kolam: { type: "stdio", ...npxKolam } },
    });
    await expect(readFile(path.join(dir, ".mcp.json"))).rejects.toThrow();
    // Windsurf and Zed keep MCP servers in global settings, so init prints what to paste.
    expect(run.stdout).toContain(
      "Windsurf: Kolam can't write Windsurf's mcp_config.json for you; paste this to add the MCP server:",
    );
    expect(run.stdout).toContain(
      "Zed: Kolam can't write Zed's settings.json for you; paste this to add the MCP server:",
    );
    expect(run.stdout).toContain('"context_servers": {');
    expect(run.stdout).toContain("Other: start the Kolam MCP server with this command:");
    expect(run.stdout).toContain("    npx -y kolamui mcp");
  });

  it("adds only the kolam entry to an MCP config that lists other servers", async () => {
    const dir = await project("next-app");
    const other = { command: "node", args: ["other-server.js"] };
    await writeFile(
      path.join(dir, ".mcp.json"),
      JSON.stringify({ mcpServers: { other }, note: "keep" }),
    );
    const run = await kolam(["init", "--yes", "--ai", "claude-code"], { cwd: dir });
    expect(run.stdout).toMatch(/\.mcp\.json\s+Kolam MCP server\s+Edited/);
    expect(await readJson(path.join(dir, ".mcp.json"))).toEqual({
      mcpServers: { other, kolam: npxKolam },
      note: "keep",
    });
  });

  it("offers exactly the seven Kolam tools", async () => {
    const session = await connect(await setUp());
    expect((await session.tools()).sort()).toEqual([...allTools].sort());
  });

  it("leaves out the two tools that write files with --read-only", async () => {
    const session = await connect(await setUp(), { args: ["--read-only"] });
    expect((await session.tools()).sort()).toEqual([...readTools].sort());
    const refused = await session.call("kolam_add", { items: ["button"] });
    expect(refused.isError).toBe(true);
  });

  it("tells the agent to run kolam init first when the folder has no kolam.json", async () => {
    const dir = await project("next-app");
    const session = await connect(dir);
    const inputs: Record<string, Record<string, unknown>> = {
      kolam_search: { query: "button" },
      kolam_get_item: { name: "button" },
      kolam_diff: {},
      kolam_audit: {},
      kolam_get_theme: {},
      kolam_add: { items: ["button"] },
      kolam_apply_theme: { themeId: "peacock" },
    };
    for (const [tool, input] of Object.entries(inputs)) {
      const result = await session.call(tool, input);
      expect(result.isError, tool).toBe(true);
      expect(result.text, tool).toContain("Run npx kolamui init first.");
    }
  });

  it("keeps stdout for the protocol: logs go to stderr", async () => {
    const session = await connect(await setUp(), { args: ["--verbose"] });
    expect(await session.tools()).toHaveLength(7);
    expect(session.stderr()).toContain("kolam MCP server");
  });

  it("uses tool names every MCP client accepts", async () => {
    const session = await connect(await setUp());
    for (const name of await session.tools()) expect(name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
  });
});
