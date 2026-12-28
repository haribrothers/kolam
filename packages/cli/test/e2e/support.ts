import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyFixture, type FixtureName } from "@internal/testing/fixtures";
import { buildRegistry, writeRegistry } from "@kolamui/registry";
import { execa } from "execa";

export const bin = fileURLToPath(new URL("../../dist/bin.js", import.meta.url));

const cleanups: (() => Promise<void>)[] = [];
export async function cleanup(): Promise<void> {
  for (const fn of cleanups.splice(0)) await fn();
}

async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), prefix));
  // A preview that has just been stopped may still write its last file, so a full folder is tried again.
  cleanups.push(() => rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  return dir;
}

/** A copy of a fixture app, or a folder with the given files. */
export async function project(source: FixtureName | Record<string, string>): Promise<string> {
  if (typeof source === "string") {
    const copy = await copyFixture(source);
    cleanups.push(copy.cleanup);
    return copy.dir;
  }
  const dir = await tempDir("kolam-project-");
  for (const [file, content] of Object.entries(source)) {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), content);
  }
  return dir;
}

export interface Run {
  exitCode: number;
  stdout: string;
  stderr: string;
  /** Package manager commands the run started, such as "npm install clsx". */
  installs: string[];
}

/**
 * Runs the built `kolam` binary in `cwd`. A stand-in for every package manager records what it
 * was asked to install and exits with `installExit`.
 */
export async function kolam(
  args: string[],
  options: { cwd: string; env?: Record<string, string | undefined>; installExit?: number },
): Promise<Run> {
  const fake = await tempDir("kolam-pm-");
  const log = path.join(fake, "log");
  await writeFile(log, "");
  for (const manager of ["npm", "pnpm", "yarn", "bun"]) {
    const file = path.join(fake, manager);
    await writeFile(
      file,
      `#!/bin/sh\necho "${manager} $*" >> "${log}"\nexit ${options.installExit ?? 0}\n`,
    );
    await chmod(file, 0o755);
    // Windows runs the .cmd file a command name resolves to.
    await writeFile(
      `${file}.cmd`,
      `@echo off\r\necho ${manager} %*>> "${log}"\r\nexit /b ${options.installExit ?? 0}\r\n`,
    );
  }
  const env: Record<string, string | undefined> = {
    CI: "1",
    NO_COLOR: "1",
    PATH: `${fake}${path.delimiter}${process.env.PATH}`,
    ...options.env,
  };
  // Windows treats names that differ only in case as one and may keep the outer one, so leave it out.
  const set = new Set(Object.keys(env).map((name) => name.toLowerCase()));
  const outer = Object.entries(process.env).filter(([name]) => !set.has(name.toLowerCase()));
  const result = await execa("node", [bin, ...args], {
    cwd: options.cwd,
    reject: false,
    env: { ...Object.fromEntries(outer), ...env },
    extendEnv: false,
  });
  const installs = (await readFile(log, "utf8"))
    .split(/\r?\n/)
    // Windows echoes the quotes round a version, which npm itself never sees.
    .map((line) => line.trim().replaceAll('"', ""))
    .filter(Boolean);
  return {
    exitCode: result.exitCode ?? 1,
    stdout: String(result.stdout),
    stderr: String(result.stderr),
    installs,
  };
}

export interface TestItem {
  name: string;
  kind?:
    | "component"
    | "block"
    | "template"
    | "hook"
    | "lib"
    | "skill"
    | "theme"
    | "motion-preset"
    | "effect";
  /** For a motion preset: the form it plays with reduced motion. */
  reduced?: "fade" | "none";
  /** For an effect: the data-slot hooks it finds components by. */
  targets?: string[];
  /** For an effect: what it does with reduced motion. */
  reducedMotion?: string;
  /** For an effect: the engines it needs. */
  engines?: ("chromium" | "gecko" | "webkit")[];
  title?: string;
  summary?: string;
  /** Served as `<name>.md` next to the item JSON. */
  docs?: string;
  version?: string;
  status?: "internal" | "preview" | "stable" | "deprecated";
  deprecatedBy?: string;
  uses?: string[];
  packages?: string[];
  primitives?: ("base-ui" | "radix")[];
  primitivePackages?: Record<string, string[]>;
  /** Source path under registry/ → content. The first is the main file. */
  files: Record<string, string>;
  radixFiles?: Record<string, string>;
  /** For a template: each framework's files by folder, as `{ app: { "page.tsx": … } }`. */
  next?: { app: Record<string, string> };
  vite?: {
    pages: Record<string, string>;
    routes: string;
    components?: Record<string, string>;
  };
  target?: string;
  meta?: Record<string, unknown>;
}

export interface TestRegistry {
  url: string;
  /** Builds and serves newer versions of items; the older versioned files stay. */
  publish(items: TestItem[]): Promise<void>;
  /** Requests the server saw: path, the Authorization header and the X-Kolam-Run header. */
  requests: { path: string; authorization: string | undefined; run?: string | undefined }[];
  /** Replace a served item's JSON before it is sent. */
  tamper(name: string, change: (item: Record<string, unknown>) => void): void;
}

