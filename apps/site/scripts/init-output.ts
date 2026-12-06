// Runs `kolam init --yes` from the built CLI in a fresh project for each framework and records
// what it prints and writes, so the installation guide shows the CLI's real output instead of a
// hand-copied one. A framework the CLI doesn't detect is recorded as such and its guide stays
// hidden. Runs before every site build; the result is a build output, never committed.

import { execFile } from "node:child_process";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  type FrameworkId,
  frameworkIds,
  type InitOutput,
  type InitOutputs,
} from "../src/lib/init-output.ts";

const run = promisify(execFile);
const siteRoot = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);

/** Where the build reads the recorded output from. */
export const initOutputFile = path.join(siteRoot, ".generated/init-output.json");

/** The CLI the site is built with: the workspace's `kolamui` package. */
export function cliBin(): string {
  return path.join(path.dirname(require.resolve("kolamui/package.json")), "dist/bin.js");
}

/** The version of a package the site itself uses, so the sample projects stay current. */
function version(name: string, fallback: string): string {
  try {
    return (require(`${name}/package.json`) as { version: string }).version;
  } catch {
    return fallback;
  }
}

interface SampleProject {
  /** Path in the project → content. */
  files: Record<string, string>;
}

/**
 * Each framework's project as its own starter creates it (with Tailwind CSS 4 added where the
 * starter leaves it out): just the files `kolam init` reads.
 */
function sampleProjects(): Record<FrameworkId, SampleProject> {
  const react = version("react", "19.2.0");
  const tailwind = version("tailwindcss", "4.1.0");
  const typescript = version("typescript", "5.9.0");
  const vite = "^8.0.0";
  const pkg = (deps: Record<string, string>, devDeps: Record<string, string>) =>
    `${JSON.stringify(
      {
        name: "my-app",
        private: true,
        type: "module",
        dependencies: { react: `^${react}`, "react-dom": `^${react}`, ...deps },
        devDependencies: { tailwindcss: `^${tailwind}`, typescript: `^${typescript}`, ...devDeps },
      },
      null,
      2,
    )}\n`;
  const tsconfig = (paths: Record<string, string[]>) =>
    `${JSON.stringify({ compilerOptions: { strict: true, jsx: "react-jsx", paths } }, null, 2)}\n`;
  const css = '@import "tailwindcss";\n';
  return {
    next: {
      files: {
        "package.json": pkg(
          { next: `^${version("next", "16.0.0")}` },
          { "@tailwindcss/postcss": `^${tailwind}` },
        ),
        "tsconfig.json": tsconfig({ "@/*": ["./*"] }),
        "app/globals.css": css,
        "app/page.tsx": "export default function Page() {\n  return null;\n}\n",
      },
    },
    vite: {
      files: {
        "package.json": pkg(
          {},
          { vite, "@vitejs/plugin-react": "^5.0.0", "@tailwindcss/vite": `^${tailwind}` },
        ),
        "tsconfig.json": tsconfig({ "@/*": ["./src/*"] }),
        "src/index.css": css,
      },
    },
    "react-router": {
      files: {
        "package.json": pkg(
          { "react-router": "^7.0.0", "@react-router/node": "^7.0.0" },
          { "@react-router/dev": "^7.0.0", vite, "@tailwindcss/vite": `^${tailwind}` },
        ),
        "tsconfig.json": tsconfig({ "~/*": ["./app/*"] }),
        "app/app.css": css,
      },
    },
    astro: {
      files: {
        "package.json": pkg(
          { astro: "^5.0.0", "@astrojs/react": "^4.0.0" },
          { "@tailwindcss/vite": `^${tailwind}` },
        ),
        "tsconfig.json": tsconfig({ "@/*": ["./src/*"] }),
        "src/styles/global.css": css,
      },
    },
    "tanstack-start": {
      files: {
        "package.json": pkg(
          { "@tanstack/react-start": "^1.0.0", "@tanstack/react-router": "^1.0.0" },
          { vite, "@tailwindcss/vite": `^${tailwind}` },
        ),
        "tsconfig.json": tsconfig({ "~/*": ["./src/*"] }),
        "src/styles.css": css,
      },
    },
  };
}

async function tempDir(prefix: string): Promise<string> {
  return mkdtemp(path.join(tmpdir(), prefix));
}

