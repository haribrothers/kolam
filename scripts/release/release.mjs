#!/usr/bin/env node
// Release steps for the published npm packages. The release workflow runs them in order:
//   canary-version → (pnpm build) → pack → check → publish --tag <tag>
// `status` prints which packed versions are not on npm yet, so stable publishes are idempotent.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readAllowedNames, scanDirectory } from "./scan.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const outDir = path.join(root, ".release");
const run = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: root, stdio: "inherit", ...options });
const read = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: root, encoding: "utf8", ...options }).trim();

/** Published packages in dependency order (dependencies first). */
export async function publicPackages() {
  const list = JSON.parse(read("pnpm", ["ls", "-r", "--depth", "-1", "--json"]));
  const packages = [];
  for (const entry of list) {
    const manifest = JSON.parse(await readFile(path.join(entry.path, "package.json"), "utf8"));
    if (!manifest.private) packages.push({ dir: entry.path, manifest });
  }
  const names = new Set(packages.map((p) => p.manifest.name));
  const ordered = [];
  const visit = (pkg, seen = new Set()) => {
    if (ordered.includes(pkg) || seen.has(pkg)) return;
    seen.add(pkg);
    for (const dep of Object.keys(pkg.manifest.dependencies ?? {})) {
      const found = packages.find((p) => p.manifest.name === dep && names.has(dep));
      if (found) visit(found, seen);
    }
    ordered.push(pkg);
  };
  for (const pkg of packages.sort((a, b) => a.manifest.name.localeCompare(b.manifest.name))) {
    visit(pkg);
  }
  return ordered;
}

function isPublished(name, version) {
  try {
    return read("npm", ["view", `${name}@${version}`, "version"], { stdio: "pipe" }) === version;
  } catch {
    return false;
  }
}