/** A template's framework files as the registry build writes them: globs with a target each. */
function templateVariants({ name, next, vite }: TestItem) {
  const root = `registry/templates/${name}`;
  const sources: Record<string, string> = {};
  const put = (folder: string, files: Record<string, string>) => {
    for (const [file, content] of Object.entries(files)) {
      sources[`${root}/${folder}/${file}`] = content;
    }
  };
  if (next) put("next/app", next.app);
  if (vite) {
    put("vite/pages", vite.pages);
    if (vite.components) put("vite/components", vite.components);
    put("vite", { "routes.tsx": vite.routes });
  }
  const manifest = {
    ...(next ? { next: { files: [{ path: `${root}/next/app/**/*`, target: "app" }] } } : {}),
    ...(vite
      ? {
          vite: {
            files: [
              { path: `${root}/vite/pages/**/*`, target: "pages" },
              { path: `${root}/vite/routes.tsx`, target: "routes" },
              ...(vite.components
                ? [{ path: `${root}/vite/components/**/*`, target: "components" }]
                : []),
            ],
          },
        }
      : {}),
  };
  return { sources, manifest };
}

/** Builds items with the real registry build and serves them over HTTP, optionally behind a token. */
export async function registry(
  items: TestItem[],
  options: { token?: string } = {},
): Promise<TestRegistry> {
  const root = await tempDir("kolam-registry-src-");
  const out = await tempDir("kolam-registry-out-");
  const manifestItems = [];
  for (const item of items) {
    const variants = templateVariants(item);
    const sources = { ...item.files, ...item.radixFiles, ...variants.sources };
    for (const [file, content] of Object.entries(sources)) {
      await mkdir(path.dirname(path.join(root, file)), { recursive: true });
      await writeFile(path.join(root, file), content);
    }
    manifestItems.push({
      name: item.name,
      kind: item.kind ?? "component",
      version: item.version ?? "1.0.0",
      title: item.title ?? item.name,
      ...(item.summary ? { summary: item.summary } : {}),
      status: item.status ?? "stable",
      ...(item.deprecatedBy ? { deprecatedBy: item.deprecatedBy } : {}),
      ...(item.uses ? { uses: item.uses } : {}),
      ...(item.packages ? { packages: item.packages } : {}),
      ...(item.primitives ? { primitives: item.primitives } : {}),
      ...(item.primitivePackages ? { primitivePackages: item.primitivePackages } : {}),
      ...(item.meta ? { meta: item.meta } : {}),
      ...(item.reduced ? { reduced: item.reduced } : {}),
      ...(item.targets ? { targets: item.targets } : {}),
      ...(item.reducedMotion ? { reducedMotion: item.reducedMotion } : {}),
      ...(item.engines ? { engines: item.engines } : {}),
      files: Object.keys(item.files).map((file) =>
        item.target ? { path: file, target: item.target } : file,
      ),
      ...(item.next || item.vite ? { variants: variants.manifest } : {}),
      ...(item.radixFiles ? { variants: { radix: { files: Object.keys(item.radixFiles) } } } : {}),
    });
  }
  const result = await buildRegistry(
    { name: "test", items: manifestItems },
    { root, staging: true, externalUses: true },
  );
  await writeRegistry(path.join(out, "r"), result);
  for (const item of items) {
    if (item.docs) await writeFile(path.join(out, "r", `${item.name}.md`), item.docs);
  }
  const publish = async (newer: TestItem[]) => {
    const next = await registry(newer);
    for (const item of newer) {
      const latest = await (await fetch(`${next.url}/${item.name}.json`)).text();
      await writeFile(path.join(out, "r", `${item.name}.json`), latest);
      await mkdir(path.join(out, "r", item.name), { recursive: true });
      await writeFile(path.join(out, "r", item.name, `${item.version ?? "1.0.0"}.json`), latest);
      const indexFile = path.join(out, "r", "index.json");
      const index = JSON.parse(await readFile(indexFile, "utf8")) as {
        items: { name: string; version: string }[];
      };
      for (const entry of index.items)
        if (entry.name === item.name) entry.version = item.version ?? "1.0.0";
      await writeFile(indexFile, JSON.stringify(index));
    }
  };

  const requests: TestRegistry["requests"] = [];
  const tampered = new Map<string, (item: Record<string, unknown>) => void>();
  const server: Server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const run = req.headers["x-kolam-run"];
    requests.push({
      path: url.pathname,
      authorization: req.headers.authorization,
      run: Array.isArray(run) ? run[0] : run,
    });
    if (options.token && req.headers.authorization !== `Bearer ${options.token}`) {
      res.writeHead(req.headers.authorization ? 403 : 401, { "content-type": "application/json" });
      res.end("{}");
      return;
    }
    if (url.pathname.endsWith(".md")) {
      try {
        const text = await readFile(path.join(out, url.pathname), "utf8");
        res.writeHead(200, { "content-type": "text/markdown" });
        res.end(text);
      } catch {
        res.writeHead(404, { "content-type": "text/plain" });
        res.end("");
      }
      return;
    }
    try {
      const body = JSON.parse(await readFile(path.join(out, url.pathname), "utf8")) as Record<
        string,
        unknown
      >;
      const name = path.basename(url.pathname, ".json");
      tampered.get(name)?.(body);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    } catch {
      res.writeHead(404, { "content-type": "application/json" });
      res.end("{}");
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  cleanups.push(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}/r`,
    publish,
    requests,
    tamper: (name, change) => tampered.set(name, change),
  };
}

export const readJson = async (file: string) => JSON.parse(await readFile(file, "utf8"));

/** A text file with its line endings as LF, so tests read the same on Windows. */
export const readText = async (file: string) =>
  (await readFile(file, "utf8")).replace(/\r\n/g, "\n");
