#!/usr/bin/env node
// Smoke test for a starter template: copy it to a fresh temporary directory, install it with
// the given package manager, run its `build` script, then clean up.
//
// Usage: node scripts/templates/smoke.mjs <template> <pnpm|npm|yarn|bun>

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const templatesDir = fileURLToPath(new URL("../../templates/", import.meta.url));

// Yarn runs through corepack so the starter gets Yarn 4 even though it pins no package manager.
const packageManagers = {
  pnpm: {
    install: ["pnpm", "install", "--no-frozen-lockfile"],
    build: ["pnpm", "run", "build"],
  },
  npm: {
    install: ["npm", "install", "--no-audit", "--no-fund"],
    build: ["npm", "run", "build"],
  },
  yarn: {
    install: ["corepack", "yarn@4", "install"],
    build: ["corepack", "yarn@4", "run", "build"],
  },
  bun: {
    install: ["bun", "install"],
    build: ["bun", "run", "build"],
  },
};

// Starters ship without lockfiles or CI files: whoever uses the template brings their own.
const forbiddenEntries = [
  "pnpm-lock.yaml",
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  ".github",
];

// Local build output never goes into the temporary copy.
const skippedDirs = new Set(["node_modules", ".next", "dist", ".turbo"]);

function fail(message) {
  console.error(`smoke: ${message}`);
  process.exit(1);
}

function run(command, args, cwd, env) {
  console.log(`\n$ ${[command, ...args].join(" ")}`);
  const result = spawnSync(command, args, {
    cwd,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) {
    throw new Error(`Could not run ${command}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${[command, ...args].join(" ")} exited with code ${result.status}.`);
  }
}

function childEnv() {
  // Drop settings inherited from a parent package manager run so they don't leak into the copy.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^npm_/i.test(key)),
  );
  return {
    ...env,
    CI: env.CI ?? "true",
    COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
    NEXT_TELEMETRY_DISABLED: "1",
    YARN_ENABLE_IMMUTABLE_INSTALLS: "false",
  };
}

const [template, pm] = process.argv.slice(2);
if (!template || !pm) {
  fail("usage: node scripts/templates/smoke.mjs <template> <pnpm|npm|yarn|bun>");
}

const commands = packageManagers[pm];
if (!commands) {
  fail(`unknown package manager "${pm}". Use one of: ${Object.keys(packageManagers).join(", ")}.`);
}

const templateDir = path.join(templatesDir, template);
if (!existsSync(path.join(templateDir, "package.json"))) {
  const available = readdirSync(templatesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  fail(`unknown template "${template}". Available: ${available.join(", ")}.`);
}

const forbidden = forbiddenEntries.filter((name) => existsSync(path.join(templateDir, name)));
if (forbidden.length > 0) {
  fail(`templates/${template} must not contain ${forbidden.join(", ")}.`);
}

const tempRoot = mkdtempSync(path.join(tmpdir(), `kolam-smoke-${template}-${pm}-`));
const appDir = path.join(tempRoot, template);

try {
  cpSync(templateDir, appDir, {
    recursive: true,
    filter: (source) => !skippedDirs.has(path.basename(source)),
  });

  if (pm === "yarn") {
    // Only the temporary copy gets this file; the starter itself stays package-manager neutral.
    // The release-age gate is off so a dependency published in the last few days doesn't block
    // the build check.
    writeFileSync(
      path.join(appDir, ".yarnrc.yml"),
      "nodeLinker: node-modules\nenableImmutableInstalls: false\nnpmMinimalAgeGate: 0\n",
    );
  }

  console.log(`smoke: building templates/${template} with ${pm} in ${appDir}`);
  const env = childEnv();
  run(commands.install[0], commands.install.slice(1), appDir, env);
  run(commands.build[0], commands.build.slice(1), appDir, env);
  console.log(`\nsmoke: templates/${template} built with ${pm}.`);
} catch (error) {
  console.error(`\nsmoke: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  rmSync(tempRoot, { recursive: true, force: true, maxRetries: 3 });
}
