// A fresh fixture app per task, the local registry it installs from, and the steps and checks
// that run in it. Nothing here reaches the network: package managers are stand-ins and the
// registry is served from the staging build on this machine.
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { cliBin, importFromCli, repoRoot } from "./lib.mjs";

/** Runs a command and resolves with its exit code and output; never rejects. */
export function run(command, args, options) {
  return new Promise((resolve) => {
    execFile(
      command,
      args,
      { ...options, maxBuffer: 32 * 1024 * 1024 },
      (error, stdout, stderr) => {
        const code = error ? (typeof error.code === "number" ? error.code : 1) : 0;
        resolve({ exitCode: code, stdout: String(stdout), stderr: String(stderr) });
      },
    );
  });
}

/** Serves a built registry folder at http://127.0.0.1:<port>/r. */
export async function serveRegistry(dir) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const relative = path.normalize(decodeURIComponent(url.pathname).replace(/^\/r\//, ""));
    if (relative.startsWith("..")) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(path.join(dir, relative));
      const type = relative.endsWith(".json") ? "application/json" : "text/markdown";
      res.writeHead(200, { "content-type": type }).end(body);
    } catch {
      res.writeHead(404, { "content-type": "application/json" }).end("{}");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}/r`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

/** The staging registry, built first when it isn't there yet. */
export async function stagingRegistry() {
  const dir = path.join(repoRoot, "apps/site/public/r-staging");
  if (!existsSync(path.join(dir, "index.json"))) {
    const built = await run(
      process.execPath,
      [path.join(repoRoot, "packages/registry-build/bin/registry-build.mjs"), "--staging"],
      { cwd: repoRoot },
    );
    if (built.exitCode !== 0)
      throw new Error(`Building the staging registry failed:\n${built.stderr}`);
  }
  return serveRegistry(dir);
}

// The packages kolam init adds aren't installed offline; these declarations let the fixture
// type-check the helper that imports them.
const offlineTypes = `declare module "clsx" {
  export type ClassValue = string | number | bigint | boolean | null | undefined | ClassValue[] | Record<string, unknown>;
  export function clsx(...inputs: ClassValue[]): string;
  export default clsx;
}
declare module "tailwind-merge" {
  export function twMerge(...classes: string[]): string;
}
`;

/** A workspace: a copy of a fixture app, stand-in package managers and the registry URL. */
export async function createWorkspace(fixture, registryUrl) {
  const root = await mkdtemp(path.join(tmpdir(), `kolam-eval-${fixture}-`));
  const dir = path.join(root, "app");
  const source = path.join(repoRoot, "packages/testing/fixtures", fixture);
  await cp(source, dir, {
    recursive: true,
    filter: (file) =>
      !/(^|[\\/])(node_modules|\.next|dist)([\\/]|$)/.test(path.relative(source, file)),
  });
  await symlink(path.join(source, "node_modules"), path.join(dir, "node_modules"), "junction");
  await writeFile(path.join(dir, "kolam-eval-offline.d.ts"), offlineTypes);
  const bin = path.join(root, "bin");
  await mkdir(bin);
  for (const manager of ["npm", "pnpm", "yarn", "bun"]) {
    await writeFile(path.join(bin, manager), "#!/bin/sh\nexit 0\n");
    await chmod(path.join(bin, manager), 0o755);
    await writeFile(path.join(bin, `${manager}.cmd`), "@echo off\r\nexit /b 0\r\n");
  }
  const env = {
    ...process.env,
    CI: "1",
    NO_COLOR: "1",
    KOLAM_TELEMETRY: "0",
    KOLAM_REGISTRY_URL: registryUrl,
    PATH: `${bin}${path.delimiter}${process.env.PATH}`,
  };
  let mcp = null;
  const workspace = {
    dir,
    env,
    kolam: (args) => run(process.execPath, [cliBin, ...args], { cwd: dir, env }),
    async mcp() {
      if (mcp) return mcp;
      const { Client } = await importFromCli("@modelcontextprotocol/sdk/client/index.js");
      const { StdioClientTransport } = await importFromCli(
        "@modelcontextprotocol/sdk/client/stdio.js",
      );
      const client = new Client({ name: "kolam-skill-eval", version: "1.0.0" });
      await client.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: [cliBin, "mcp"],
          cwd: dir,
          env,
        }),
      );
      mcp = client;
      return client;
    },
    async callTool(name, args = {}) {
      const result = await (await workspace.mcp()).callTool({ name, arguments: args });
      return {
        isError: Boolean(result.isError),
        text: (result.content ?? []).map((part) => part.text ?? "").join("\n"),
        data: result.structuredContent ?? {},
      };
    },
    /** A path inside the project, or an error when it points outside. */
    inside(file) {
      const full = path.resolve(dir, file);
      const relative = path.relative(dir, full);
      if (relative.startsWith("..") || path.isAbsolute(relative)) {
        throw new Error(`${file} is outside the project.`);
      }
      return full;
    },
    async close() {
      if (mcp) await mcp.close();
      await rm(root, { recursive: true, force: true });
    },
  };
  return workspace;
}

/** Runs one scripted step: a kolam command, an MCP tool call, or a file write. */
export async function runStep(step, ws) {
  if (step.kolam) {
    const result = await ws.kolam(step.kolam);
    if (result.exitCode !== (step.exitCode ?? 0)) {
      throw new Error(
        `kolam ${step.kolam.join(" ")} exited ${result.exitCode}: ${result.stdout}${result.stderr}`,
      );
    }
    return;
  }
  if (step.mcp) {
    const result = await ws.callTool(step.mcp.tool, step.mcp.arguments ?? {});
    if (result.isError) throw new Error(`${step.mcp.tool} failed: ${result.text}`);
    return;
  }
  if (step.write) {
    const target = ws.inside(step.write.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, step.write.content);
    return;
  }
  throw new Error(`Unknown step ${JSON.stringify(step)}.`);
}

/** Runs one check; resolves with a failure message, or null when it passes. */
export async function runCheck(check, ws) {
  switch (check.type) {
    case "files-exist": {
      const missing = check.paths.filter((file) => !existsSync(ws.inside(file)));
      return missing.length > 0 ? `missing ${missing.join(", ")}` : null;
    }
    case "file-contains": {
      const text = await readFile(ws.inside(check.path), "utf8").catch(() => null);
      if (text === null) return `missing ${check.path}`;
      return text.includes(check.text) ? null : `${check.path} doesn't contain ${check.text}`;
    }
    case "doctor": {
      const result = await ws.kolam(["doctor"]);
      return result.exitCode === 0 ? null : `kolam doctor failed:\n${result.stdout}`;
    }
    case "no-raw-colours":
    case "no-missing-labels": {
      const kind = check.type === "no-raw-colours" ? "raw-colour" : "missing-label";
      const audit = await ws.callTool("kolam_audit", {});
      if (audit.isError) return `kolam_audit failed: ${audit.text}`;
      const found = (audit.data.issues ?? []).filter((issue) => issue.kind === kind);
      return found.length === 0
        ? null
        : found.map((issue) => `${issue.file}:${issue.line} ${issue.message}`).join("; ");
    }
    case "tests": {
      // The fixture's own check: a full type-check of the project.
      // Through node, so it runs the same on Windows, where .bin holds .cmd shims.
      const tsc = path.join(ws.dir, "node_modules/typescript/bin/tsc");
      const result = await run(process.execPath, [tsc, "--noEmit", "-p", "."], {
        cwd: ws.dir,
        env: ws.env,
      });
      return result.exitCode === 0 ? null : `type-check failed:\n${result.stdout}${result.stderr}`;
    }
    default:
      return `unknown check ${check.type}`;
  }
}