async function writeProject(project: SampleProject): Promise<string> {
  const dir = await tempDir("kolam-guide-");
  for (const [file, content] of Object.entries(project.files)) {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), content);
  }
  // npm's lockfile, so init installs with npm like a project made with npx.
  await writeFile(path.join(dir, "package-lock.json"), "{}\n");
  return dir;
}

/** Stand-ins for the package managers: they record the install command and install nothing. */
async function fakePackageManagers(): Promise<{ dir: string; log: string }> {
  const dir = await tempDir("kolam-guide-pm-");
  const log = path.join(dir, "log");
  await writeFile(log, "");
  for (const manager of ["npm", "pnpm", "yarn", "bun"]) {
    const file = path.join(dir, manager);
    await writeFile(file, `#!/bin/sh\necho "${manager} $*" >> "${log}"\n`);
    await chmod(file, 0o755);
    await writeFile(`${file}.cmd`, `@echo off\r\necho ${manager} %*>> "${log}"\r\n`);
  }
  return { dir, log };
}

async function kolamInit(
  bin: string,
  cwd: string,
  json: boolean,
): Promise<{ stdout: string; installs: string[] }> {
  const fake = await fakePackageManagers();
  try {
    const result = await run(
      process.execPath,
      [bin, "init", "--yes", ...(json ? ["--json"] : [])],
      {
        cwd,
        env: {
          ...process.env,
          CI: "1",
          NO_COLOR: "1",
          DO_NOT_TRACK: "1",
          PATH: `${fake.dir}${path.delimiter}${process.env.PATH ?? ""}`,
        },
      },
    );
    const installs = (await readFile(fake.log, "utf8"))
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return { stdout: result.stdout, installs };
  } finally {
    await rm(fake.dir, { recursive: true, force: true });
  }
}

interface InitResult {
  framework: string | null;
  config: { tailwind: { css: string }; aliases: { ui: string; lib: string } } & Record<
    string,
    unknown
  >;
  packages: string[];
}

async function captureOne(
  bin: string,
  id: FrameworkId,
  project: SampleProject,
): Promise<InitOutput> {
  // One run for the envelope (what init detected and wrote), one for the lines people see.
  const jsonDir = await writeProject(project);
  const textDir = await writeProject(project);
  try {
    const json = await kolamInit(bin, jsonDir, true);
    const envelope = JSON.parse(json.stdout) as { ok: boolean; result?: InitResult };
    if (!envelope.ok || !envelope.result) {
      return { framework: id, detected: false };
    }
    const result = envelope.result;
    const text = await kolamInit(bin, textDir, false);
    const cssPath = result.config.tailwind.css;
    const before = project.files[cssPath] ?? "";
    const after = await readFile(path.join(textDir, cssPath), "utf8");
    const lines = text.stdout.replace(/\r\n/g, "\n").trimEnd().split("\n");
    // The file list names where the cn() helper went, after the project's import alias.
    const utilsPath = lines
      .map((line) => line.trim().split(/\s{2,}/))
      .find((row) => row[1] === "cn() helper")?.[0];
    const utils = utilsPath ? await readFile(path.join(textDir, utilsPath), "utf8") : undefined;
    return {
      framework: id,
      detected: result.framework === id,
      lines,
      config: result.config,
      cssPath,
      themeBlock: after.startsWith(before) ? after.slice(before.length) : after,
      ...(utilsPath && utils ? { utilsPath, utils } : {}),
      packages: result.packages,
      install: text.installs[0] ?? null,
    };
  } finally {
    await rm(jsonDir, { recursive: true, force: true });
    await rm(textDir, { recursive: true, force: true });
  }
}

/** Runs init for every framework the guide knows. */
export async function captureInitOutputs(bin = cliBin()): Promise<InitOutputs> {
  const projects = sampleProjects();
  const outputs = await Promise.all(frameworkIds.map((id) => captureOne(bin, id, projects[id])));
  return {
    command: "npx kolamui@latest init --yes",
    frameworks: Object.fromEntries(outputs.map((output) => [output.framework, output])) as Record<
      FrameworkId,
      InitOutput
    >,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const outputs = await captureInitOutputs();
  await mkdir(path.dirname(initOutputFile), { recursive: true });
  await writeFile(initOutputFile, `${JSON.stringify(outputs, null, 2)}\n`);
  const detected = Object.values(outputs.frameworks)
    .filter((output) => output.detected)
    .map((output) => output.framework);
  console.log(`✔ kolam init output recorded for ${detected.join(", ")}`);
}