async function canaryVersion() {
  const sha = (process.env.GITHUB_SHA ?? read("git", ["rev-parse", "HEAD"])).slice(0, 7);
  const version = `0.0.0-canary-${sha}`;
  for (const { dir, manifest } of await publicPackages()) {
    manifest.version = version;
    await writeFile(path.join(dir, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  }
  console.log(version);
}

async function pack() {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const packed = [];
  for (const { dir, manifest } of await publicPackages()) {
    // pnpm pack swaps workspace: ranges for the real versions.
    const output = read("pnpm", ["pack", "--pack-destination", outDir], { cwd: dir });
    const tarball = path.basename(output.split("\n").pop());
    packed.push({ name: manifest.name, version: manifest.version, tarball });
  }
  await writeFile(path.join(outDir, "packages.json"), `${JSON.stringify(packed, null, 2)}\n`);
  console.log(packed.map((p) => `${p.name}@${p.version}`).join("\n"));
}

async function packed() {
  return JSON.parse(await readFile(path.join(outDir, "packages.json"), "utf8"));
}

async function check() {
  const problems = [];
  const pattern = process.env.RELEASE_SCAN_PATTERN;
  if (!pattern && process.env.CI) {
    problems.push("RELEASE_SCAN_PATTERN is not set; the tarball scan can't run.");
  }
  const packages = await publicPackages();
  for (const pkg of await packed()) {
    const { dir, manifest } = packages.find((p) => p.manifest.name === pkg.name);
    const tarball = path.join(outDir, pkg.tarball);
    console.log(`\n▸ ${pkg.name}@${pkg.version}`);
    try {
      run("pnpm", ["exec", "publint", "--strict", dir]);
    } catch {
      problems.push(`${pkg.name}: publint failed.`);
    }
    if (JSON.stringify(manifest.exports ?? {}).includes('"types"')) {
      // CSS and JSON exports carry no types; check every other entry point.
      const skip = Object.keys(manifest.exports).filter((key) => /\.(css|json)$/.test(key));
      const exclude = skip.length > 0 ? ["--exclude-entrypoints", ...skip] : [];
      try {
        run("pnpm", ["exec", "attw", tarball, "--profile", "esm-only", ...exclude]);
      } catch {
        problems.push(`${pkg.name}: are-the-types-wrong failed.`);
      }
    }
    const files = read("tar", ["-tzf", tarball]).split("\n");
    for (const file of files) {
      if (/\.map$|\/(src|test|tests|__snapshots__)\/|\.test\.|\.spec\./.test(file)) {
        problems.push(`${pkg.name}: the tarball includes ${file}.`);
      }
    }
    if (pattern) {
      const scratch = await mkdtemp(path.join(tmpdir(), "kolam-scan-"));
      run("tar", ["-xzf", tarball, "-C", scratch]);
      const allowed = await readAllowedNames(
        path.join(root, "scripts/release/product-ai-names.txt"),
      );
      const hits = await scanDirectory(scratch, pattern, allowed);
      // Only the file names are printed: the matched text itself stays out of the log.
      if (hits.length > 0) {
        problems.push(
          `${pkg.name}: the tarball mentions names that must not ship (${hits.join(", ")}).`,
        );
      }
      await rm(scratch, { recursive: true, force: true });
    }
  }
  await smoke(await packed());
  if (problems.length > 0) {
    console.error(`\n✖ Release checks failed:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    process.exit(1);
  }
  console.log("\n✔ Release checks passed");
}

/**
 * Installs the packed tarballs into empty projects with npm and pnpm, checks every package came
 * from its tarball (not from the registry) and runs the CLI.
 */
async function smoke(list) {
  const cli = list.find((p) => p.name === "kolamui");
  if (!cli) return;
  const tarballs = Object.fromEntries(
    list.map((p) => [p.name, `file:${path.join(outDir, p.tarball)}`]),
  );
  for (const manager of ["npm", "pnpm"]) {
    const project = await mkdtemp(path.join(tmpdir(), `kolam-smoke-${manager}-`));
    await writeFile(
      path.join(project, "package.json"),
      JSON.stringify({
        name: "smoke",
        private: true,
        type: "module",
        dependencies: tarballs,
        // The CLI's own Kolam dependencies resolve to the packed tarballs too.
        overrides: tarballs,
      }),
    );
    const overrides = Object.entries(tarballs)
      .map(([name, spec]) => `  "${name}": "${spec}"`)
      .join("\n");
    await writeFile(path.join(project, "pnpm-workspace.yaml"), `overrides:\n${overrides}\n`);
    const env = { ...process.env };
    for (const key of Object.keys(env)) if (key.startsWith("npm_")) delete env[key];
    const install = manager === "npm" ? ["install", "--no-audit", "--no-fund"] : ["install"];
    run(manager, install, { cwd: project, env });
    for (const pkg of list) {
      const installed = JSON.parse(
        await readFile(path.join(project, "node_modules", pkg.name, "package.json"), "utf8"),
      );
      if (
        installed.version !== pkg.version ||
        !existsSync(path.join(project, "node_modules", pkg.name, "dist"))
      ) {
        throw new Error(`${pkg.name} didn't install from its tarball with ${manager}.`);
      }
    }
    const bin = path.join(project, "node_modules", ".bin", "kolam");
    const version = read(bin, ["--version"], { cwd: project, env });
    await rm(project, { recursive: true, force: true });
    if (version !== cli.version) {
      throw new Error(
        `kolam --version printed ${version} after a ${manager} install; expected ${cli.version}.`,
      );
    }
    console.log(`✔ ${manager} install: kolam --version → ${version}`);
  }
}

async function status() {
  const missing = (await publicPackages())
    .map(({ manifest }) => `${manifest.name}@${manifest.version}`)
    .filter((spec) => {
      const at = spec.lastIndexOf("@");
      return !isPublished(spec.slice(0, at), spec.slice(at + 1));
    });
  console.log(missing.join("\n"));
  if (process.env.GITHUB_OUTPUT) {
    await writeFile(process.env.GITHUB_OUTPUT, `unpublished=${missing.length > 0}\n`, {
      flag: "a",
    });
  }
}

async function publish(tag) {
  if (!tag) throw new Error("Pass --tag latest|canary|rc|beta.");
  for (const pkg of await packed()) {
    if (isPublished(pkg.name, pkg.version)) {
      console.log(`• ${pkg.name}@${pkg.version} is already published; skipping.`);
      continue;
    }
    // Trusted publishing: npm exchanges the workflow's OIDC token; no npm token is stored.
    run("npm", [
      "publish",
      path.join(outDir, pkg.tarball),
      "--tag",
      tag,
      "--access",
      "public",
      "--provenance",
    ]);
  }
}

const [command, ...rest] = process.argv.slice(2);
const commands = {
  "canary-version": canaryVersion,
  pack,
  check,
  status,
  publish: () => publish(rest[rest.indexOf("--tag") + 1]),
};
if (!commands[command]) {
  console.error(`Usage: release.mjs ${Object.keys(commands).join(" | ")}`);
  process.exit(1);
}
if (command !== "status" && !existsSync(path.join(root, "pnpm-workspace.yaml"))) {
  throw new Error("Run this from the repository.");
}
await commands[command]();
